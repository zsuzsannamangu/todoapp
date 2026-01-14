import React, { useState, useEffect } from 'react';
import './Jobs.css';
import { getJobs, createJob, updateJob, deleteJob } from '../services/api';

const Jobs = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [formData, setFormData] = useState({
    job_title: '',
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
    skills_prep_needed: ''
  });

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getJobs();
      setJobs(data);
    } catch (err) {
      setError('Failed to fetch jobs');
      console.error('Error fetching jobs:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const jobData = {
        ...formData,
        salary_min: formData.salary_min ? parseInt(formData.salary_min) : null,
        salary_max: formData.salary_max ? parseInt(formData.salary_max) : null,
        salary_senior: formData.salary_senior ? parseInt(formData.salary_senior) : null,
      };

      if (editingId) {
        await updateJob(editingId, jobData);
      } else {
        await createJob(jobData);
      }
      
      resetForm();
      await fetchJobs();
    } catch (err) {
      setError('Failed to save job');
      console.error('Error saving job:', err);
    }
  };

  const handleEdit = (job) => {
    setEditingId(job.id);
    setFormData({
      job_title: job.job_title || '',
      field: job.field || '',
      ease_to_enter: job.ease_to_enter || '',
      salary_min: job.salary_min || '',
      salary_max: job.salary_max || '',
      salary_senior: job.salary_senior || '',
      education_required: job.education_required || '',
      time_to_hire_ready: job.time_to_hire_ready || '',
      why_qualified: job.why_qualified || '',
      education_needed: job.education_needed || '',
      education_recommended: job.education_recommended || '',
      skills_prep_needed: job.skills_prep_needed || ''
    });
    setIsAdding(true);
    setSelectedJob(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this job?')) {
      try {
        await deleteJob(id);
        await fetchJobs();
        if (selectedJob?.id === id) {
          setSelectedJob(null);
        }
      } catch (err) {
        setError('Failed to delete job');
        console.error('Error deleting job:', err);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      job_title: '',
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
      skills_prep_needed: ''
    });
    setIsAdding(false);
    setEditingId(null);
  };

  const formatSalary = (job) => {
    if (job.salary_min && job.salary_max) {
      let salary = `$${job.salary_min.toLocaleString()}–$${job.salary_max.toLocaleString()}`;
      if (job.salary_senior) {
        salary += ` (Sr $${job.salary_senior.toLocaleString()})`;
      }
      return salary;
    }
    return 'Not specified';
  };

  if (loading) {
    return <div className="loading">Loading jobs...</div>;
  }

  return (
    <div className="jobs-container">
      <header className="header">
        <h1>Career Jobs</h1>
        <p>Track and manage career opportunities</p>
      </header>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="jobs-layout">
        {/* Jobs List */}
        <div className="jobs-list-section">
          <div className="jobs-list-header">
            <h2>Jobs ({jobs.length})</h2>
            <button 
              className="btn-add-job"
              onClick={() => {
                resetForm();
                setIsAdding(true);
                setSelectedJob(null);
              }}
            >
              + Add Job
            </button>
          </div>

          <div className="jobs-list">
            {jobs.length === 0 ? (
              <div className="empty-state">
                <p>No jobs yet. Add your first job to get started!</p>
              </div>
            ) : (
              jobs.map(job => (
                <div
                  key={job.id}
                  className={`job-card ${selectedJob?.id === job.id ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedJob(job);
                    setIsAdding(false);
                    setEditingId(null);
                  }}
                >
                  <div className="job-card-header">
                    <h3>{job.job_title}</h3>
                    <div className="job-card-actions">
                      <button
                        className="btn-edit-job"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(job);
                        }}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-delete-job"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(job.id);
                        }}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  {job.field && <div className="job-field">Field: {job.field}</div>}
                  {job.ease_to_enter && (
                    <div className="job-ease">Ease: {job.ease_to_enter}</div>
                  )}
                  <div className="job-salary">{formatSalary(job)}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Job Details / Form */}
        <div className="job-details-section">
          {isAdding || editingId ? (
            <div className="job-form-container">
              <h2>{editingId ? 'Edit Job' : 'Add New Job'}</h2>
              <form onSubmit={handleSubmit} className="job-form">
                <div className="form-row">
                  <div className="form-group">
                    <label>Job Title *</label>
                    <input
                      type="text"
                      name="job_title"
                      value={formData.job_title}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Field</label>
                    <input
                      type="text"
                      name="field"
                      value={formData.field}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Ease to Enter</label>
                    <input
                      type="text"
                      name="ease_to_enter"
                      value={formData.ease_to_enter}
                      onChange={handleInputChange}
                      placeholder="e.g., Easy, Medium, Hard"
                    />
                  </div>
                  <div className="form-group">
                    <label>Time to Hire-Ready</label>
                    <input
                      type="text"
                      name="time_to_hire_ready"
                      value={formData.time_to_hire_ready}
                      onChange={handleInputChange}
                      placeholder="e.g., 6-12 months"
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Salary Min ($)</label>
                    <input
                      type="number"
                      name="salary_min"
                      value={formData.salary_min}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>Salary Max ($)</label>
                    <input
                      type="number"
                      name="salary_max"
                      value={formData.salary_max}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className="form-group">
                    <label>Salary Senior ($)</label>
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
                  <textarea
                    name="education_required"
                    value={formData.education_required}
                    onChange={handleInputChange}
                    rows="2"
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
                    rows="3"
                  />
                </div>

                <div className="form-group">
                  <label>Skills / Prep Needed</label>
                  <textarea
                    name="skills_prep_needed"
                    value={formData.skills_prep_needed}
                    onChange={handleInputChange}
                    rows="3"
                  />
                </div>

                <div className="form-actions">
                  <button type="button" className="btn-cancel" onClick={resetForm}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-submit">
                    {editingId ? 'Update Job' : 'Add Job'}
                  </button>
                </div>
              </form>
            </div>
          ) : selectedJob ? (
            <div className="job-details">
              <div className="job-details-header">
                <h2>{selectedJob.job_title}</h2>
                <button
                  className="btn-edit-job"
                  onClick={() => handleEdit(selectedJob)}
                >
                  ✏️ Edit
                </button>
              </div>

              <div className="job-details-content">
                {selectedJob.field && (
                  <div className="detail-item">
                    <strong>Field:</strong> {selectedJob.field}
                  </div>
                )}
                {selectedJob.ease_to_enter && (
                  <div className="detail-item">
                    <strong>Ease to Enter:</strong> {selectedJob.ease_to_enter}
                  </div>
                )}
                <div className="detail-item">
                  <strong>Salary:</strong> {formatSalary(selectedJob)}
                </div>
                {selectedJob.time_to_hire_ready && (
                  <div className="detail-item">
                    <strong>Time to Hire-Ready:</strong> {selectedJob.time_to_hire_ready}
                  </div>
                )}
                {selectedJob.education_required && (
                  <div className="detail-item">
                    <strong>Education Required:</strong>
                    <p>{selectedJob.education_required}</p>
                  </div>
                )}
                {selectedJob.why_qualified && (
                  <div className="detail-item">
                    <strong>Why You're Qualified:</strong>
                    <p>{selectedJob.why_qualified}</p>
                  </div>
                )}
                {selectedJob.education_needed && (
                  <div className="detail-item">
                    <strong>Education Needed:</strong>
                    <p>{selectedJob.education_needed}</p>
                  </div>
                )}
                {selectedJob.education_recommended && (
                  <div className="detail-item">
                    <strong>Education Recommended:</strong>
                    <p>{selectedJob.education_recommended}</p>
                  </div>
                )}
                {selectedJob.skills_prep_needed && (
                  <div className="detail-item">
                    <strong>Skills / Prep Needed:</strong>
                    <p>{selectedJob.skills_prep_needed}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="job-placeholder">
              <p>Select a job from the list to view details, or click "Add Job" to create a new one.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Jobs;
