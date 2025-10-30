import axios from 'axios';
import React, { useEffect, useMemo, useState } from 'react';


const api = axios.create({
  baseURL: 'http://localhost:4000',
});

function App() {
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filters, setFilters] = useState({
    status: 'All',
    priority: 'All',
  });
  const [sortBy, setSortBy] = useState('dueDate');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, insightsRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/insights'),
      ]);
      setTasks(tasksRes.data);
      setInsights(insightsRes.data);
    } catch (err) {
      setError('Failed to fetch data. Ensure the backend server is running.');
      console.error(err);
    }
    setLoading(false);
  };

  const handleAddTask = async (taskData) => {
    try {
      await api.post('/tasks', taskData);
      fetchData(); // Refresh all data
    } catch (err) {
      setError('Failed to add task.');
      console.error(err);
    }
  };

  const handleUpdateTask = async (id, updateData) => {
    try {
      await api.patch(`/tasks/${id}`, updateData);
      fetchData(); // Refresh all data
    } catch (err) {
      setError('Failed to update task.');
      console.error(err);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const filteredAndSortedTasks = useMemo(() => {
    let result = [...tasks];

    result = result.filter((task) => {
      const statusMatch =
        filters.status === 'All' || task.status === filters.status;
      const priorityMatch =
        filters.priority === 'All' || task.priority === filters.priority;
      return statusMatch && priorityMatch;
    });

    result.sort((a, b) => {
      if (sortBy === 'dueDate') {
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      if (sortBy === 'priority') {
        const pMap = { Low: 3, Medium: 2, High: 1 };
        return pMap[a.priority] - pMap[b.priority];
      }
      return 0;
    });

    return result;
  }, [tasks, filters, sortBy]);

  return (
    <div className="container">
      <header>
        <h1>🧠 Smart Task Tracker</h1>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <main>
        <div className="layout">
          {/* Left Panel: Form and Insights */}
          <div className="panel-left">
            <TaskForm onSubmit={handleAddTask} />
            <InsightsPanel insights={insights} loading={loading} />
          </div>

          {/* Right Panel: Filters and Task List */}
          <div className="panel-right">
            <Filters
              filters={filters}
              sortBy={sortBy}
              onFilterChange={handleFilterChange}
              onSortChange={setSortBy}
            />
            <TaskList
              tasks={filteredAndSortedTasks}
              loading={loading}
              onUpdateTask={handleUpdateTask}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

function TaskForm({ onSubmit }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [dueDate, setDueDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !dueDate) {
      alert('Please provide a title and due date.');
      return;
    }
    onSubmit({ title, description, priority, dueDate });
    setTitle('');
    setDescription('');
    setPriority('Medium');
    setDueDate('');
  };

  return (
    <div className="card">
      <h3>Add New Task</h3>
      <form className="task-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          ></textarea>
        </div>
        <div className="form-group-row">
          <div className="form-group">
            <label>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div className="form-group">
            <label>Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />
          </div>
        </div>
        <button type="submit" className="btn-submit">
          Add Task
        </button>
      </form>
    </div>
  );
}

function InsightsPanel({ insights, loading }) {
  if (loading) return <div className="card"><h3>Loading Insights...</h3></div>;
  if (!insights) return null;

  const { stats, smartString } = insights;

  return (
    <div className="card insights-card">
      <h3>Smart Insights</h3>
      <p className="smart-string">{smartString}</p>
      <div className="stats-grid">
        <div>
          <strong>Total Tasks</strong>
          <span>{stats.total}</span>
        </div>
        <div>
          <strong>Due Soon (3d)</strong>
          <span>{stats.dueSoon}</span>
        </div>
        <div>
          <strong>High Priority</strong>
          <span>{stats.highPriority} (Open)</span>
        </div>
        <div>
          <strong>'To Do'</strong>
          <span>{stats.byStatus['To Do']}</span>
        </div>
        <div>
          <strong>'In Progress'</strong>
          <span>{stats.byStatus['In Progress']}</span>
        </div>
        <div>
          <strong>'Done'</strong>
          <span>{stats.byStatus['Done']}</span>
        </div>
      </div>
    </div>
  );
}

function Filters({ filters, sortBy, onFilterChange, onSortChange }) {
  return (
    <div className="card filters">
      <div className="form-group">
        <label>Filter by Status</label>
        <select name="status" value={filters.status} onChange={onFilterChange}>
          <option value="All">All</option>
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Done">Done</option>
        </select>
      </div>
      <div className="form-group">
        <label>Filter by Priority</label>
        <select
          name="priority"
          value={filters.priority}
          onChange={onFilterChange}
        >
          <option value="All">All</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
      </div>
      <div className="form-group">
        <label>Sort by</label>
        <select value={sortBy} onChange={(e) => onSortChange(e.target.value)}>
          <option value="dueDate">Due Date</option>
          <option value="priority">Priority</option>
        </select>
      </div>
    </div>
  );
}

function TaskList({ tasks, loading, onUpdateTask }) {
  if (loading) return <div className="card"><h3>Loading tasks...</h3></div>;
  if (tasks.length === 0) {
    return (
      <div className="card task-list">
        <h3>Tasks</h3>
        <p>No tasks found matching your filters.</p>
      </div>
    );
  }

  return (
    <div className="card task-list">
      <h3>Your Tasks ({tasks.length})</h3>
      {tasks.map((task) => (
        <TaskItem key={task.id} task={task} onUpdate={onUpdateTask} />
      ))}
    </div>
  );
}

function TaskItem({ task, onUpdate }) {
  const handleStatusChange = (e) => {
    onUpdate(task.id, { status: e.target.value });
  };

  const handlePriorityChange = (e) => {
    onUpdate(task.id, { priority: e.target.value });
  };

  const isOverdue = new Date(task.dueDate) < new Date() && task.status !== 'Done';

  return (
    <div className={`task-item ${task.status.replace(' ', '-')}`}>
      <div className="task-item-header">
        <h4 className={isOverdue ? 'overdue' : ''}>{task.title}</h4>
        <span className={`priority-tag ${task.priority}`}>{task.priority}</span>
      </div>
      <p className="task-description">{task.description}</p>
      <div className="task-item-footer">
        <div className="form-group">
          <label>Status</label>
          <select value={task.status} onChange={handleStatusChange}>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Done">Done</option>
          </select>
        </div>
        <div className="form-group">
          <label>Priority</label>
          <select value={task.priority} onChange={handlePriorityChange}>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>
        <div className="due-date">
          <strong>Due:</strong> {new Date(task.dueDate).toLocaleDateString()}
          {isOverdue && <span className="overdue-text"> (Overdue)</span>}
        </div>
      </div>
    </div>
  );
}

export default App;
