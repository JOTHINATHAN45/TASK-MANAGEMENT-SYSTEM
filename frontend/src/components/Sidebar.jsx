import React, { useContext } from "react";
import { AppContext } from "../context/AppContext";

export const Sidebar = () => {
  const { user, activeView, setActiveView, logout } = useContext(AppContext);

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.split(" ");
    return parts.map((p) => p[0]).join("").toUpperCase().substring(0, 2);
  };

  const navItems = [
    { id: "board", label: "Kanban Board", icon: "⊞" },
    { id: "list", label: "List View", icon: "☰" },
    { id: "calendar", label: "Calendar View", icon: "📅" },
    { id: "analytics", label: "Analytics Dashboard", icon: "📈" }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">TN</div>
        <div className="logo-text">TaskNexus</div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id)}
            className={`nav-item ${activeView === item.id ? "active" : ""}`}
          >
            <span style={{ fontSize: "1.2rem", width: "24px" }}>{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {user && (
        <div className="sidebar-user">
          <div className="user-profile-summary">
            <div className="avatar-circle">
              {getInitials(user.full_name)}
            </div>
            <div className="user-info">
              <span className="user-name">{user.full_name}</span>
              <span className="user-role">@{user.username}</span>
            </div>
          </div>
          
          <button onClick={logout} className="logout-btn">
            <span>🔌</span> <span>Sign Out</span>
          </button>
        </div>
      )}
    </aside>
  );
};
