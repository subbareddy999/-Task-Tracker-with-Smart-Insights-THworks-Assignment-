const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();
const port = process.env.PORT || 4000;

// === Middleware ===
app.use(cors());
app.use(express.json());

// === Database Setup ===
const DB_SOURCE = 'tasks.db';

const db = new sqlite3.Database(DB_SOURCE, (err) => {
  if (err) {
    console.error(err.message);
    throw err;
  } else {
    console.log('Connected to the SQLite database.');
    // Create the tasks table if it doesn't exist
    db.run(
      `CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High')) DEFAULT 'Medium',
        status TEXT NOT NULL CHECK(status IN ('To Do', 'In Progress', 'Done')) DEFAULT 'To Do',
        dueDate TEXT NOT NULL,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
      (err) => {
        if (err) {
          console.error('Error creating table:', err.message);
        } else {
          // Create an index for faster filtering
          db.run(
            'CREATE INDEX IF NOT EXISTS idx_status_priority ON tasks (status, priority)',
          );
        }
      },
    );
  }
});

// === Helper Function for AI-like Insight ===
function generateInsightString(stats) {
  const {
    total,
    dueSoon,
    highPriority,
    byStatus,
    byPriority,
  } = stats;

  if (total === 0) {
    return 'Your task list is empty. Time to add new goals!';
  }

  const openTasks = byStatus['To Do'] + byStatus['In Progress'];
  let insight = `You have ${openTasks} open task(s) out of ${total} total. `;

  if (dueSoon > 0) {
    insight += `🚨 **${dueSoon} task(s) are due in the next 3 days!** `;
  }

  if (highPriority > 0 && highPriority / openTasks > 0.5) {
    insight += `Most of your open tasks are **High priority**. Focus on those first.`;
  } else if (byPriority['Low'] > byPriority['Medium'] + byPriority['High']) {
    insight += 'Your focus seems to be on Low priority tasks.';
  } else {
    insight += 'You have a balanced mix of task priorities.';
  }

  return insight;
}

// === API Endpoints ===

// [POST] /tasks - Add a new task
app.post('/tasks', (req, res) => {
  const { title, description, priority, dueDate } = req.body;

  // Basic validation
  if (!title || !dueDate) {
    return res
      .status(400)
      .json({ error: 'Title and due date are required.' });
  }

  const sql = `INSERT INTO tasks (title, description, priority, dueDate, status) VALUES (?, ?, ?, ?, 'To Do')`;
  const params = [
    title,
    description || null,
    priority || 'Medium',
    dueDate,
  ];

  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({
      id: this.lastID,
      ...req.body,
      status: 'To Do',
    });
  });
});

// [GET] /tasks - List all tasks (with filtering)
app.get('/tasks', (req, res) => {
  const { status, priority } = req.query;
  let sql = 'SELECT * FROM tasks';
  const whereClauses = [];
  const params = [];

  if (status) {
    whereClauses.push('status = ?');
    params.push(status);
  }
  if (priority) {
    whereClauses.push('priority = ?');
    params.push(priority);
  }

  if (whereClauses.length > 0) {
    sql += ' WHERE ' + whereClauses.join(' AND ');
  }

  sql += ' ORDER BY dueDate ASC';

  db.all(sql, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// [PATCH] /tasks/:id - Update task status or priority
app.patch('/tasks/:id', (req, res) => {
  const { status, priority } = req.body;
  const id = req.params.id;

  if (!status && !priority) {
    return res
      .status(400)
      .json({ error: 'At least one field (status or priority) is required.' });
  }

  // Build the query dynamically
  const fields = [];
  const params = [];

  if (status) {
    fields.push('status = ?');
    params.push(status);
  }
  if (priority) {
    fields.push('priority = ?');
    params.push(priority);
  }
  params.push(id);

  const sql = `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`;

  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Task not found.' });
    }
    res.json({ message: 'Task updated successfully.' });
  });
});

// [GET] /insights - Get computed summary
app.get('/insights', async (req, res) => {
  try {
    const stats = {
      total: 0,
      dueSoon: 0,
      highPriority: 0,
      byStatus: { 'To Do': 0, 'In Progress': 0, 'Done': 0 },
      byPriority: { Low: 0, Medium: 0, High: 0 },
    };

    // Use Promise wrapper for cleaner async/await
    const dbGet = (query, params = []) =>
      new Promise((resolve, reject) => {
        db.get(query, params, (err, row) => {
          if (err) reject(err);
          resolve(row);
        });
      });

    const dbAll = (query, params = []) =>
      new Promise((resolve, reject) => {
        db.all(query, params, (err, rows) => {
          if (err) reject(err);
          resolve(rows);
        });
      });

    // 1. Total tasks
    const totalRow = await dbGet('SELECT COUNT(*) as count FROM tasks');
    stats.total = totalRow.count;

    // 2. Due soon (in next 3 days, not done)
    const dueSoonRow = await dbGet(
      "SELECT COUNT(*) as count FROM tasks WHERE dueDate BETWEEN date('now') AND date('now', '+3 days') AND status != 'Done'",
    );
    stats.dueSoon = dueSoonRow.count;

    // 3. High priority (not done)
    const highPrioRow = await dbGet(
      "SELECT COUNT(*) as count FROM tasks WHERE priority = 'High' AND status != 'Done'",
    );
    stats.highPriority = highPrioRow.count;

    // 4. Counts by status
    const statusRows = await dbAll(
      'SELECT status, COUNT(*) as count FROM tasks GROUP BY status',
    );
    statusRows.forEach((row) => {
      if (stats.byStatus.hasOwnProperty(row.status)) {
        stats.byStatus[row.status] = row.count;
      }
    });

    // 5. Counts by priority
    const priorityRows = await dbAll(
      'SELECT priority, COUNT(*) as count FROM tasks GROUP BY priority',
    );
    priorityRows.forEach((row) => {
      if (stats.byPriority.hasOwnProperty(row.priority)) {
        stats.byPriority[row.priority] = row.count;
      }
    });

    // Generate the "AI" string
    const smartString = generateInsightString(stats);

    res.json({
      stats,
      smartString,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// === Start Server ===
app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
