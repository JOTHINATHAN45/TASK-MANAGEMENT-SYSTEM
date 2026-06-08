import React, { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";

export const KanbanBoard = ({ onSelectTask }) => {
  const { tasks, searchQuery, updateTask } = useContext(AppContext);
  const [dragOverCol, setDragOverCol] = useState(null);

  const columns = [
    { id: "todo", label: "To Do", color: "todo" },
    { id: "inprogress", label: "In Progress", color: "inprogress" },
    { id: "review", label: "In Review", color: "review" },
    { id: "done", label: "Done", color: "done" }
  ];

  // Filter tasks based on search bar text
  const filteredTasks = tasks.filter((task) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    
    const titleMatch = task.title.toLowerCase().includes(query);
    const descMatch = (task.description || "").toLowerCase().includes(query);
    const tagMatch = (task.tags || []).some((tag) => tag.toLowerCase().includes(query));
    
    return titleMatch || descMatch || tagMatch;
  });

  // Drag and Drop implementation
  const handleDragStart = (e, taskId) => {
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, columnId) => {
    e.preventDefault();
    setDragOverCol(columnId);
  };

  const handleDragLeave = () => {
    setDragOverCol(null);
  };

  const handleDrop = async (e, columnId) => {
    e.preventDefault();
    setDragOverCol(null);
    const taskId = e.dataTransfer.getData("text/plain");
    
    // Find the task
    const task = tasks.find((t) => t.id === taskId);
    if (task && task.status !== columnId) {
      await updateTask(taskId, { status: columnId });
    }
  };

  const getSubtasksStatus = (subtasks) => {
    if (!subtasks || subtasks.length === 0) return null;
    const completed = subtasks.filter((s) => s.completed).length;
    return `☑ ${completed}/${subtasks.length}`;
  };

  const getFormattedDate = (dateStr) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  return (
    <div className="board-container">
      {columns.map((col) => {
        const columnTasks = filteredTasks.filter((t) => t.status === col.id);
        
        return (
          <div
            key={col.id}
            className="board-column"
            onDragOver={(e) => handleDragOver(e, col.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="column-header">
              <div className="column-title-wrap">
                <span className={`column-indicator ${col.color}`}></span>
                <h3 className="column-title">{col.label}</h3>
              </div>
              <span className="task-count-badge">{columnTasks.length}</span>
            </div>

            <div 
              className={`column-cards-wrapper ${dragOverCol === col.id ? "drag-over" : ""}`}
            >
              {columnTasks.map((task) => (
                <div
                  key={task.id}
                  className="task-card"
                  draggable
                  onDragStart={(e) => handleDragStart(e, task.id)}
                  onClick={() => onSelectTask(task.id)}
                >
                  <div className="card-header">
                    <div className="card-tags">
                      {(task.tags || []).slice(0, 2).map((tag, idx) => (
                        <span key={idx} className="card-tag">
                          {tag}
                        </span>
                      ))}
                      {task.tags?.length > 2 && (
                        <span className="card-tag">+{task.tags.length - 2}</span>
                      )}
                    </div>
                    <span className={`card-priority ${task.priority}`} title={`Priority: ${task.priority}`}></span>
                  </div>

                  <h4 className="card-title">{task.title}</h4>
                  
                  {task.description && (
                    <p className="card-desc">{task.description}</p>
                  )}

                  <div className="card-footer">
                    <span className="card-due">
                      {task.due_date ? `📅 ${getFormattedDate(task.due_date)}` : ""}
                    </span>

                    <div className="card-meta">
                      {getSubtasksStatus(task.subtasks) && (
                        <span className="card-meta-item">
                          {getSubtasksStatus(task.subtasks)}
                        </span>
                      )}
                      {task.assignee && (
                        <span 
                          className="card-meta-item" 
                          title={`Assigned to ${task.assignee}`}
                          style={{
                            width: "20px", 
                            height: "20px", 
                            borderRadius: "50%", 
                            background: "var(--color-accent)", 
                            color: "white", 
                            display: "flex", 
                            alignItems: "center", 
                            justifyContent: "center", 
                            fontSize: "0.6rem",
                            fontWeight: "bold"
                          }}
                        >
                          {task.assignee.substring(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              
              {columnTasks.length === 0 && (
                <div 
                  style={{
                    padding: "30px 20px",
                    textAlign: "center",
                    color: "var(--text-muted)",
                    fontSize: "0.8rem",
                    border: "1px dashed rgba(255, 255, 255, 0.04)",
                    borderRadius: "10px",
                    marginTop: "10px"
                  }}
                >
                  No tasks here
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
