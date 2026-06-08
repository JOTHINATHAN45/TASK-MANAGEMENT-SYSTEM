import React, { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";

export const ListView = ({ onSelectTask }) => {
  const { tasks, searchQuery } = useContext(AppContext);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortField, setSortField] = useState("due_date");
  const [sortAsc, setSortAsc] = useState(true);

  // Filters logic
  const filteredTasks = tasks.filter((task) => {
    // 1. Search Query
    const query = searchQuery.toLowerCase().trim();
    const searchMatch = !query || 
      task.title.toLowerCase().includes(query) ||
      (task.description || "").toLowerCase().includes(query) ||
      (task.tags || []).some((tag) => tag.toLowerCase().includes(query));

    // 2. Status Filter
    const statusMatch = statusFilter === "all" || task.status === statusFilter;

    // 3. Priority Filter
    const priorityMatch = priorityFilter === "all" || task.priority === priorityFilter;

    return searchMatch && statusMatch && priorityMatch;
  });

  // Sorting logic
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    // Handle missing fields (e.g. empty due date)
    if (valA === undefined || valA === null) valA = sortAsc ? "zzzzz" : "";
    if (valB === undefined || valB === null) valB = sortAsc ? "zzzzz" : "";

    // Specific field adjustments
    if (sortField === "priority") {
      const weight = { high: 3, medium: 2, low: 1 };
      valA = weight[a.priority] || 0;
      valB = weight[b.priority] || 0;
    }

    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const handleSort = (field) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const getFormattedDate = (dateStr) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getSortIndicator = (field) => {
    if (sortField !== field) return "↕";
    return sortAsc ? "▲" : "▼";
  };

  return (
    <div className="list-container">
      <div className="filters-bar glass-panel">
        <div className="filters-group">
          <span className="filter-label">Filter by Status:</span>
          <select
            className="select-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="inprogress">In Progress</option>
            <option value="review">In Review</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div className="filters-group">
          <span className="filter-label">Filter by Priority:</span>
          <select
            className="select-filter"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">All Priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
      </div>

      <div className="list-table-wrapper glass-panel" style={{ padding: "20px" }}>
        {sortedTasks.length > 0 ? (
          <table className="list-table">
            <thead>
              <tr>
                <th style={{ cursor: "pointer" }} onClick={() => handleSort("title")}>
                  Task Title {getSortIndicator("title")}
                </th>
                <th style={{ cursor: "pointer" }} onClick={() => handleSort("status")}>
                  Status {getSortIndicator("status")}
                </th>
                <th style={{ cursor: "pointer" }} onClick={() => handleSort("priority")}>
                  Priority {getSortIndicator("priority")}
                </th>
                <th style={{ cursor: "pointer" }} onClick={() => handleSort("due_date")}>
                  Due Date {getSortIndicator("due_date")}
                </th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {sortedTasks.map((task) => (
                <tr key={task.id} onClick={() => onSelectTask(task.id)}>
                  <td style={{ fontWeight: "600" }}>{task.title}</td>
                  <td>
                    <span className={`status-badge ${task.status}`}>
                      {task.status === "inprogress" ? "in progress" : task.status}
                    </span>
                  </td>
                  <td>
                    <span className={`priority-badge ${task.priority}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td>{getFormattedDate(task.due_date)}</td>
                  <td>
                    {task.assignee ? (
                      <span 
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          fontSize: "0.85rem"
                        }}
                      >
                        <span 
                          style={{
                            width: "22px", 
                            height: "22px", 
                            borderRadius: "50%", 
                            background: "var(--color-accent)", 
                            color: "white", 
                            display: "flex", 
                            alignItems: "center", 
                            justifyContent: "center", 
                            fontSize: "0.7rem",
                            fontWeight: "bold"
                          }}
                        >
                          {task.assignee.substring(0, 2).toUpperCase()}
                        </span>
                        <span>{task.assignee}</span>
                      </span>
                    ) : (
                      <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Unassigned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--text-secondary)" }}>
            <h2>No Tasks Found</h2>
            <p style={{ marginTop: "8px", fontSize: "0.9rem" }}>Try adjusting your filters or search terms.</p>
          </div>
        )}
      </div>
    </div>
  );
};
