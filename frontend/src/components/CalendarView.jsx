import React, { useContext, useState } from "react";
import { AppContext } from "../context/AppContext";

export const CalendarView = ({ onSelectTask }) => {
  const { tasks } = useContext(AppContext);
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Helper calculations for calendar grid
  const getDaysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  const getFirstDayOfMonth = (y, m) => new Date(y, m, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDayIndex = getFirstDayOfMonth(year, month);

  const prevMonthIndex = month === 0 ? 11 : month - 1;
  const prevMonthYear = month === 0 ? year - 1 : year;
  const daysInPrevMonth = getDaysInMonth(prevMonthYear, prevMonthIndex);

  const cells = [];

  // 1. Pad previous month days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    cells.push({
      day: daysInPrevMonth - i,
      month: prevMonthIndex,
      year: prevMonthYear,
      isCurrentMonth: false,
    });
  }

  // 2. Add current month days
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      day: d,
      month: month,
      year: year,
      isCurrentMonth: true,
    });
  }

  // 3. Pad next month days to make multiples of 7
  const remainingCells = 42 - cells.length; // standard 6-week layout
  const nextMonthIndex = month === 11 ? 0 : month + 1;
  const nextMonthYear = month === 11 ? year + 1 : year;
  for (let i = 1; i <= remainingCells; i++) {
    cells.push({
      day: i,
      month: nextMonthIndex,
      year: nextMonthYear,
      isCurrentMonth: false,
    });
  }

  const navigateMonth = (direction) => {
    const nextDate = new Date(currentDate);
    nextDate.setMonth(currentDate.getMonth() + direction);
    setCurrentDate(nextDate);
  };

  // Check if a task matches cell date
  const getTasksForDate = (cell) => {
    return tasks.filter((task) => {
      if (!task.due_date) return false;
      const tDate = new Date(task.due_date);
      return (
        tDate.getDate() === cell.day &&
        tDate.getMonth() === cell.month &&
        tDate.getFullYear() === cell.year
      );
    });
  };

  const isToday = (cell) => {
    const today = new Date();
    return (
      today.getDate() === cell.day &&
      today.getMonth() === cell.month &&
      today.getFullYear() === cell.year
    );
  };

  return (
    <div className="calendar-wrapper">
      <div className="calendar-header-actions glass-panel" style={{ padding: "16px 24px" }}>
        <h2 className="calendar-month-name">
          {monthNames[month]} {year}
        </h2>
        <div className="calendar-nav-buttons">
          <button className="calendar-nav-btn" onClick={() => navigateMonth(-1)}>
            ◀ Prev
          </button>
          <button className="calendar-nav-btn" onClick={() => setCurrentDate(new Date())}>
            Today
          </button>
          <button className="calendar-nav-btn" onClick={() => navigateMonth(1)}>
            Next ▶
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "20px" }}>
        <div className="calendar-grid">
          {daysOfWeek.map((day) => (
            <div key={day} className="calendar-day-header">
              {day}
            </div>
          ))}

          {cells.map((cell, idx) => {
            const dateTasks = getTasksForDate(cell);
            
            return (
              <div
                key={idx}
                className={`calendar-cell ${!cell.isCurrentMonth ? "different-month" : ""} ${
                  isToday(cell) ? "today" : ""
                }`}
              >
                <span className="calendar-day-number">{cell.day}</span>
                <div className="calendar-task-list">
                  {dateTasks.slice(0, 3).map((task) => (
                    <div
                      key={task.id}
                      onClick={() => onSelectTask(task.id)}
                      className={`calendar-task-item ${task.status}`}
                      title={task.title}
                    >
                      {task.title}
                    </div>
                  ))}
                  {dateTasks.length > 3 && (
                    <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", textAlign: "center" }}>
                      +{dateTasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
