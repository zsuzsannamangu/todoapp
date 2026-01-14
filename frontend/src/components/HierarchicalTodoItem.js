import React, { useState } from 'react';
import './HierarchicalTodoItem.css';
import TodoItem from './TodoItem';

const HierarchicalTodoItem = ({ 
  todo, 
  categories, 
  expandedTodos, 
  onToggleExpand, 
  onToggleComplete, 
  onUpdate, 
  onDelete,
  level = 0 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const hasChildren = todo.children && todo.children.length > 0;
  const isExpanded = expandedTodos.has(todo.id);
  
  const getTypeIcon = (type) => {
    switch(type) {
      case 'goal': return '🎯';
      case 'sub-goal': return '📌';
      case 'daily': return '📅';
      case 'weekly': return '📆';
      case 'monthly': return '🗓️';
      default: return '📝';
    }
  };

  const getTypeLabel = (type) => {
    switch(type) {
      case 'goal': return 'Goal';
      case 'sub-goal': return 'Sub-goal';
      case 'daily': return 'Daily';
      case 'weekly': return 'Weekly';
      case 'monthly': return 'Monthly';
      default: return 'Task';
    }
  };

  // Calculate completion percentage for goals/sub-goals
  const getCompletionStats = (todo) => {
    if (!hasChildren) return null;
    const completed = todo.children.filter(c => c.completed).length;
    const total = todo.children.length;
    return { completed, total, percentage: total > 0 ? Math.round((completed / total) * 100) : 0 };
  };

  const stats = getCompletionStats(todo);

  return (
    <div className={`hierarchical-todo-item level-${level}`}>
      <div className="hierarchical-todo-header">
        {hasChildren && (
          <button
            className="expand-button"
            onClick={() => onToggleExpand(todo.id)}
            aria-label={isExpanded ? "Collapse" : "Expand"}
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        )}
        {!hasChildren && <span className="expand-spacer"></span>}
        
        <span className="todo-type-badge" title={getTypeLabel(todo.todo_type)}>
          {getTypeIcon(todo.todo_type)}
        </span>
        
        <div className="hierarchical-todo-content">
          <TodoItem
            todo={todo}
            categories={categories}
            onToggleComplete={onToggleComplete}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
          
          {stats && (
            <div className="completion-stats">
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${stats.percentage}%` }}
                ></div>
              </div>
              <span className="stats-text">
                {stats.completed} of {stats.total} completed ({stats.percentage}%)
              </span>
            </div>
          )}
        </div>
      </div>
      
      {hasChildren && isExpanded && (
        <div className="hierarchical-todo-children">
          {todo.children.map(child => (
            <HierarchicalTodoItem
              key={child.id}
              todo={child}
              categories={categories}
              expandedTodos={expandedTodos}
              onToggleExpand={onToggleExpand}
              onToggleComplete={onToggleComplete}
              onUpdate={onUpdate}
              onDelete={onDelete}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default HierarchicalTodoItem;
