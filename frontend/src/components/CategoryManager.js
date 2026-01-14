import React, { useState } from 'react';
import './CategoryManager.css';
import { createCategory, updateCategory, deleteCategory } from '../services/api';

const CategoryManager = ({ categories, onCategoryChange }) => {
  const [isAdding, setIsAdding] = useState(categories.length === 0); // Auto-expand if no categories
  const [editingId, setEditingId] = useState(null);
  const [newCategory, setNewCategory] = useState({ name: '', color: '#667eea' });
  const [editCategory, setEditCategory] = useState({ name: '', color: '#667eea' });

  const handleAdd = async () => {
    if (newCategory.name.trim()) {
      try {
        await createCategory({
          name: newCategory.name.trim(),
          color: newCategory.color,
        });
        setNewCategory({ name: '', color: '#667eea' });
        setIsAdding(false);
        onCategoryChange();
      } catch (err) {
        alert('Failed to create category. It may already exist.');
      }
    }
  };

  const handleEdit = async (id) => {
    if (editCategory.name.trim()) {
      try {
        await updateCategory(id, {
          name: editCategory.name.trim(),
          color: editCategory.color,
        });
        setEditingId(null);
        setEditCategory({ name: '', color: '#667eea' });
        onCategoryChange();
      } catch (err) {
        alert('Failed to update category.');
      }
    }
  };

  const handleDelete = async (id) => {
    if (categories.length <= 1) {
      alert('You cannot delete the last category. You must have at least one category to organize your todos.');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this category? Todos in this category will have their category removed.')) {
      try {
        await deleteCategory(id);
        onCategoryChange();
      } catch (err) {
        const errorMessage = err.response?.data?.detail || 'Failed to delete category. You cannot delete the last category.';
        alert(errorMessage);
      }
    }
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setEditCategory({ name: category.name, color: category.color });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditCategory({ name: '', color: '#667eea' });
  };

  return (
    <div className="category-manager">
      <div className="category-header">
        <h2>Manage Categories</h2>
        {categories.length > 0 && (
          <button 
            className="btn-add-category"
            onClick={() => setIsAdding(!isAdding)}
          >
            {isAdding ? 'Cancel' : '+ Add Category'}
          </button>
        )}
      </div>
      
      {categories.length === 0 && (
        <div className="no-categories-notice">
          <p>📋 <strong>Create your first category to get started!</strong></p>
          <p>Categories help you organize your todos. Once you create a category, you can start adding todos to it.</p>
        </div>
      )}

      {isAdding && (
        <div className="category-form">
          <input
            type="text"
            placeholder="Category name"
            value={newCategory.name}
            onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
            className="category-input"
          />
          <input
            type="color"
            value={newCategory.color}
            onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
            className="color-input"
            title="Choose color"
          />
          <button className="btn-save" onClick={handleAdd}>
            Save
          </button>
        </div>
      )}

      <div className="categories-list">
        {categories.map(category => (
          <div key={category.id} className="category-item">
            {editingId === category.id ? (
              <div className="category-edit-form">
                <input
                  type="text"
                  value={editCategory.name}
                  onChange={(e) => setEditCategory({ ...editCategory, name: e.target.value })}
                  className="category-input"
                />
                <input
                  type="color"
                  value={editCategory.color}
                  onChange={(e) => setEditCategory({ ...editCategory, color: e.target.value })}
                  className="color-input"
                />
                <button className="btn-save-small" onClick={() => handleEdit(category.id)}>
                  Save
                </button>
                <button className="btn-cancel-small" onClick={cancelEdit}>
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <div className="category-info">
                  <span 
                    className="category-color-dot"
                    style={{ backgroundColor: category.color }}
                  ></span>
                  <span className="category-name">{category.name}</span>
                </div>
                <div className="category-actions">
                  <button 
                    className="btn-edit-category"
                    onClick={() => startEdit(category)}
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button 
                    className="btn-delete-category"
                    onClick={() => handleDelete(category.id)}
                    disabled={categories.length <= 1}
                    title={categories.length <= 1 ? "Cannot delete the last category" : "Delete"}
                  >
                    🗑️
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CategoryManager;
