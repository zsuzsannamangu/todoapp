import React, { useState, useEffect } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import TodoList from './components/TodoList';
import TodoForm from './components/TodoForm';
import ViewTodos from './components/ViewTodos';
import CategoryManager from './components/CategoryManager';
import LongTermGoalsView from './components/LongTermGoalsView';
import GoalStepsView from './components/GoalStepsView';
import Favicon from './components/Favicon';
import { getTodos, createTodo, updateTodo, deleteTodo, getCategories, getLongTermGoals } from './services/api';

function App() {
  const [todos, setTodos] = useState([]);
  const [categories, setCategories] = useState([]);
  const [longTermGoals, setLongTermGoals] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('view-todos');

  useEffect(() => {
    console.log('App useEffect called - fetching data...');
    fetchTodos();
    fetchCategories();
    console.log('About to call fetchLongTermGoals...');
    fetchLongTermGoals();
    console.log('Called fetchLongTermGoals');
  }, []);

  const fetchTodos = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTodos();
      setTodos(data);
    } catch (err) {
      setError('Failed to fetch todos. Make sure the backend is running on http://localhost:8000');
      console.error('Error fetching todos:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const data = await getCategories();
      console.log('Fetched categories:', data); // Debug log
      setCategories(data);
      if (data.length > 0 && !selectedCategoryId) {
        setSelectedCategoryId(data[0].id);
      } else if (data.length === 0) {
        // If no categories exist, switch to categories view to create one
        setActiveView('categories');
        setSelectedCategoryId(null);
      } else if (activeView === 'categories' && data.length > 0) {
        // If we were on categories and now have categories, switch to view todos
        setActiveView('view-todos');
        setSelectedCategoryId(data[0].id);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
      setError('Failed to load categories. Please refresh the page.');
    }
  };

  const fetchLongTermGoals = async () => {
    console.log('=== fetchLongTermGoals STARTED ===');
    try {
      console.log('Calling getLongTermGoals API...');
      const data = await getLongTermGoals();
      console.log('✅ API call successful!');
      console.log('Fetched long-term goals:', data);
      console.log('Type of data:', typeof data);
      console.log('Is array?', Array.isArray(data));
      console.log('Data length:', data?.length);
      if (data && Array.isArray(data) && data.length > 0) {
        console.log('First goal:', data[0]);
        console.log('First goal keys:', Object.keys(data[0]));
      }
      console.log('Setting longTermGoals state...');
      setLongTermGoals(data || []);
      console.log('✅ State updated');
    } catch (err) {
      console.error('❌ ERROR fetching long-term goals:', err);
      console.error('Error type:', err.constructor.name);
      console.error('Error message:', err.message);
      console.error('Error response:', err.response);
      console.error('Error response data:', err.response?.data);
      console.error('Error response status:', err.response?.status);
      setError('Failed to load long-term goals. Please refresh the page.');
    }
    console.log('=== fetchLongTermGoals FINISHED ===');
  };

  const handleCreateTodo = async (todoData) => {
    try {
      if (!todoData.category_id) {
        setError('Please select a category before creating a todo.');
        return;
      }
      console.log('Creating todo with data:', todoData); // Debug log
      console.log('Category ID type:', typeof todoData.category_id, 'Value:', todoData.category_id);
      const newTodo = await createTodo(todoData);
      console.log('Todo created successfully:', newTodo); // Debug log
      // Add immediately for better UX, then refresh to ensure consistency
      setTodos([newTodo, ...todos]);
      // Refresh in background to ensure we have the latest data
      fetchTodos().catch(err => console.error('Error refreshing todos:', err));
      setError(null);
    } catch (err) {
      console.error('Full error object:', err);
      console.error('Error response:', err.response);
      console.error('Error response data:', err.response?.data);
      console.error('Error message:', err.message);
      
      let errorMessage = 'Failed to create todo';
      
      if (err.response) {
        // Server responded with error
        errorMessage = err.response.data?.detail || 
                      err.response.data?.message || 
                      err.response.statusText || 
                      `Server error: ${err.response.status}`;
      } else if (err.request) {
        // Request was made but no response received
        errorMessage = 'No response from server. Is the backend running on http://localhost:8000?';
      } else {
        // Something else happened
        errorMessage = err.message || 'Failed to create todo';
      }
      
      setError(errorMessage);
      alert(`Error: ${errorMessage}`); // Also show alert for visibility
    }
  };

  const handleCategoryChange = async () => {
    await fetchCategories();
    await fetchTodos();
    // If we were on categories and now have categories, switch to view todos
    if (activeView === 'categories') {
      const updatedCategories = await getCategories();
      if (updatedCategories.length > 0 && categories.length === 0) {
        setActiveView('view-todos');
        setSelectedCategoryId(updatedCategories[0].id);
      }
    }
  };

  const handleUpdateTodo = async (id, todoData) => {
    try {
      const updatedTodo = await updateTodo(id, todoData);
      setTodos(todos.map(todo => todo.id === id ? updatedTodo : todo));
    } catch (err) {
      setError('Failed to update todo');
      console.error('Error updating todo:', err);
    }
  };

  const handleDeleteTodo = async (id) => {
    try {
      await deleteTodo(id);
      setTodos(todos.filter(todo => todo.id !== id));
    } catch (err) {
      setError('Failed to delete todo');
      console.error('Error deleting todo:', err);
    }
  };

  const handleToggleComplete = async (id, completed) => {
    await handleUpdateTodo(id, { completed: !completed });
  };

  const renderContent = () => {
    switch (activeView) {
      case 'add-todo':
        return (
          <>
            <header className="header">
              <h1>Add Todo</h1>
              <p>Create a new todo item</p>
            </header>

            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <TodoForm 
              onSubmit={handleCreateTodo} 
              categories={categories}
              todos={todos}
              defaultCategoryId={selectedCategoryId}
              onNavigateToView={setActiveView}
            />
          </>
        );
      
      case 'view-todos':
        return (
          <ViewTodos
            todos={todos}
            categories={categories}
            onToggleComplete={handleToggleComplete}
            onUpdate={handleUpdateTodo}
            onDelete={handleDeleteTodo}
            loading={loading}
          />
        );
      case 'categories':
        return (
          <>
            <header className="header">
              <h1>Categories</h1>
              <p>Manage your todo categories</p>
            </header>
            <CategoryManager 
              categories={categories}
              onCategoryChange={handleCategoryChange}
            />
          </>
        );
      case 'long-term-goals':
        return (
          <LongTermGoalsView
            categories={categories}
            longTermGoals={longTermGoals}
            onGoalChange={fetchLongTermGoals}
          />
        );
      default:
        // Check if activeView is a specific long-term goal (format: long-term-goal-{id})
        if (activeView.startsWith('long-term-goal-')) {
          const goalId = parseInt(activeView.replace('long-term-goal-', ''));
          const goal = longTermGoals.find(g => g.id === goalId);
          if (goal) {
            return (
              <GoalStepsView
                key={goal.id} // Force re-render when goal changes
                goal={goal}
                categories={categories}
                onStepChange={fetchLongTermGoals}
              />
            );
          }
        }
        return null;
    }
  };

  return (
    <div className="App">
      <Favicon />
      <Sidebar 
        activeView={activeView} 
        setActiveView={setActiveView}
        longTermGoals={longTermGoals}
      />
      {/* Debug info - remove later */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{ position: 'fixed', bottom: '10px', right: '10px', background: 'rgba(0,0,0,0.8)', color: 'white', padding: '10px', fontSize: '12px', zIndex: 9999, borderRadius: '4px' }}>
          Long-term Goals: {longTermGoals?.length || 0}
        </div>
      )}
      <div className="main-content">
        <div className="container">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

export default App;
