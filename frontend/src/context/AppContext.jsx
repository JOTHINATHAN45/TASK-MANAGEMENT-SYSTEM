import React, { createContext, useState, useEffect, useCallback } from "react";

export const AppContext = createContext();

const API_BASE = "http://localhost:5000/api";
const WS_URL = "ws://localhost:5000/ws";

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("tasknexus_user");
    return saved ? JSON.parse(saved) : null;
  });
  
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeView, setActiveView] = useState("board");
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState([]);
  const [ws, setWs] = useState(null);

  // Helper to add toast notifications
  const addToast = useCallback((message, type = "info", duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch all tasks from API
  const fetchTasks = useCallback(async () => {
    if (!user?.token) return;
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        const err = await res.json();
        addToast(err.message || "Failed to fetch tasks", "error");
      }
    } catch (error) {
      addToast("Connection error fetching tasks", "error");
    }
  }, [user, addToast]);

  // Fetch all users list
  const fetchUsers = useCallback(async () => {
    if (!user?.token) return;
    try {
      const res = await fetch(`${API_BASE}/users`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (e) {
      // Quietly ignore or log
    }
  }, [user]);

  // Initialize WebSockets when user changes
  useEffect(() => {
    if (!user?.token) {
      if (ws) {
        ws.close();
        setWs(null);
      }
      setTasks([]);
      setUsers([]);
      return;
    }

    // Connect to WebSocket server
    const socket = new WebSocket(WS_URL);
    setWs(socket);

    socket.onopen = () => {
      console.log("WebSocket connected to TaskNexus server.");
    };

    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const { type, payload } = message;

        switch (type) {
          case "TASK_CREATED":
            // Check if task already in state
            setTasks((prev) => {
              if (prev.some((t) => t.id === payload.task.id)) return prev;
              return [...prev, payload.task];
            });
            // Show toast if created by someone else
            if (payload.task.created_by !== user.username) {
              addToast(`Task "${payload.task.title}" created by ${payload.user}`, "info");
            }
            break;

          case "TASK_UPDATED":
            setTasks((prev) =>
              prev.map((t) => (t.id === payload.task.id ? payload.task : t))
            );
            if (payload.task.updated_by !== user.username) {
              addToast(`Task "${payload.task.title}" updated by ${payload.user}`, "info");
            }
            break;

          case "TASK_DELETED":
            setTasks((prev) => prev.filter((t) => t.id !== payload.id));
            addToast(`Task "${payload.title}" deleted by ${payload.user}`, "info");
            break;

          case "COMMENT_ADDED":
            addToast(`New comment on "${payload.task_title}" by ${payload.user}`, "info");
            // Trigger local update event if modal is listening
            window.dispatchEvent(new CustomEvent(`comment_added_${payload.comment.task_id}`, {
              detail: payload.comment
            }));
            break;

          default:
            break;
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    socket.onclose = () => {
      console.log("WebSocket connection closed.");
    };

    // Initial fetch of data
    fetchTasks();
    fetchUsers();

    return () => {
      socket.close();
    };
  }, [user, fetchTasks, fetchUsers, addToast]);

  // Auth Operations
  const login = async (username, password) => {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        const loggedUser = { username: data.user.username, full_name: data.user.full_name, token: data.token };
        localStorage.setItem("tasknexus_user", JSON.stringify(loggedUser));
        setUser(loggedUser);
        addToast(`Welcome back, ${loggedUser.full_name}!`, "success");
        return { success: true };
      } else {
        return { success: false, message: data.message || "Invalid credentials" };
      }
    } catch (e) {
      return { success: false, message: "Could not connect to auth server" };
    }
  };

  const register = async (username, password, fullName) => {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, full_name: fullName }),
      });
      const data = await res.json();
      if (res.ok) {
        const loggedUser = { username: data.user.username, full_name: data.user.full_name, token: data.token };
        localStorage.setItem("tasknexus_user", JSON.stringify(loggedUser));
        setUser(loggedUser);
        addToast(`Welcome to TaskNexus, ${loggedUser.full_name}!`, "success");
        return { success: true };
      } else {
        return { success: false, message: data.message || "Registration failed" };
      }
    } catch (e) {
      return { success: false, message: "Could not connect to server" };
    }
  };

  const logout = () => {
    localStorage.removeItem("tasknexus_user");
    setUser(null);
    addToast("Logged out successfully", "info");
  };

  // Task Operations
  const createTask = async (taskData) => {
    if (!user?.token) return null;
    try {
      const res = await fetch(`${API_BASE}/tasks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(taskData),
      });
      const data = await res.json();
      if (res.ok) {
        // Local state updates instantly, WebSocket triggers fallback check
        setTasks((prev) => {
          if (prev.some((t) => t.id === data.id)) return prev;
          return [...prev, data];
        });
        addToast("Task created successfully", "success");
        return data;
      } else {
        addToast(data.message || "Failed to create task", "error");
        return null;
      }
    } catch (e) {
      addToast("Server connection error creating task", "error");
      return null;
    }
  };

  const updateTask = async (taskId, fields) => {
    if (!user?.token) return null;
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(fields),
      });
      const data = await res.json();
      if (res.ok) {
        setTasks((prev) => prev.map((t) => (t.id === taskId ? data : t)));
        return data;
      } else {
        addToast(data.message || "Failed to update task", "error");
        return null;
      }
    } catch (e) {
      addToast("Server connection error updating task", "error");
      return null;
    }
  };

  const deleteTask = async (taskId) => {
    if (!user?.token) return false;
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        addToast("Task deleted", "success");
        return true;
      } else {
        addToast(data.message || "Failed to delete task", "error");
        return false;
      }
    } catch (e) {
      addToast("Server connection error deleting task", "error");
      return false;
    }
  };

  // Comment Operations
  const fetchComments = async (taskId) => {
    if (!user?.token) return [];
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/comments`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      if (res.ok) {
        return await res.json();
      }
      return [];
    } catch (e) {
      return [];
    }
  };

  const addComment = async (taskId, text) => {
    if (!user?.token) return null;
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (res.ok) {
        return data;
      } else {
        addToast(data.message || "Failed to add comment", "error");
        return null;
      }
    } catch (e) {
      addToast("Server connection error adding comment", "error");
      return null;
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        tasks,
        users,
        activeView,
        searchQuery,
        toasts,
        setActiveView,
        setSearchQuery,
        login,
        register,
        logout,
        createTask,
        updateTask,
        deleteTask,
        fetchComments,
        addComment,
        addToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};
