import React, { useContext, useState, useEffect } from "react";
import { AppContext } from "../context/AppContext";

export const TaskModal = ({ taskId, onClose }) => {
  const { 
    tasks, 
    users, 
    updateTask, 
    deleteTask, 
    fetchComments, 
    addComment 
  } = useContext(AppContext);

  const task = tasks.find((t) => t.id === taskId);
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("todo");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [assignee, setAssignee] = useState("");
  const [tags, setTags] = useState([]);
  const [newTag, setNewTag] = useState("");
  
  const [subtasks, setSubtasks] = useState([]);
  const [newSubtask, setNewSubtask] = useState("");
  
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);

  // Sync state with task data
  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setStatus(task.status || "todo");
      setPriority(task.priority || "medium");
      setDueDate(task.due_date || "");
      setAssignee(task.assignee || "");
      setTags(task.tags || []);
      setSubtasks(task.subtasks || []);
    }
  }, [task, taskId]);

  // Load comments
  useEffect(() => {
    const loadComments = async () => {
      setLoadingComments(true);
      const data = await fetchComments(taskId);
      setComments(data);
      setLoadingComments(false);
    };

    loadComments();
  }, [taskId, fetchComments]);

  // Listen for real-time comment additions from WebSocket
  useEffect(() => {
    const handleNewComment = (e) => {
      const comment = e.detail;
      setComments((prev) => {
        if (prev.some((c) => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
    };

    window.addEventListener(`comment_added_${taskId}`, handleNewComment);
    return () => {
      window.removeEventListener(`comment_added_${taskId}`, handleNewComment);
    };
  }, [taskId]);

  if (!task) return null;

  // Handles updating individual fields
  const handleFieldChange = async (fieldName, value) => {
    const updatedFields = { [fieldName]: value };
    await updateTask(taskId, updatedFields);
  };

  const handleTitleBlur = () => {
    if (title.trim() && title.trim() !== task.title) {
      handleFieldChange("title", title.trim());
    } else {
      setTitle(task.title);
    }
  };

  const handleDescBlur = () => {
    if (description !== task.description) {
      handleFieldChange("description", description);
    }
  };

  // Subtasks Operations
  const handleToggleSubtask = async (subtaskId) => {
    const updatedSubtasks = subtasks.map((st) => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    setSubtasks(updatedSubtasks);
    await updateTask(taskId, { subtasks: updatedSubtasks });
  };

  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;

    const newSt = {
      id: Math.random().toString(36).substring(2, 9),
      text: newSubtask.trim(),
      completed: false
    };

    const updatedSubtasks = [...subtasks, newSt];
    setSubtasks(updatedSubtasks);
    setNewSubtask("");
    await updateTask(taskId, { subtasks: updatedSubtasks });
  };

  const handleDeleteSubtask = async (subtaskId) => {
    const updatedSubtasks = subtasks.filter((st) => st.id !== subtaskId);
    setSubtasks(updatedSubtasks);
    await updateTask(taskId, { subtasks: updatedSubtasks });
  };

  // Tag Operations
  const handleAddTag = async (e) => {
    e.preventDefault();
    const cleanTag = newTag.trim();
    if (!cleanTag || tags.includes(cleanTag)) return;

    const updatedTags = [...tags, cleanTag];
    setTags(updatedTags);
    setNewTag("");
    await updateTask(taskId, { tags: updatedTags });
  };

  const handleRemoveTag = async (tagToRemove) => {
    const updatedTags = tags.filter((t) => t !== tagToRemove);
    setTags(updatedTags);
    await updateTask(taskId, { tags: updatedTags });
  };

  // Comment submit
  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const comment = await addComment(taskId, newComment.trim());
    if (comment) {
      setComments((prev) => [...prev, comment]);
      setNewComment("");
    }
  };

  const handleDeleteTask = async () => {
    if (window.confirm("Are you sure you want to delete this task? This action is permanent.")) {
      const success = await deleteTask(taskId);
      if (success) {
        onClose();
      }
    }
  };

  const getFormattedDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content glass-panel" 
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close-btn" onClick={onClose}>
          ✕
        </button>

        {/* Task Title */}
        <input
          type="text"
          className="editable-title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={handleTitleBlur}
          onKeyDown={(e) => e.key === "Enter" && e.target.blur()}
          placeholder="Task Title"
        />

        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "20px" }}>
          Created by <strong>{task.created_by}</strong> on {getFormattedDate(task.created_at)}
        </div>

        <div className="task-modal-body">
          {/* Main Content Area: Desc, Checklist, Comments */}
          <div>
            {/* Description */}
            <div style={{ marginBottom: "25px" }}>
              <h4 className="modal-section-title"><span>📝</span> Description</h4>
              <textarea
                className="editable-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleDescBlur}
                placeholder="Add a detailed description for this task..."
              />
            </div>

            {/* Subtasks Checklist */}
            <div style={{ marginBottom: "25px" }}>
              <h4 className="modal-section-title">
                <span>☑</span> Checklist 
                <span className="task-count-badge" style={{ marginLeft: "8px" }}>
                  {subtasks.filter(s => s.completed).length}/{subtasks.length}
                </span>
              </h4>
              <div className="checklist-container">
                {subtasks.map((st) => (
                  <div key={st.id} className={`checklist-item ${st.completed ? "completed" : ""}`}>
                    <div 
                      className="checkbox-custom" 
                      onClick={() => handleToggleSubtask(st.id)}
                    ></div>
                    <span className="subtask-text">{st.text}</span>
                    <button 
                      className="delete-subtask-btn" 
                      onClick={() => handleDeleteSubtask(st.id)}
                    >
                      🗑️
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddSubtask} className="add-subtask-wrap">
                <input
                  type="text"
                  placeholder="Add a checklist item..."
                  className="add-subtask-input"
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                />
                <button type="submit" className="add-subtask-btn">
                  Add
                </button>
              </form>
            </div>

            {/* Comments Thread */}
            <div>
              <h4 className="modal-section-title"><span>💬</span> Discussion</h4>
              <div className="comments-container">
                <div className="comments-list">
                  {loadingComments ? (
                    <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Loading comments...</div>
                  ) : comments.length > 0 ? (
                    comments.map((c) => (
                      <div key={c.id} className="comment-bubble">
                        <div className="comment-header">
                          <span className="comment-user">{c.username}</span>
                          <span className="comment-date">{getFormattedDate(c.created_at)}</span>
                        </div>
                        <div className="comment-text">{c.text}</div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", padding: "10px 0" }}>
                      No comments yet. Start the conversation!
                    </div>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="comment-form">
                  <input
                    type="text"
                    placeholder="Write a comment..."
                    className="comment-input"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <button type="submit" className="comment-submit-btn">
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Sidebar Area: Metadata controls */}
          <div className="modal-sidebar">
            <div className="sidebar-setting-item">
              <label>Status</label>
              <select
                className="modal-select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  handleFieldChange("status", e.target.value);
                }}
              >
                <option value="todo">To Do</option>
                <option value="inprogress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="sidebar-setting-item">
              <label>Priority</label>
              <select
                className="modal-select"
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  handleFieldChange("priority", e.target.value);
                }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="sidebar-setting-item">
              <label>Due Date</label>
              <input
                type="date"
                className="modal-date-picker"
                value={dueDate}
                onChange={(e) => {
                  setDueDate(e.target.value);
                  handleFieldChange("due_date", e.target.value || null);
                }}
              />
            </div>

            <div className="sidebar-setting-item">
              <label>Assignee</label>
              <select
                className="modal-select"
                value={assignee}
                onChange={(e) => {
                  setAssignee(e.target.value);
                  handleFieldChange("assignee", e.target.value || null);
                }}
              >
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.username} value={u.full_name}>
                    {u.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sidebar-setting-item">
              <label>Tags</label>
              <div className="tags-editor-wrap">
                <div className="tags-list">
                  {tags.map((t, idx) => (
                    <span key={idx} className="tag-badge">
                      {t}
                      <button 
                        className="remove-tag-btn" 
                        onClick={() => handleRemoveTag(t)}
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
                
                <form onSubmit={handleAddTag} className="add-tag-wrap">
                  <input
                    type="text"
                    placeholder="New tag..."
                    className="add-tag-input"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                  />
                  <button type="submit" className="add-tag-btn-small">
                    +
                  </button>
                </form>
              </div>
            </div>

            <div className="modal-actions-wrap" style={{ marginTop: "auto" }}>
              <button 
                className="delete-task-action-btn"
                onClick={handleDeleteTask}
              >
                🗑️ Delete Task
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
