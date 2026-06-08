import React, { useState, useContext } from "react";
import { AppProvider, AppContext } from "./context/AppContext";
import { Auth } from "./components/Auth";
import { Sidebar } from "./components/Sidebar";
import { KanbanBoard } from "./components/KanbanBoard";
import { ListView } from "./components/ListView";
import { CalendarView } from "./components/CalendarView";
import { AnalyticsView } from "./components/AnalyticsView";
import { TaskModal } from "./components/TaskModal";
import { Toasts } from "./components/Toasts";
import "./App.css";

const AppContent = () => {
  const { 
    user, 
    activeView, 
    searchQuery, 
    setSearchQuery, 
    createTask 
  } = useContext(AppContext);
  
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  if (!user) {
    return (
      <div className="auth-page-root">
        <Auth />
        <Toasts />
      </div>
    );
  }

  const handleCreateTaskClick = async () => {
    // Generate default task structure
    const todayStr = new Date().toISOString().split("T")[0];
    const defaultTask = {
      title: "New Task",
      description: "",
      status: "todo",
      priority: "medium",
      due_date: todayStr,
      tags: ["Feature"],
      subtasks: []
    };
    
    const created = await createTask(defaultTask);
    if (created) {
      setSelectedTaskId(created.id);
    }
  };

  const getPageTitle = () => {
    switch (activeView) {
      case "list":
        return "Workspace List View";
      case "calendar":
        return "Workspace Calendar";
      case "analytics":
        return "Performance Analytics";
      case "board":
      default:
        return "Workspace Kanban Board";
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Workspace Column */}
      <div className="main-wrapper">
        
        {/* Top Header Control Area */}
        <header className="topbar">
          <h1 className="page-title">{getPageTitle()}</h1>
          
          <div className="topbar-actions">
            {activeView !== "analytics" && (
              <div className="search-bar">
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  placeholder="Search tasks, tags..."
                  className="search-input"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}
            
            <button className="add-task-btn" onClick={handleCreateTaskClick}>
              <span>+</span> <span>Add Task</span>
            </button>
          </div>
        </header>

        {/* Dynamic Workspace Container */}
        <main className="content-area">
          {activeView === "board" && (
            <KanbanBoard onSelectTask={setSelectedTaskId} />
          )}
          {activeView === "list" && (
            <ListView onSelectTask={setSelectedTaskId} />
          )}
          {activeView === "calendar" && (
            <CalendarView onSelectTask={setSelectedTaskId} />
          )}
          {activeView === "analytics" && (
            <AnalyticsView />
          )}
        </main>
      </div>

      {/* Notification Layer */}
      <Toasts />

      {/* Task Details Dialog Overlay */}
      {selectedTaskId && (
        <TaskModal
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}
    </div>
  );
};

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
