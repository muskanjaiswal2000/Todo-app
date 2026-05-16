import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './App.css';

function App() {
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState('');
  const [newCategory, setNewCategory] = useState('Personal');
  const [newDueDate, setNewDueDate] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [theme, setTheme] = useState('light');
  const [sortBy, setSortBy] = useState('created'); // created, dueDate, priority
  const [draggedItem, setDraggedItem] = useState(null);
  const todoListRef = useRef(null);
  const newTodoRef = useRef(null);

  // Fetch todos from backend
  const fetchTodos = async () => {
    try {
      const response = await fetch('http://localhost:8080/api/todos');
      const data = await response.json();
      setTodos(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching todos:', error);
      setLoading(false);
    }
  };

  // Add new todo
  const addTodo = async () => {
    if (newTodo.trim() === '') return;

    try {
      const response = await fetch('http://localhost:8080/api/todos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: newTodo,
          description: '',
          category: newCategory,
          dueDate: newDueDate || null,
          completed: false
        })
      });

      if (response.ok) {
        const newTodoItem = await response.json();
        setTodos(prev => [newTodoItem, ...prev]);
        setNewTodo('');
        setNewDueDate('');

        // GSAP animation for new todo
        gsap.fromTo(`.todo-item-${newTodoItem.id}`, 
          { 
            opacity: 0, 
            y: -30, 
            scale: 0.8 
          },
          { 
            opacity: 1, 
            y: 0, 
            scale: 1, 
            duration: 0.5, 
            ease: "back.out(1.7)" 
          }
        );
      }
    } catch (error) {
      console.error('Error adding todo:', error);
    }
  };

  // Toggle todo completion
  const toggleTodo = async (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    try {
      const response = await fetch(`http://localhost:8080/api/todos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...todo,
          completed: !todo.completed
        })
      });

      if (response.ok) {
        setTodos(prev => prev.map(t => 
          t.id === id ? { ...t, completed: !t.completed } : t
        ));

        // GSAP animation for toggle
        const todoElement = `.todo-item-${id}`;
        gsap.to(todoElement, {
          scale: 1.05,
          duration: 0.1,
          yoyo: true,
          repeat: 1,
          ease: "power2.inOut"
        });
      }
    } catch (error) {
      console.error('Error toggling todo:', error);
    }
  };

  // Delete todo
  const deleteTodo = async (id) => {
    try {
      const response = await fetch(`http://localhost:8080/api/todos/${id}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        // GSAP animation for delete
        gsap.to(`.todo-item-${id}`, {
          x: 300,
          opacity: 0,
          duration: 0.3,
          ease: "power2.in",
          onComplete: () => {
            setTodos(prev => prev.filter(t => t.id !== id));
          }
        });
      }
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  };

  // Start editing todo
  const startEdit = (id, title) => {
    setEditingId(id);
    setEditText(title);
  };

  // Save edited todo
  const saveEdit = async (id) => {
    if (editText.trim() === '') return;

    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    try {
      const response = await fetch(`http://localhost:8080/api/todos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...todo,
          title: editText.trim()
        })
      });

      if (response.ok) {
        setTodos(prev => prev.map(t => 
          t.id === id ? { ...t, title: editText.trim() } : t
        ));
        setEditingId(null);
        setEditText('');

        // Animation for save
        gsap.to(`.todo-item-${id}`, {
          scale: 1.05,
          duration: 0.2,
          yoyo: true,
          repeat: 1,
          ease: "power2.inOut"
        });
      }
    } catch (error) {
      console.error('Error editing todo:', error);
    }
  };

  // Cancel editing
  const cancelEdit = () => {
    setEditingId(null);
    setEditText('');
  };

  // Filter and search todos
  const filteredTodos = todos.filter(todo => {
    const matchesCategory = filterCategory === 'All' || todo.category === filterCategory;
    const matchesSearch = todo.title.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'dueDate':
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      case 'priority':
        const getDaysUntilDue = (todo) => {
          if (!todo.dueDate) return Infinity;
          const due = new Date(todo.dueDate);
          const today = new Date();
          return (due - today) / (1000 * 60 * 60 * 24);
        };
        return getDaysUntilDue(a) - getDaysUntilDue(b);
      default:
        return new Date(b.createdAt) - new Date(a.createdAt);
    }
  });

  // Get unique categories
  const categories = ['All', ...new Set(todos.map(todo => todo.category || 'Personal'))];

  // Check if todo is overdue
  const isOverdue = (dueDate) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  // Get days until due
  const getDaysUntilDue = (dueDate) => {
    if (!dueDate) return null;
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Export todos to JSON
  const exportTodos = () => {
    const dataStr = JSON.stringify(todos, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'todos.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  // Toggle theme
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Drag and drop handlers
  const handleDragStart = (e, todo) => {
    setDraggedItem(todo);
    e.dataTransfer.effectAllowed = 'move';
    gsap.to(`.todo-item-${todo.id}`, { opacity: 0.5, duration: 0.2 });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e, targetTodo) => {
    e.preventDefault();
    if (draggedItem && draggedItem.id !== targetTodo.id) {
      gsap.to(`.todo-item-${targetTodo.id}`, { 
        scale: 1.05, 
        duration: 0.2,
        backgroundColor: 'rgba(102, 126, 234, 0.1)'
      });
    }
  };

  const handleDragLeave = (e, targetTodo) => {
    gsap.to(`.todo-item-${targetTodo.id}`, { 
      scale: 1, 
      duration: 0.2,
      backgroundColor: 'rgba(255, 255, 255, 0.9)'
    });
  };

  const handleDrop = (e, targetTodo) => {
    e.preventDefault();
    
    if (!draggedItem || draggedItem.id === targetTodo.id) return;

    const draggedIndex = filteredTodos.findIndex(t => t.id === draggedItem.id);
    const targetIndex = filteredTodos.findIndex(t => t.id === targetTodo.id);
    
    const newTodos = [...filteredTodos];
    const [draggedTodo] = newTodos.splice(draggedIndex, 1);
    newTodos.splice(targetIndex, 0, draggedTodo);
    
    setTodos(newTodos);
    
    // Reset all animations
    gsap.to('.todo-item', { 
      opacity: 1, 
      scale: 1, 
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      duration: 0.3 
    });
    
    setDraggedItem(null);
  };

  const handleDragEnd = (e, todo) => {
    gsap.to(`.todo-item-${todo.id}`, { opacity: 1, duration: 0.2 });
    setDraggedItem(null);
  };

  // Load todos on component mount
  useEffect(() => {
    fetchTodos();
  }, []);

  // Animate todo list on load
  useEffect(() => {
    if (!loading && todos.length > 0) {
      gsap.fromTo('.todo-item', 
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }
      );
    }
  }, [loading, todos]);

  // Handle Enter key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      addTodo();
    }
  };

  if (loading) {
    return (
      <div className="App">
        <div className="loading">
          <h2>Loading todos...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className={`App ${theme}`}>
      <header className="app-header">
        <h1>📓 To-do List</h1>
        <div className="header-controls">
          <button onClick={toggleTheme} className="theme-toggle">
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <button onClick={exportTodos} className="export-button">
            📥 Export
          </button>
        </div>
      </header>

      <main className="main-content">
        {/* Search and Filter Section */}
        <div className="controls-section">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="🔍 Search todos..."
            className="search-input"
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="category-filter"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="created">Sort by Created</option>
            <option value="dueDate">Sort by Due Date</option>
            <option value="priority">Sort by Priority</option>
          </select>
        </div>

        {/* Add Todo Section */}
        <div className="add-todo-section">
          <input
            ref={newTodoRef}
            type="text"
            value={newTodo}
            onChange={(e) => setNewTodo(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="What needs to be done?"
            className="todo-input"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="category-select"
          >
            <option value="Personal">Personal</option>
            <option value="Work">Work</option>
            <option value="Shopping">Shopping</option>
            <option value="Health">Health</option>
            <option value="Learning">Learning</option>
          </select>
          <input
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            className="date-input"
            min={new Date().toISOString().split('T')[0]}
          />
          <button onClick={addTodo} className="add-button">
            Add Todo
          </button>
        </div>

        {/* Todo Statistics */}
        <div className="todo-stats">
          <span>Total: {filteredTodos.length}</span>
          <span>Completed: {filteredTodos.filter(t => t.completed).length}</span>
          <span>Pending: {filteredTodos.filter(t => !t.completed).length}</span>
        </div>

        {/* Todo List */}
        <div ref={todoListRef} className="todo-list">
          {filteredTodos.length === 0 ? (
            <div className="empty-state">
              <p>🎉 {searchTerm || filterCategory !== 'All' ? 'No todos match your filter!' : 'No todos yet! Add one above to get started.'}</p>
            </div>
          ) : (
            filteredTodos.map(todo => (
              <div
                key={todo.id}
                className={`todo-item todo-item-${todo.id} ${todo.completed ? 'completed' : ''} ${isOverdue(todo.dueDate) && !todo.completed ? 'overdue' : ''}`}
              >
                <div className="todo-content">
                  <input
                    type="checkbox"
                    checked={todo.completed}
                    onChange={() => toggleTodo(todo.id)}
                    className="todo-checkbox"
                  />
                  <span className={`category-tag category-${(todo.category || 'Personal').toLowerCase()}`}>
                    {todo.category || 'Personal'}
                  </span>
                  {editingId === todo.id ? (
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') saveEdit(todo.id);
                        if (e.key === 'Escape') cancelEdit();
                      }}
                      onBlur={() => saveEdit(todo.id)}
                      className="edit-input"
                      autoFocus
                    />
                  ) : (
                    <div className="todo-text-content">
                      <span 
                        className="todo-title"
                        onDoubleClick={() => startEdit(todo.id, todo.title)}
                        title="Double-click to edit"
                      >
                        {todo.title}
                      </span>
                      {todo.dueDate && (
                        <div className="due-date-info">
                          <span className={`due-date ${isOverdue(todo.dueDate) && !todo.completed ? 'overdue' : ''}`}>
                            Due: {new Date(todo.dueDate).toLocaleDateString()}
                          </span>
                          {!todo.completed && (
                            <span className={`days-left ${getDaysUntilDue(todo.dueDate) <= 1 ? 'urgent' : getDaysUntilDue(todo.dueDate) <= 3 ? 'soon' : ''}`}>
                              {getDaysUntilDue(todo.dueDate) < 0 
                                ? `${Math.abs(getDaysUntilDue(todo.dueDate))} days overdue`
                                : getDaysUntilDue(todo.dueDate) === 0
                                ? 'Due today'
                                : `${getDaysUntilDue(todo.dueDate)} days left`
                              }
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="todo-actions">
                  {editingId === todo.id ? (
                    <>
                      <button
                        onClick={() => saveEdit(todo.id)}
                        className="save-button"
                        title="Save"
                      >
                        ✓
                      </button>
                      <button
                        onClick={cancelEdit}
                        className="cancel-button"
                        title="Cancel"
                      >
                        ✕
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => startEdit(todo.id, todo.title)}
                        className="edit-button"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => deleteTodo(todo.id)}
                        className="delete-button"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
}

export default App;