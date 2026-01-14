import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getTodos = async () => {
  const response = await api.get('/todos');
  return response.data;
};

export const getTodo = async (id) => {
  const response = await api.get(`/todos/${id}`);
  return response.data;
};

export const createTodo = async (todo) => {
  const response = await api.post('/todos', todo);
  return response.data;
};

export const updateTodo = async (id, todo) => {
  const response = await api.put(`/todos/${id}`, todo);
  return response.data;
};

export const deleteTodo = async (id) => {
  const response = await api.delete(`/todos/${id}`);
  return response.data;
};

// Category API functions
export const getCategories = async () => {
  const response = await api.get('/categories');
  return response.data;
};

export const getCategory = async (id) => {
  const response = await api.get(`/categories/${id}`);
  return response.data;
};

export const createCategory = async (category) => {
  const response = await api.post('/categories', category);
  return response.data;
};

export const updateCategory = async (id, category) => {
  const response = await api.put(`/categories/${id}`, category);
  return response.data;
};

export const deleteCategory = async (id) => {
  const response = await api.delete(`/categories/${id}`);
  return response.data;
};

export const getTodosByCategory = async (categoryId) => {
  const response = await api.get(`/todos?category_id=${categoryId}`);
  return response.data;
};

// Job API functions
export const getJobs = async () => {
  const response = await api.get('/jobs');
  return response.data;
};

export const getJob = async (id) => {
  const response = await api.get(`/jobs/${id}`);
  return response.data;
};

export const createJob = async (job) => {
  const response = await api.post('/jobs', job);
  return response.data;
};

export const updateJob = async (id, job) => {
  const response = await api.put(`/jobs/${id}`, job);
  return response.data;
};

export const deleteJob = async (id) => {
  const response = await api.delete(`/jobs/${id}`);
  return response.data;
};

// Long-term Goal API functions
export const getLongTermGoals = async (categoryId = null) => {
  console.log('getLongTermGoals called with categoryId:', categoryId);
  const url = categoryId ? `/long-term-goals?category_id=${categoryId}` : '/long-term-goals';
  console.log('Making API request to:', url);
  console.log('Full URL will be: http://localhost:8000/api' + url);
  try {
    const response = await api.get(url);
    console.log('API response received:', response);
    console.log('Response status:', response.status);
    console.log('Response data:', response.data);
    return response.data;
  } catch (error) {
    console.error('API call failed:', error);
    console.error('Error config:', error.config);
    throw error;
  }
};

export const getLongTermGoal = async (id) => {
  const response = await api.get(`/long-term-goals/${id}`);
  return response.data;
};

export const createLongTermGoal = async (goal) => {
  const response = await api.post('/long-term-goals', goal);
  return response.data;
};

export const updateLongTermGoal = async (id, goal) => {
  const response = await api.put(`/long-term-goals/${id}`, goal);
  return response.data;
};

export const deleteLongTermGoal = async (id) => {
  const response = await api.delete(`/long-term-goals/${id}`);
  return response.data;
};

// Custom Field API functions
export const getCustomFields = async (goalId) => {
  console.log('getCustomFields called with goalId:', goalId, 'Type:', typeof goalId);
  const url = `/long-term-goals/${goalId}/custom-fields`;
  console.log('Making API request to:', url);
  try {
    const response = await api.get(url);
    console.log('getCustomFields response:', response);
    console.log('getCustomFields response.data:', response.data);
    console.log('getCustomFields response.data type:', typeof response.data);
    console.log('getCustomFields response.data is array?', Array.isArray(response.data));
    return response.data;
  } catch (error) {
    console.error('getCustomFields error:', error);
    throw error;
  }
};

export const createCustomField = async (field) => {
  console.log('createCustomField called with:', field);
  try {
    const response = await api.post('/custom-fields', field);
    console.log('createCustomField response:', response);
    console.log('createCustomField response.data:', response.data);
    return response.data;
  } catch (error) {
    console.error('createCustomField error:', error);
    console.error('Error response:', error.response);
    throw error;
  }
};

export const updateCustomField = async (id, field) => {
  const response = await api.put(`/custom-fields/${id}`, field);
  return response.data;
};

export const deleteCustomField = async (id) => {
  const response = await api.delete(`/custom-fields/${id}`);
  return response.data;
};

// Goal Step API functions
export const getGoalSteps = async (goalId) => {
  console.log('getGoalSteps called with goalId:', goalId, 'Type:', typeof goalId);
  const url = `/long-term-goals/${goalId}/steps`;
  console.log('Making API request to:', url);
  try {
    const response = await api.get(url);
    console.log('getGoalSteps response:', response);
    console.log('getGoalSteps response.data:', response.data);
    console.log('getGoalSteps response.data type:', typeof response.data);
    console.log('getGoalSteps response.data is array?', Array.isArray(response.data));
    return response.data;
  } catch (error) {
    console.error('getGoalSteps error:', error);
    throw error;
  }
};

export const getGoalStep = async (id) => {
  const response = await api.get(`/goal-steps/${id}`);
  return response.data;
};

export const createGoalStep = async (step) => {
  console.log('createGoalStep called with:', step);
  console.log('createGoalStep custom_values:', step.custom_values);
  try {
    const response = await api.post('/goal-steps', step);
    console.log('createGoalStep response:', response);
    console.log('createGoalStep response.data:', response.data);
    console.log('createGoalStep response.data.custom_values:', response.data?.custom_values);
    return response.data;
  } catch (error) {
    console.error('createGoalStep error:', error);
    console.error('Error response:', error.response);
    throw error;
  }
};

export const updateGoalStep = async (id, step) => {
  console.log('updateGoalStep called with id:', id, 'step:', step);
  console.log('updateGoalStep custom_values:', step.custom_values);
  try {
    const response = await api.put(`/goal-steps/${id}`, step);
    console.log('updateGoalStep response:', response);
    console.log('updateGoalStep response.data:', response.data);
    console.log('updateGoalStep response.data.custom_values:', response.data?.custom_values);
    return response.data;
  } catch (error) {
    console.error('updateGoalStep error:', error);
    console.error('Error response:', error.response);
    throw error;
  }
};

export const deleteGoalStep = async (id) => {
  const response = await api.delete(`/goal-steps/${id}`);
  return response.data;
};
