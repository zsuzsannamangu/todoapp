import React, { useState, useEffect } from 'react';
import './TodoForm.css';

// Helper function to flatten hierarchical todos for parent selection
const getFlattenedTodos = (todos, result = []) => {
  todos.forEach(todo => {
    result.push(todo);
    if (todo.children && todo.children.length > 0) {
      getFlattenedTodos(todo.children, result);
    }
  });
  return result;
};

// Helper function to get the full path of a todo (e.g., "Goal > Sub-goal")
const getTodoPath = (todo, allTodos, path = '') => {
  const currentPath = path ? `${todo.title} > ${path}` : todo.title;
  if (todo.parent_id) {
    const parent = findTodoById(allTodos, todo.parent_id);
    if (parent) {
      return getTodoPath(parent, allTodos, currentPath);
    }
  }
  return currentPath;
};

const findTodoById = (todos, id) => {
  for (const todo of todos) {
    if (todo.id === id) return todo;
    if (todo.children) {
      const found = findTodoById(todo.children, id);
      if (found) return found;
    }
  }
  return null;
};

const TodoForm = ({ onSubmit, categories = [], todos = [], defaultCategoryId = null, onNavigateToView = null }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId || (categories.length > 0 ? categories[0].id : null));
  const [parentId, setParentId] = useState(null);
  const [todoType, setTodoType] = useState('task');
  const [dueDate, setDueDate] = useState('');
  const [dueTime, setDueTime] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Helper function to combine date and time into datetime string
  const combineDateTime = (date, time) => {
    if (!date) return null;
    if (time) {
      return `${date}T${time}:00`; // Add seconds for ISO format
    }
    return date; // Just date if no time provided
  };

  // Update categoryId when categories or defaultCategoryId changes
  useEffect(() => {
    if (categories.length > 0) {
      const newCategoryId = defaultCategoryId || categories[0].id;
      if (!categoryId || categoryId !== newCategoryId) {
        setCategoryId(newCategoryId);
      }
    }
  }, [categories, defaultCategoryId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Ensure we have a valid category ID
    const selectedCategoryId = categoryId || (categories.length > 0 ? categories[0].id : null);
    
    if (!title.trim()) {
      alert('Please enter a todo title.');
      return;
    }
    
    if (!selectedCategoryId) {
      alert('Please select a category before creating a todo.');
      return;
    }
    
    // Ensure category_id is an integer
    const categoryIdInt = typeof selectedCategoryId === 'string' 
      ? parseInt(selectedCategoryId, 10) 
      : selectedCategoryId;
    
    if (isNaN(categoryIdInt)) {
      alert('Invalid category selected. Please try again.');
      return;
    }
    
    console.log('Submitting todo with category_id:', categoryIdInt, 'Type:', typeof categoryIdInt);
    console.log('Available categories:', categories);
    
    onSubmit({
      title: title.trim(),
      description: description.trim() || null,
      category_id: categoryIdInt,
      parent_id: parentId || null,
      todo_type: todoType,
      due_date: combineDateTime(dueDate, dueTime)
    });
    
    setTitle('');
    setDescription('');
    setCategoryId(defaultCategoryId || (categories.length > 0 ? categories[0].id : null));
    setParentId(null);
    setTodoType('task');
    setDueDate('');
    setDueTime('');
    setIsExpanded(false);
  };

  const handleInputFocus = () => {
    setIsExpanded(true);
    // Ensure a category is selected when form expands
    if (categories.length > 0 && !categoryId) {
      setCategoryId(defaultCategoryId || categories[0].id);
    }
  };

  // If no categories exist, show message instead of form
  if (categories.length === 0) {
    return (
      <div className="no-categories-message">
        <p>📋 You need to create a category first before adding todos.</p>
        <p>Go to <strong>Categories</strong> in the sidebar to create your first category!</p>
      </div>
    );
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <div className="form-group">
        <input
          type="text"
          className="todo-input"
          placeholder="What needs to be done?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={handleInputFocus}
        />
      </div>
      {onNavigateToView && (
        <div className="view-todos-button-container">
          <button
            type="button"
            className="btn-view-todos"
            onClick={() => onNavigateToView('view-todos')}
          >
            👁️ View Todos
          </button>
        </div>
      )}
      
      {isExpanded && (
        <div className="form-expanded">
          <select
            className="todo-select"
            value={categoryId || (categories.length > 0 ? categories[0].id : '')}
            onChange={(e) => {
              const newCategoryId = e.target.value ? parseInt(e.target.value, 10) : null;
              console.log('Category changed to:', newCategoryId, 'Type:', typeof newCategoryId);
              setCategoryId(newCategoryId);
            }}
            required
          >
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          
          <select
            className="todo-select"
            value={todoType}
            onChange={(e) => setTodoType(e.target.value)}
          >
            <option value="task">Task (Daily/One-time)</option>
            <option value="goal">Long-term Goal</option>
            <option value="sub-goal">Sub-goal</option>
            <option value="daily">Daily Task</option>
            <option value="weekly">Weekly Task</option>
            <option value="monthly">Monthly Task</option>
          </select>
          
          {todoType === 'sub-goal' || todoType === 'daily' || todoType === 'weekly' || todoType === 'monthly' ? (
            <select
              className="todo-select"
              value={parentId || ''}
              onChange={(e) => setParentId(e.target.value ? parseInt(e.target.value, 10) : null)}
            >
              <option value="">No Parent (Top Level)</option>
              {getFlattenedTodos(todos).filter(t => 
                t.todo_type === 'goal' || t.todo_type === 'sub-goal'
              ).map(todo => (
                <option key={todo.id} value={todo.id}>
                  {getTodoPath(todo, todos)}
                </option>
              ))}
            </select>
          ) : null}
          
          <textarea
            className="todo-textarea"
            placeholder="Add a description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
          />
          <div className="form-group">
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#333' }}>
              Due Date & Time (optional)
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: '#666' }}>
                  Date
                </label>
                <input
                  type="date"
                  className="todo-input"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: '#666' }}>
                  Time
                </label>
                <input
                  type="time"
                  className="todo-input"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="form-actions">
            <button
              type="button"
              className="btn-cancel"
              onClick={() => {
                setIsExpanded(false);
                setTitle('');
                setDescription('');
              }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-submit" 
              disabled={!title.trim() || !categoryId || categoryId === ''}
            >
              Add Todo
            </button>
          </div>
        </div>
      )}
    </form>
  );
};

export default TodoForm;
