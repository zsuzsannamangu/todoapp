import React, { useState, useEffect } from 'react';
import './LongTermGoalsView.css';
import { createLongTermGoal, deleteLongTermGoal } from '../services/api';

const LongTermGoalsView = ({ categories, longTermGoals, onGoalChange }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories.length > 0 ? categories[0].id : null);
  const [error, setError] = useState(null);
  
  // Debug: log the goals received
  useEffect(() => {
    console.log('=== LongTermGoalsView DEBUG ===');
    console.log('Received goals:', longTermGoals);
    console.log('Goals length:', longTermGoals?.length);
    console.log('Is array?', Array.isArray(longTermGoals));
    if (longTermGoals && longTermGoals.length > 0) {
      console.log('All goal titles:', longTermGoals.map(g => g.title));
      console.log('Looking for "Get a Job":', longTermGoals.find(g => g.title === 'Get a Job'));
    }
    console.log('==============================');
  }, [longTermGoals]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setError('Please enter a goal title.');
      return;
    }
    
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    
    try {
      await createLongTermGoal({
        title: title.trim(),
        description: description.trim() || null,
        category_id: categoryId
      });
      
      setTitle('');
      setDescription('');
      setCategoryId(categories.length > 0 ? categories[0].id : null);
      setError(null);
      onGoalChange();
    } catch (err) {
      setError('Failed to create long-term goal');
      console.error('Error creating goal:', err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this long-term goal? All steps will be deleted too.')) {
      try {
        await deleteLongTermGoal(id);
        onGoalChange();
      } catch (err) {
        setError('Failed to delete goal');
        console.error('Error deleting goal:', err);
      }
    }
  };

  if (categories.length === 0) {
    return (
      <div className="long-term-goals-view">
        <header className="header">
          <h1>Long-term Goals</h1>
          <p>Create and manage your long-term goals</p>
        </header>
        <div className="no-categories-message">
          <p>📋 You need to create a category first before adding long-term goals.</p>
          <p>Go to <strong>Categories</strong> in the sidebar to create your first category!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="long-term-goals-view">
      <header className="header">
        <h1>Long-term Goals</h1>
        <p>Create a new long-term goal. It will appear as a subcategory in the sidebar.</p>
      </header>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit} className="long-term-goal-form">
        <div className="form-group">
          <label>Goal Title *</label>
          <input
            type="text"
            className="form-input"
            placeholder="e.g., Get a job in tech, Learn Spanish"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Category *</label>
          <select
            className="form-select"
            value={categoryId || ''}
            onChange={(e) => setCategoryId(e.target.value ? parseInt(e.target.value) : null)}
            required
          >
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Description (optional)</label>
          <textarea
            className="form-textarea"
            placeholder="Add a description for this long-term goal"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-submit">
            Create Long-term Goal
          </button>
        </div>
      </form>

      {longTermGoals && longTermGoals.length > 0 ? (
        <div className="goals-list-section">
          <h2>Your Long-term Goals ({longTermGoals.length})</h2>
          <div className="goals-grid">
            {longTermGoals.map(goal => {
              console.log('Rendering goal card:', goal);
              return (
                <div key={goal.id} className="goal-card">
                  <div className="goal-card-header">
                    <h3>{goal.title || `Goal ${goal.id}`}</h3>
                    <button
                      className="btn-delete-goal"
                      onClick={() => handleDelete(goal.id)}
                      title="Delete goal"
                    >
                      🗑️
                    </button>
                  </div>
                  {goal.description && (
                    <p className="goal-description">{goal.description}</p>
                  )}
                  {goal.category && (
                    <div className="goal-category-badge" style={{ backgroundColor: goal.category.color }}>
                      {goal.category.name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="goals-list-section">
          <h2>Your Long-term Goals</h2>
          <p style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
            No goals yet. Create your first long-term goal above!
            {longTermGoals ? ` (Received ${longTermGoals.length} goals)` : ' (No goals data)'}
          </p>
        </div>
      )}
    </div>
  );
};

export default LongTermGoalsView;
