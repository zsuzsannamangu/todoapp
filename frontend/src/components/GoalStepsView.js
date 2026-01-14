import React, { useState, useEffect } from 'react';
import './GoalStepsView.css';
import { 
  getGoalSteps, 
  createGoalStep, 
  updateGoalStep, 
  deleteGoalStep,
  getCustomFields,
  createCustomField,
  updateCustomField,
  deleteCustomField,
  updateLongTermGoal
} from '../services/api';

const GoalStepsView = ({ goal, categories, onStepChange }) => {
  const [steps, setSteps] = useState([]);
  const [customFields, setCustomFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAddingStep, setIsAddingStep] = useState(false);
  const [isManagingFields, setIsManagingFields] = useState(false);
  const [editingStepId, setEditingStepId] = useState(null);
  const [selectedStep, setSelectedStep] = useState(null);
  const [expandedJobs, setExpandedJobs] = useState(new Set());
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalEditData, setGoalEditData] = useState({
    title: goal.title || '',
    description: goal.description || ''
  });
  const [stepFormData, setStepFormData] = useState({
    title: '',
    description: '',
    parent_step_id: null,
    custom_values: {}
  });
  const [fieldFormData, setFieldFormData] = useState({
    field_name: '',
    field_label: '',
    field_type: 'text',
    field_order: 0
  });
  const [editingFieldId, setEditingFieldId] = useState(null);

  useEffect(() => {
    fetchData();
    setGoalEditData({
      title: goal.title || '',
      description: goal.description || ''
    });
  }, [goal.id, goal.title, goal.description]);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('=== fetchData STARTED ===');
      console.log('Fetching data for goal ID:', goal.id);
      console.log('Calling getGoalSteps and getCustomFields...');
      
      const [stepsData, fieldsData] = await Promise.all([
        getGoalSteps(goal.id),
        getCustomFields(goal.id)
      ]);
      
      console.log('✅ Steps data received:', stepsData);
      console.log('Steps count:', stepsData?.length);
      console.log('✅ Custom fields data received:', fieldsData);
      console.log('Custom fields count:', fieldsData?.length);
      
      setSteps(stepsData || []);
      setCustomFields((fieldsData || []).sort((a, b) => a.field_order - b.field_order));
      
      console.log('State updated - steps:', stepsData?.length, 'fields:', fieldsData?.length);
    } catch (err) {
      console.error('❌ Error fetching data:', err);
      console.error('Error details:', err.response?.data || err.message);
      setError('Failed to load goal steps');
    } finally {
      setLoading(false);
      console.log('=== fetchData FINISHED ===');
    }
  };

  const handleStepInputChange = (e) => {
    const { name, value } = e.target;
    setStepFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleCustomValueChange = (fieldId, value) => {
    setStepFormData(prev => ({
      ...prev,
      custom_values: {
        ...prev.custom_values,
        [fieldId]: value
      }
    }));
  };

  const handleStepSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log('🔵 Submitting step form:', stepFormData);
      console.log('🔵 Editing step ID:', editingStepId);
      console.log('🔵 Custom values in form:', stepFormData.custom_values);
      
      const stepData = {
        long_term_goal_id: goal.id,
        parent_step_id: stepFormData.parent_step_id || null,
        title: stepFormData.title.trim(),
        description: stepFormData.description.trim() || null,
        step_order: stepFormData.parent_step_id 
          ? (steps.find(s => s.id === stepFormData.parent_step_id)?.children?.length || 0)
          : steps.length,
        custom_values: stepFormData.custom_values
      };

      console.log('🔵 Step data to send:', stepData);
      console.log('🔵 Custom values in stepData:', stepData.custom_values);

      let result;
      if (editingStepId) {
        console.log('🔵 Updating existing step:', editingStepId);
        result = await updateGoalStep(editingStepId, stepData);
        console.log('🔵 Update result:', result);
        console.log('🔵 Update result custom_values:', result?.custom_values);
      } else {
        console.log('🔵 Creating new step');
        result = await createGoalStep(stepData);
        console.log('🔵 Create result:', result);
        console.log('🔵 Create result custom_values:', result?.custom_values);
      }
      
      resetStepForm();
      await fetchData();
      onStepChange();
      console.log('✅ Step saved successfully');
    } catch (err) {
      console.error('❌ Error saving step:', err);
      console.error('❌ Error response:', err.response);
      console.error('❌ Error response data:', err.response?.data);
      setError(`Failed to save step: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
      alert(`Failed to save step: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
    }
  };

  const handleStepEdit = (step) => {
    console.log('🔵 Editing step:', step);
    console.log('🔵 Step custom_values:', step.custom_values);
    console.log('🔵 Step custom_values type:', typeof step.custom_values);
    console.log('🔵 Step custom_values keys:', step.custom_values ? Object.keys(step.custom_values) : 'none');
    
    setEditingStepId(step.id);
    setStepFormData({
      title: step.title || '',
      description: step.description || '',
      parent_step_id: step.parent_step_id || null,
      custom_values: step.custom_values ? { ...step.custom_values } : {}
    });
    setIsAddingStep(true);
    setSelectedStep(null);
    console.log('🔵 Form data set, custom_values:', step.custom_values ? { ...step.custom_values } : {});
  };

  const handleStepDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this step?')) {
      try {
        await deleteGoalStep(id);
        await fetchData();
        onStepChange();
        if (selectedStep?.id === id) {
          setSelectedStep(null);
        }
      } catch (err) {
        setError('Failed to delete step');
        console.error('Error deleting step:', err);
      }
    }
  };

  const resetStepForm = () => {
    setStepFormData({
      title: '',
      description: '',
      parent_step_id: null,
      custom_values: {}
    });
    setIsAddingStep(false);
    setEditingStepId(null);
  };

  const toggleJobExpansion = (jobId) => {
    setExpandedJobs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(jobId)) {
        newSet.delete(jobId);
      } else {
        newSet.add(jobId);
      }
      return newSet;
    });
  };

  // Get top-level steps (jobs) - these come from the API with children already attached
  const topLevelSteps = steps.filter(s => !s.parent_step_id || s.parent_step_id === null);

  const handleFieldInputChange = (e) => {
    const { name, value } = e.target;
    setFieldFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFieldSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log('Submitting field form with data:', fieldFormData);
      console.log('Goal ID:', goal.id);
      console.log('Editing field ID:', editingFieldId);
      
      const fieldData = {
        long_term_goal_id: goal.id,
        field_name: fieldFormData.field_name.trim(),
        field_label: fieldFormData.field_label.trim(),
        field_type: fieldFormData.field_type,
        field_order: customFields.length
      };

      console.log('Field data to send:', fieldData);

      let result;
      if (editingFieldId) {
        console.log('Updating existing field:', editingFieldId);
        result = await updateCustomField(editingFieldId, fieldData);
        console.log('Update result:', result);
      } else {
        console.log('Creating new field');
        result = await createCustomField(fieldData);
        console.log('Create result:', result);
      }
      
      if (!result) {
        throw new Error('No response from server');
      }
      
      // Clear form and refresh
      setFieldFormData({
        field_name: '',
        field_label: '',
        field_type: 'text',
        field_order: 0
      });
      setEditingFieldId(null);
      setError(null);
      
      // Refresh the data
      await fetchData();
      console.log('✅ Field saved successfully, data refreshed');
    } catch (err) {
      console.error('❌ Error saving field:', err);
      console.error('Error response:', err.response);
      console.error('Error response data:', err.response?.data);
      setError(`Failed to save custom field: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
      alert(`Failed to save custom field: ${err.response?.data?.detail || err.message || 'Unknown error'}`);
    }
  };

  const handleFieldEdit = (field) => {
    setEditingFieldId(field.id);
    setFieldFormData({
      field_name: field.field_name,
      field_label: field.field_label,
      field_type: field.field_type,
      field_order: field.field_order
    });
  };

  const handleFieldDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this custom field? All values will be deleted.')) {
      try {
        await deleteCustomField(id);
        await fetchData();
      } catch (err) {
        setError('Failed to delete custom field');
        console.error('Error deleting field:', err);
      }
    }
  };

  const handleToggleComplete = async (stepId, currentCompleted) => {
    try {
      await updateGoalStep(stepId, { completed: !currentCompleted });
      await fetchData();
      onStepChange();
    } catch (err) {
      setError('Failed to update step');
      console.error('Error updating step:', err);
    }
  };

  const handleGoalEditChange = (e) => {
    const { name, value } = e.target;
    setGoalEditData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleGoalSave = async (e) => {
    e.preventDefault();
    try {
      await updateLongTermGoal(goal.id, {
        title: goalEditData.title.trim(),
        description: goalEditData.description.trim() || null
      });
      setIsEditingGoal(false);
      onStepChange(); // Refresh the parent to get updated goal data
    } catch (err) {
      setError('Failed to update goal');
      console.error('Error updating goal:', err);
    }
  };

  const handleGoalCancel = () => {
    setGoalEditData({
      title: goal.title || '',
      description: goal.description || ''
    });
    setIsEditingGoal(false);
  };

  if (loading) {
    return <div className="loading">Loading steps...</div>;
  }

  return (
    <div className="goal-steps-view">
      <header className="header">
        {isEditingGoal ? (
          <form onSubmit={handleGoalSave} className="goal-edit-form">
            <div className="form-group">
              <label>Goal Title *</label>
              <input
                type="text"
                name="title"
                value={goalEditData.title}
                onChange={handleGoalEditChange}
                className="form-input"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Description (optional)</label>
              <textarea
                name="description"
                value={goalEditData.description}
                onChange={handleGoalEditChange}
                className="form-textarea"
                rows="3"
              />
            </div>
            <div className="form-actions">
              <button type="button" onClick={handleGoalCancel} className="btn-cancel">
                Cancel
              </button>
              <button type="submit" className="btn-submit">
                Save
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="goal-header-content">
              <h1>{goal.title}</h1>
              <button
                className="btn-edit-goal"
                onClick={() => setIsEditingGoal(true)}
                title="Edit goal"
              >
                ✏️
              </button>
            </div>
            {goal.description && <p>{goal.description}</p>}
            {goal.category && (
              <div className="goal-category-badge" style={{ backgroundColor: goal.category.color }}>
                {goal.category.name}
              </div>
            )}
          </>
        )}
      </header>

      {error && <div className="error-message">{error}</div>}

      {/* Custom Fields Management */}
      <div className="custom-fields-section">
        <div className="section-header">
          <h2>Custom Fields</h2>
          <button
            className="btn-toggle"
            onClick={() => setIsManagingFields(!isManagingFields)}
          >
            {isManagingFields ? 'Hide' : 'Manage'} Fields
          </button>
        </div>

        {isManagingFields && (
          <div className="fields-manager">
            <form onSubmit={handleFieldSubmit} className="field-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Field Name (internal) *</label>
                  <input
                    type="text"
                    name="field_name"
                    value={fieldFormData.field_name}
                    onChange={handleFieldInputChange}
                    placeholder="e.g., deadline, priority"
                    required
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Field Label (display) *</label>
                  <input
                    type="text"
                    name="field_label"
                    value={fieldFormData.field_label}
                    onChange={handleFieldInputChange}
                    placeholder="e.g., Deadline, Priority Level"
                    required
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label>Field Type *</label>
                  <select
                    name="field_type"
                    value={fieldFormData.field_type}
                    onChange={handleFieldInputChange}
                    className="form-select"
                  >
                    <option value="text">Text</option>
                    <option value="textarea">Textarea</option>
                    <option value="number">Number</option>
                    <option value="date">Date</option>
                  </select>
                </div>
                <div className="form-group">
                  <button type="submit" className="btn-save">
                    {editingFieldId ? 'Update' : 'Add'} Field
                  </button>
                  {editingFieldId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFieldId(null);
                        setFieldFormData({
                          field_name: '',
                          field_label: '',
                          field_type: 'text',
                          field_order: 0
                        });
                      }}
                      className="btn-cancel"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            </form>

            {customFields.length > 0 && (
              <div className="fields-list">
                {customFields.map(field => (
                  <div key={field.id} className="field-item">
                    <div className="field-info">
                      <strong>{field.field_label}</strong>
                      <span className="field-meta">({field.field_name} - {field.field_type})</span>
                    </div>
                    <div className="field-actions">
                      <button
                        onClick={() => handleFieldEdit(field)}
                        className="btn-edit"
                        title="Edit field"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleFieldDelete(field.id)}
                        className="btn-delete"
                        title="Delete field"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Job Fields (Sub-goals) Management */}
      <div className="steps-section">
        <div className="section-header">
          <h2>Possible Job Fields</h2>
          <button
            className="btn-add-step"
            onClick={() => {
              setIsAddingStep(true);
              setSelectedStep(null);
              setEditingStepId(null);
              setStepFormData({
                title: '',
                description: '',
                parent_step_id: null,
                custom_values: {}
              });
            }}
          >
            + Add Job Field
          </button>
        </div>

        {isAddingStep && (
          <form onSubmit={handleStepSubmit} className="step-form">
            <div className="form-group">
              <label>{stepFormData.parent_step_id ? 'Step Title *' : 'Job Field Title *'}</label>
              <input
                type="text"
                name="title"
                value={stepFormData.title}
                onChange={handleStepInputChange}
                required
                className="form-input"
                placeholder={stepFormData.parent_step_id ? "e.g., Research job requirements" : "e.g., Regulatory / Compliance Analyst"}
              />
            </div>

            {topLevelSteps.length > 0 && (
              <div className="form-group">
                <label>Add as step under (optional)</label>
                <select
                  name="parent_step_id"
                  value={stepFormData.parent_step_id || ''}
                  onChange={(e) => {
                    setStepFormData(prev => ({
                      ...prev,
                      parent_step_id: e.target.value ? parseInt(e.target.value) : null
                    }));
                  }}
                  className="form-select"
                >
                  <option value="">Top-level (New Job Field)</option>
                  {topLevelSteps.map(job => (
                    <option key={job.id} value={job.id}>{job.title}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Description (optional)</label>
              <textarea
                name="description"
                value={stepFormData.description}
                onChange={handleStepInputChange}
                className="form-textarea"
                rows="2"
                placeholder="Add details about this step"
              />
            </div>

            {customFields.length > 0 && (
              <div className="custom-fields-inputs">
                <label>Custom Fields</label>
                {customFields.map(field => (
                  <div key={field.id} className="form-group">
                    <label>{field.field_label}</label>
                    {field.field_type === 'textarea' ? (
                      <textarea
                        value={stepFormData.custom_values[field.id] || ''}
                        onChange={(e) => handleCustomValueChange(field.id, e.target.value)}
                        className="form-textarea"
                        rows="2"
                      />
                    ) : field.field_type === 'number' ? (
                      <input
                        type="number"
                        value={stepFormData.custom_values[field.id] || ''}
                        onChange={(e) => handleCustomValueChange(field.id, e.target.value)}
                        className="form-input"
                      />
                    ) : field.field_type === 'date' ? (
                      <input
                        type="date"
                        value={stepFormData.custom_values[field.id] || ''}
                        onChange={(e) => handleCustomValueChange(field.id, e.target.value)}
                        className="form-input"
                      />
                    ) : (
                      <input
                        type="text"
                        value={stepFormData.custom_values[field.id] || ''}
                        onChange={(e) => handleCustomValueChange(field.id, e.target.value)}
                        className="form-input"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="form-actions">
              <button type="button" onClick={resetStepForm} className="btn-cancel">
                Cancel
              </button>
              <button type="submit" className="btn-submit">
                {editingStepId ? 'Update' : stepFormData.parent_step_id ? 'Create Step' : 'Create Job Field'}
              </button>
            </div>
          </form>
        )}

        {topLevelSteps.length === 0 ? (
          <div className="empty-state">
            {customFields.length === 0 
              ? 'Create custom fields first, then add job fields.'
              : 'No job fields yet. Add your first job field!'}
          </div>
        ) : (
          <div className="steps-list">
            {topLevelSteps.map((job) => {
              const nestedSteps = (job.children && Array.isArray(job.children)) ? job.children : [];
              const isExpanded = expandedJobs.has(job.id);
              
              return (
                <div key={job.id} className="job-field-group">
                  <div
                    className={`step-card job-field ${job.completed ? 'completed' : ''} ${selectedStep?.id === job.id ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedStep(job);
                      setIsAddingStep(false);
                      setEditingStepId(null);
                    }}
                  >
                    <div className="step-header">
                      <button
                        className="expand-job-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleJobExpansion(job.id);
                        }}
                        title={isExpanded ? "Collapse" : "Expand"}
                      >
                        {isExpanded ? '▼' : '▶'}
                      </button>
                      <div className="step-checkbox">
                        <input
                          type="checkbox"
                          checked={job.completed}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleComplete(job.id, job.completed);
                          }}
                        />
                      </div>
                      <div className="step-content">
                        <h3>{job.title}</h3>
                        {job.description && (
                          <p className="step-description">{job.description}</p>
                        )}
                        {job.custom_values && Object.keys(job.custom_values).length > 0 && (
                          <div className="step-custom-values">
                            {customFields.map(field => {
                              const value = job.custom_values[field.id];
                              if (!value) return null;
                              return (
                                <div key={field.id} className="custom-value-item">
                                  <strong>{field.field_label}:</strong> {value}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <div className="step-actions">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsAddingStep(true);
                            setStepFormData({
                              title: '',
                              description: '',
                              parent_step_id: job.id,
                              custom_values: {}
                            });
                            setEditingStepId(null);
                          }}
                          className="btn-add-nested-step"
                          title="Add step to this job"
                        >
                          + Add Step
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStepEdit(job);
                          }}
                          className="btn-edit-step"
                          title="Edit job field"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStepDelete(job.id);
                          }}
                          className="btn-delete-step"
                          title="Delete job field"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  {isExpanded && nestedSteps.length > 0 && (
                    <div className="nested-steps">
                      <h4 className="nested-steps-title">Steps to achieve this job:</h4>
                      {nestedSteps.map((nestedStep) => (
                        <div
                          key={nestedStep.id}
                          className={`step-card nested-step ${nestedStep.completed ? 'completed' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStep(nestedStep);
                            setIsAddingStep(false);
                            setEditingStepId(null);
                          }}
                        >
                          <div className="step-header">
                            <div className="step-checkbox">
                              <input
                                type="checkbox"
                                checked={nestedStep.completed}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  handleToggleComplete(nestedStep.id, nestedStep.completed);
                                }}
                              />
                            </div>
                            <div className="step-content">
                              <h4>{nestedStep.title}</h4>
                              {nestedStep.description && (
                                <p className="step-description">{nestedStep.description}</p>
                              )}
                              {nestedStep.custom_values && Object.keys(nestedStep.custom_values).length > 0 && (
                                <div className="step-custom-values">
                                  {customFields.map(field => {
                                    const value = nestedStep.custom_values[field.id];
                                    if (!value) return null;
                                    return (
                                      <div key={field.id} className="custom-value-item">
                                        <strong>{field.field_label}:</strong> {value}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                            <div className="step-actions">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStepEdit(nestedStep);
                                }}
                                className="btn-edit-step"
                                title="Edit step"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStepDelete(nestedStep.id);
                                }}
                                className="btn-delete-step"
                                title="Delete step"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                      {nestedSteps.length === 0 && (
                        <div className="empty-nested-steps">
                          <p>No steps yet. Click "+ Add Step" on the job field above to add steps.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default GoalStepsView;
