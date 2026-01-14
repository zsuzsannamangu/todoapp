import React, { useState } from 'react';
import './TodoItem.css';

// Helper function to format date and time nicely (e.g., "Wed, 01/14/2026, 3:30 PM")
const formatDate = (dateString) => {
  if (!dateString) return null;
  try {
    // Handle both date-only (YYYY-MM-DD) and datetime (YYYY-MM-DDTHH:MM or ISO format)
    let date;
    if (dateString.includes('T')) {
      date = new Date(dateString);
    } else {
      date = new Date(dateString + 'T00:00:00'); // Add time to avoid timezone issues
    }
    
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayName = days[date.getDay()];
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const year = date.getFullYear();
    
    let formatted = `${dayName}, ${month}/${day}/${year}`;
    
    // Add time if it's not midnight (00:00:00)
    const hours = date.getHours();
    const minutes = date.getMinutes();
    if (hours !== 0 || minutes !== 0 || dateString.includes('T')) {
      const hour12 = hours % 12 || 12;
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const minutesStr = String(minutes).padStart(2, '0');
      formatted += `, ${hour12}:${minutesStr} ${ampm}`;
    }
    
    return formatted;
  } catch (e) {
    return dateString;
  }
};

// Helper function to split datetime into date and time parts for input fields
const splitDateTime = (dateTimeString) => {
  if (!dateTimeString) return { date: '', time: '' };
  
  if (dateTimeString.includes('T')) {
    const [date, time] = dateTimeString.split('T');
    const timePart = time.split('.')[0].substring(0, 5); // Get HH:MM part
    return { date, time: timePart };
  }
  
  return { date: dateTimeString, time: '' };
};

// Helper function to combine date and time into datetime string
const combineDateTime = (date, time) => {
  if (!date) return null;
  if (time) {
    return `${date}T${time}:00`; // Add seconds for ISO format
  }
  return date; // Just date if no time provided
};

const TodoItem = ({ todo, categories, onToggleComplete, onUpdate, onDelete }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);
  const [editDescription, setEditDescription] = useState(todo.description || '');
  const [editCategoryId, setEditCategoryId] = useState(todo.category_id);
  const { date: initialDate, time: initialTime } = splitDateTime(todo.due_date || '');
  const [editDate, setEditDate] = useState(initialDate);
  const [editTime, setEditTime] = useState(initialTime);

  const handleSave = () => {
    if (editTitle.trim()) {
      onUpdate(todo.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        category_id: editCategoryId,
        due_date: combineDateTime(editDate, editTime)
      });
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setEditTitle(todo.title);
    setEditDescription(todo.description || '');
    setEditCategoryId(todo.category_id);
    const { date, time } = splitDateTime(todo.due_date || '');
    setEditDate(date);
    setEditTime(time);
    setIsEditing(false);
  };

  const getCategory = () => {
    if (!todo.category_id) return null;
    return categories.find(cat => cat.id === todo.category_id) || todo.category;
  };

  const category = getCategory();

  return (
    <div className={`todo-item ${todo.completed ? 'completed' : ''}`}>
      <div className="todo-checkbox">
        <input
          type="checkbox"
          checked={todo.completed}
          onChange={() => onToggleComplete(todo.id, todo.completed)}
        />
      </div>

      <div className="todo-content">
        {isEditing ? (
          <div className="todo-edit-form">
            <input
              type="text"
              className="edit-input"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              autoFocus
            />
            {categories.length > 0 && (
              <select
                className="edit-select"
                value={editCategoryId || ''}
                onChange={(e) => setEditCategoryId(e.target.value ? parseInt(e.target.value) : null)}
              >
                <option value="">No Category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            )}
            <textarea
              className="edit-textarea"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Add description (optional)"
              rows="2"
            />
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: '#666', fontWeight: '500' }}>
                Due Date & Time (optional)
              </label>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.85rem', color: '#666' }}>
                    Date
                  </label>
                  <input
                    type="date"
                    className="edit-input"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.85rem', color: '#666' }}>
                    Time
                  </label>
                  <input
                    type="time"
                    className="edit-input"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="edit-actions">
              <button className="btn-save" onClick={handleSave}>
                Save
              </button>
              <button className="btn-cancel-edit" onClick={handleCancel}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="todo-text">
              <h3 className="todo-title">{todo.title}</h3>
              {category && (
                <span 
                  className="category-badge"
                  style={{ backgroundColor: category.color || '#667eea' }}
                >
                  {category.name}
                </span>
              )}
              {todo.description && (
                <span className="todo-description">{todo.description}</span>
              )}
              {todo.due_date && (
                <span className="todo-due-date">
                  📅 Due: {formatDate(todo.due_date)}
                </span>
              )}
              <span className="todo-date">
                Created: {new Date(todo.created_at).toLocaleDateString()}
              </span>
            </div>
            <div className="todo-actions">
              <button
                className="btn-edit"
                onClick={() => setIsEditing(true)}
                title="Edit"
              >
                ✏️
              </button>
              <button
                className="btn-delete"
                onClick={() => onDelete(todo.id)}
                title="Delete"
              >
                🗑️
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default TodoItem;
