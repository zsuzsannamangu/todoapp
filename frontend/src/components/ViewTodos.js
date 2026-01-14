import React, { useState } from 'react';
import './ViewTodos.css';
import HierarchicalTodoItem from './HierarchicalTodoItem';

const ViewTodos = ({ todos, categories, onToggleComplete, onUpdate, onDelete, loading }) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [expandedTodos, setExpandedTodos] = useState(new Set());

  // Filter todos by category (only top-level todos)
  const filteredTodos = selectedCategoryId 
    ? todos.filter(t => t.category_id === selectedCategoryId && !t.parent_id)
    : todos.filter(t => !t.parent_id);

  const toggleExpand = (todoId) => {
    setExpandedTodos(prev => {
      const newSet = new Set(prev);
      if (newSet.has(todoId)) {
        newSet.delete(todoId);
      } else {
        newSet.add(todoId);
      }
      return newSet;
    });
  };

  // Helper to recursively count all todos (including children)
  const countAllTodos = (todoList) => {
    let total = 0;
    let completed = 0;
    const countRecursive = (todos) => {
      todos.forEach(todo => {
        total++;
        if (todo.completed) completed++;
        if (todo.children && todo.children.length > 0) {
          countRecursive(todo.children);
        }
      });
    };
    countRecursive(todoList);
    return { total, completed };
  };

  // Get category stats (recursively count all todos in category)
  const getCategoryStats = (categoryId) => {
    const categoryTodos = todos.filter(t => t.category_id === categoryId);
    return countAllTodos(categoryTodos);
  };
  
  // Get all todos count (recursively)
  const allStats = countAllTodos(todos);

  if (loading) {
    return <div className="loading">Loading todos...</div>;
  }

  if (categories.length === 0) {
    return (
      <div className="empty-state">
        <p>No categories yet. Create your first category in Categories to get started! 🎉</p>
      </div>
    );
  }

  return (
    <div className="view-todos">
      <header className="header">
        <h1>View Todos</h1>
        <p>Browse todos by category</p>
      </header>

      {/* Category Filter Menu */}
      <div className="category-menu">
        <button
          className={`category-filter-item ${selectedCategoryId === null ? 'active' : ''}`}
          onClick={() => setSelectedCategoryId(null)}
        >
          <span className="filter-icon">📋</span>
          <span className="filter-label">All Todos</span>
          <span className="filter-count">({allStats.completed}/{allStats.total})</span>
        </button>
        
        {categories.map(category => {
          const stats = getCategoryStats(category.id);
          return (
            <button
              key={category.id}
              className={`category-filter-item ${selectedCategoryId === category.id ? 'active' : ''}`}
              onClick={() => setSelectedCategoryId(category.id)}
              style={{ borderLeftColor: category.color }}
            >
              <span 
                className="filter-color-dot"
                style={{ backgroundColor: category.color }}
              ></span>
              <span className="filter-label">{category.name}</span>
              <span className="filter-count">
                {stats.completed}/{stats.total}
              </span>
            </button>
          );
        })}
      </div>

      {/* Todos List */}
      <div className="todos-section">
        {filteredTodos.length === 0 ? (
          <div className="empty-state">
            <p>
              {selectedCategoryId 
                ? `No todos in this category yet. Add a todo to get started! 🎉`
                : `No todos yet. Add your first todo to get started! 🎉`
              }
            </p>
          </div>
        ) : (
          <div className="todos-container">
            {filteredTodos.map(todo => (
              <HierarchicalTodoItem
                key={todo.id}
                todo={todo}
                categories={categories}
                expandedTodos={expandedTodos}
                onToggleExpand={toggleExpand}
                onToggleComplete={onToggleComplete}
                onUpdate={onUpdate}
                onDelete={onDelete}
                level={0}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewTodos;
