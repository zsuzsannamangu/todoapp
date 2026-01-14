import React, { useState, useEffect } from 'react';
import './Goals.css';
import { getGoals, createGoal, updateGoal, deleteGoal } from '../services/api';

const Goals = ({ goalType, categories = [] }) => {
  const [goals, setGoals] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: null,
    field: '',
    ease_to_enter: '',
    salary_min: '',
    salary_max: '',
    salary_senior: '',
    education_required: '',
    time_to_hire_ready: '',
    why_qualified: '',
    education_needed: '',
    education_recommended: '',
    skills_prep_needed: '',
    completed: false
  });

  useEffect(() => {
    fetchGoals();
    if (categories.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [goalType, selectedCategoryId, categories]);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getGoals(goalType, selectedCategoryId);
      setGoals(data);
    } catch (err) {
      setError('Failed to fetch goals');
      console.error('Error fetching goals:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const goalData = {
        ...formData,
        goal_type: goalType,
        category_id: formData.category_id || null,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : null,
        salary_senior: formData.salary_senior ? parseInt(formData.salary_senior) : null,
      };

      if (editingId) {
        await updateGoal(editingId, goalData);
      } else {
        await createGoal(goalData);
      }
      
      resetForm();
      await fetchGoals();
    } catch (err) {
      setError('Failed to save goal');
      console.error('Error saving goal:', err);
    }
  };

  const handleEdit = (goal) => {
    setEditingId(goal.id);
    setFormData({
      title: goal.title || '',
      description: goal.description || '',
      category_id: goal.category_id || null,
      field: goal.field || '',
      ease_to_enter: goal.ease_to_enter || '',
      salary_min: goal.salary_min || '',
      salary_max: goal.salary_max || '',
      salary_senior: goal.salary_senior || '',
      education_required: goal.education_required || '',
      time_to_hire_ready: goal.time_to_hire_ready || '',
      why_qualified: goal.why_qualified || '',
      education_needed: goal.education_needed || '',
      education_recommended: goal.education_recommended || '',
      skills_prep_needed: goal.skills_prep_needed || '',
      completed: goal.completed || false
    });
    setIsAdding(true);
    setSelectedGoal(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this goal?')) {
      try {
        await deleteGoal(id);
        await fetchGoals();
        if (selectedGoal?.id === id) {
          setSelectedGoal(null);
        }
      } catch (err) {
        setError('Failed to delete goal');
        console.error('Error deleting goal:', err);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category_id: selectedCategoryId,
      field: '',
      ease_to_enter: '',
      salary_min: '',
      salary_max: '',
      salary_senior: '',
      education_required: '',
      time_to_hire_ready: '',
      why_qualified: '',
      education_needed: '',
      education_recommended: '',
      skills_prep_needed: '',
      completed: false
    });
    setIsAdding(false);
    setEditingId(null);
  };

  const formatSalary = (goal) => {
    if (goal.salary_min && goal.salary_max) {
      let salary = `$${goal.salary_min.toLocaleString()}–$${goal.salary_max.toLocaleString()}`;
      if (goal.salary_senior) {
        salary += ` (Sr $${goal.salary_senior.toLocaleString()})`;
      }
      return salary;
    }
    return 'Not specified';
  };

  const filteredGoals = selectedCategoryId 
    ? goals.filter(g => g.category_id === selectedCategoryId)
    : goals;

  if (loading) {
    return <div className="loading">Loading goals...</div>;
  }

  const goalTypeLabel = goalType === 'long-term' ? 'Long-term' : 'Short-term';

  return (
    <div className="goals-container">
      <header className="header">
        <h1>{goalTypeLabel} Goals</h1>
        <p>Track and manage your {goalTypeLabel.toLowerCase()} goals</p>
      </header>

      {error && <div className="error-message">{error}</div>}

      {/* Category Filter */}
      {categories.length > 0 ? (
          <div className="category-filter-menu">
            <button
              className={`category-filter-item ${!selectedCategoryId ? 'active' : ''}`}
              onClick={() => setSelectedCategoryId(null)}
            >
              All {goalTypeLabel} Goals
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                className={`category-filter-item ${selectedCategoryId === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategoryId(cat.id)}
                style={{ borderLeftColor: cat.color }}
              >
                <span 
                  className="filter-color-dot" 
                  style={{ backgroundColor: cat.color }}
                />
                <span className="filter-label">{cat.name}</span>
                <span className="filter-count">
                  ({goals.filter(g => g.category_id === cat.id).length})
                </span>
              </button>
            ))}
          </div>
      ) : (
        <div className="no-categories-message">
          <p>📋 You need to create a category first before adding goals.</p>
          <p>Go to <strong>Categories</strong> in the sidebar to create your first category!</p>
        </div>
      )}

      {/* Goals Layout */}
      <div className="goals-layout">
        {/* Goals List */}
        <div className="goals-list-section">
          <div className="goals-list-header">
            <h2>Goals</h2>
            <button 
              className="btn-add-goal"
              onClick={() => {
                if (categories.length === 0) {
                  alert('Please create a category first! Go to Categories in the sidebar.');
                  return;
                }
                setIsAdding(true);
                setSelectedGoal(null);
                setFormData(prev => ({ ...prev, category_id: selectedCategoryId }));
              }}
            >
              + Add Goal
            </button>
          </div>

          {filteredGoals.length === 0 ? (
            <div className="empty-state">
              {categories.length === 0 
                ? 'Create a category to get started! Go to Categories in the sidebar.'
                : selectedCategoryId
                  ? 'No goals in this category yet.'
                  : 'No goals yet. Add your first goal!'}
            </div>
          ) : (
            <div className="goals-list">
              {filteredGoals.map(goal => (
                <div
                  key={goal.id}
                  className={`goal-card ${selectedGoal?.id === goal.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedGoal(goal);
                    setIsAdding(false);
                    setEditingId(null);
                  }}
                >
                  <div className="goal-card-header">
                    <h3>{goal.title}</h3>
                    <div className="goal-card-actions">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(goal);
                        }}
                        className="btn-edit-goal"
                        title="Edit goal"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(goal.id);
                        }}
                        className="btn-delete-goal"
                        title="Delete goal"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  {goal.category && (
                    <div className="goal-category-badge" style={{ backgroundColor: goal.category.color }}>
                      {goal.category.name}
                    </div>
                  )}
                  {goal.field && <div className="goal-field">Field: {goal.field}</div>}
                  {goal.salary_min && (
                    <div className="goal-salary">{formatSalary(goal)}</div>
                  )}
                  {goal.completed && (
                    <div className="goal-completed-badge">✓ Completed</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Goal Details/Form */}
        <div className="goal-details-section">
          {isAdding || editingId ? (
            <div className="goal-form-container">
              <h2>{editingId ? 'Edit Goal' : 'Add New Goal'}</h2>
              <form onSubmit={handleSubmit} className="goal-form">
                <div className="form-group">
                  <label>Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    name="category_id"
                    value={formData.category_id || ''}
                    onChange={handleInputChange}
                  >
                    <option value="">No category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {goalType === 'long-term' && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Field</label>
                        <input
                          type="text"
                          name="field"
                          value={formData.field}
                          onChange={handleInputChange}
                        />
                      </div>
                      <div className="form-group">
                        <label>Ease to Enter</label>
                        <input
                          type="text"
                          name="ease_to_enter"
                          value={formData.ease_to_enter}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Salary Min</label>
                        <input
                          type="number"
                          name="salary_min"
                          value={formData.salary_min}
                          onChange={handleInputChange}
                        />
                      </div>
                      <div className="form-group">
                        <label>Salary Max</label>
                        <input
                          type="number"
                          name="salary_max"
                          value={formData.salary_max}
                          onChange={handleInputChange}
                        />
                      </div>
                      <div className="form-group">
                        <label>Salary Senior</label>
                        <input
                          type="number"
                          name="salary_senior"
                          value={formData.salary_senior}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Education Required</label>
                      <input
                        type="text"
                        name="education_required"
                        value={formData.education_required}
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="form-group">
                      <label>Time to Hire-Ready</label>
                      <input
                        type="text"
                        name="time_to_hire_ready"
                        value={formData.time_to_hire_ready}
                        onChange={handleInputChange}
                      />
                    </div>

                    <div className="form-group">
                      <label>Why You're Qualified</label>
                      <textarea
                        name="why_qualified"
                        value={formData.why_qualified}
                        onChange={handleInputChange}
                        rows="3"
                      />
                    </div>

                    <div className="form-group">
                      <label>Education Needed</label>
                      <textarea
                        name="education_needed"
                        value={formData.education_needed}
                        onChange={handleInputChange}
                        rows="2"
                      />
                    </div>

                    <div className="form-group">
                      <label>Education Recommended</label>
                      <textarea
                        name="education_recommended"
                        value={formData.education_recommended}
                        onChange={handleInputChange}
                        rows="2"
                      />
                    </div>

                    <div className="form-group">
                      <label>Skills/Prep Needed</label>
                      <textarea
                        name="skills_prep_needed"
                        value={formData.skills_prep_needed}
                        onChange={handleInputChange}
                        rows="3"
                      />
                    </div>
                  </>
                )}

                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      name="completed"
                      checked={formData.completed}
                      onChange={handleInputChange}
                    />
                    Completed
                  </label>
                </div>

                <div className="form-actions">
                  <button type="button" onClick={resetForm} className="btn-cancel">
                    Cancel
                  </button>
                  <button type="submit" className="btn-submit">
                    {editingId ? 'Update' : 'Create'} Goal
                  </button>
                </div>
              </form>
            </div>
          ) : selectedGoal ? (
            <div className="goal-details">
              <div className="goal-details-header">
                <h2>{selectedGoal.title}</h2>
                <div className="goal-actions">
                  <button onClick={() => handleEdit(selectedGoal)} className="btn-edit-goal">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(selectedGoal.id)} className="btn-delete-goal">
                    Delete
                  </button>
                </div>
              </div>
              <div className="goal-details-content">
                {selectedGoal.description && (
                  <div className="detail-item">
                    <strong>Description</strong>
                    <p>{selectedGoal.description}</p>
                  </div>
                )}
                {selectedGoal.category && (
                  <div className="detail-item">
                    <strong>Category</strong>
                    <p>
                      <span 
                        className="category-badge" 
                        style={{ backgroundColor: selectedGoal.category.color }}
                      >
                        {selectedGoal.category.name}
                      </span>
                    </p>
                  </div>
                )}
                {selectedGoal.field && (
                  <div className="detail-item">
                    <strong>Field</strong>
                    <p>{selectedGoal.field}</p>
                  </div>
                )}
                {selectedGoal.ease_to_enter && (
                  <div className="detail-item">
                    <strong>Ease to Enter</strong>
                    <p>{selectedGoal.ease_to_enter}</p>
                  </div>
                )}
                {selectedGoal.salary_min && (
                  <div className="detail-item">
                    <strong>Salary</strong>
                    <p>{formatSalary(selectedGoal)}</p>
                  </div>
                )}
                {selectedGoal.education_required && (
                  <div className="detail-item">
                    <strong>Education Required</strong>
                    <p>{selectedGoal.education_required}</p>
                  </div>
                )}
                {selectedGoal.time_to_hire_ready && (
                  <div className="detail-item">
                    <strong>Time to Hire-Ready</strong>
                    <p>{selectedGoal.time_to_hire_ready}</p>
                  </div>
                )}
                {selectedGoal.why_qualified && (
                  <div className="detail-item">
                    <strong>Why You're Qualified</strong>
                    <p>{selectedGoal.why_qualified}</p>
                  </div>
                )}
                {selectedGoal.education_needed && (
                  <div className="detail-item">
                    <strong>Education Needed</strong>
                    <p>{selectedGoal.education_needed}</p>
                  </div>
                )}
                {selectedGoal.education_recommended && (
                  <div className="detail-item">
                    <strong>Education Recommended</strong>
                    <p>{selectedGoal.education_recommended}</p>
                  </div>
                )}
                {selectedGoal.skills_prep_needed && (
                  <div className="detail-item">
                    <strong>Skills/Prep Needed</strong>
                    <p>{selectedGoal.skills_prep_needed}</p>
                  </div>
                )}
                <div className="detail-item">
                  <strong>Status</strong>
                  <p>{selectedGoal.completed ? '✓ Completed' : '○ In Progress'}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="goal-placeholder">
              Select a goal to view details, or click "Add Goal" to create a new one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Goals;
