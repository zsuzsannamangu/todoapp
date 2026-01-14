import React, { useState, useEffect } from 'react';
import './Sidebar.css';

const Sidebar = ({ activeView, setActiveView, longTermGoals = [] }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Debug: log long-term goals
  useEffect(() => {
    console.log('=== SIDEBAR DEBUG ===');
    console.log('Sidebar received longTermGoals:', longTermGoals);
    console.log('Type:', typeof longTermGoals);
    console.log('Is array?', Array.isArray(longTermGoals));
    console.log('Length:', longTermGoals?.length);
    console.log('Is collapsed:', isCollapsed);
    if (longTermGoals && Array.isArray(longTermGoals) && longTermGoals.length > 0) {
      console.log('First goal:', longTermGoals[0]);
      console.log('First goal title:', longTermGoals[0]?.title);
    } else {
      console.log('No goals to display');
    }
    console.log('===================');
  }, [longTermGoals, isCollapsed]);

  const menuItems = [
    { id: 'add-todo', icon: '➕', label: 'Add Todo' },
    { id: 'view-todos', icon: '👁️', label: 'View Todos' },
    { id: 'categories', icon: '📁', label: 'Categories' },
  ];

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <button 
          className="menu-toggle"
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label="Toggle menu"
        >
          <span className="hamburger">☰</span>
        </button>
      </div>
      
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
            title={item.label}
          >
            <span className="nav-icon">{item.icon}</span>
            {!isCollapsed && <span className="nav-label">{item.label}</span>}
          </button>
        ))}
        
        {/* Long-term Goals Section */}
        <div className="nav-section">
          <button
            className={`nav-item ${activeView === 'long-term-goals' ? 'active' : ''}`}
            onClick={() => setActiveView('long-term-goals')}
            title="Long-term Goals"
          >
            <span className="nav-icon">🎯</span>
            {!isCollapsed && <span className="nav-label">Long-term Goals</span>}
          </button>
          
          {!isCollapsed && (
            <div className="nav-subitems">
              {longTermGoals && longTermGoals.length > 0 ? (
                longTermGoals.map((goal) => {
                  console.log('Rendering goal in sidebar:', goal);
                  return (
                    <button
                      key={goal.id}
                      className={`nav-subitem ${activeView === `long-term-goal-${goal.id}` ? 'active' : ''}`}
                      onClick={() => setActiveView(`long-term-goal-${goal.id}`)}
                      title={goal.title}
                    >
                      <span className="nav-subitem-label">{goal.title || `Goal ${goal.id}`}</span>
                    </button>
                  );
                })
              ) : (
                <div style={{ padding: '8px 16px', fontSize: '12px', color: '#999', fontStyle: 'italic' }}>
                  No goals yet (length: {longTermGoals?.length || 0})
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      <div className="sidebar-footer">
        <button 
          className="nav-item logout"
          title="Logout"
        >
          <span className="nav-icon">↻</span>
          {!isCollapsed && <span className="nav-label">Logout</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
