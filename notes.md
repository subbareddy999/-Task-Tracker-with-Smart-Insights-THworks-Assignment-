# Project Design Notes

## 1. Technology Stack

- **Backend:** Node.js, Express, `sqlite3`
- **Frontend:** React (with Vite), `axios`
- **Database:** SQLite

## 2. Backend & API Design

- **Framework:** Express was chosen for its simplicity and robustness as a Node.js framework.
- **Database:** SQLite was selected because it's serverless, file-based, and requires zero configuration, making it perfect for a "mini-project" that's easy to run. The `sqlite3` npm package is used directly.

- **API Endpoints:**
  - `POST /tasks`: Creates a new task. Includes basic validation to ensure `title` and `dueDate` are present.

  - `GET /tasks`: Retrieves all tasks. It supports filtering by `status` and `priority` using URL query parameters (e.g., `/tasks?status=To%20Do`).

  - `PATCH /tasks/:id`: Updates a task's `status` or `priority`. Using `PATCH` is semantically correct as we are only updating parts of the resource.

  - `GET /insights`: This is a computed endpoint. It runs multiple SQL queries to gather statistics and then uses a simple rule-based function (`generateInsightString`) to create the "AI-like" summary. This logic is kept on the backend to encapsulate business logic and keep the frontend "dumb."

## 3. Database Schema

The database schema is defined and initialized in `backend/server.js`.

**Table: `tasks`**

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `INTEGER` | `PRIMARY KEY AUTOINCREMENT` | Unique identifier for the task. |
| `title` | `TEXT` | `NOT NULL` | The main title of the task. |
| `description` | `TEXT` | | An optional longer description. |
| `priority` | `TEXT` | `NOT NULL DEFAULT 'Medium'` | Priority level ('Low', 'Medium', 'High'). |
| `status` | `TEXT` | `NOT NULL DEFAULT 'To Do'` | Current status ('To Do', 'In Progress', 'Done'). |
| `dueDate` | `TEXT` | `NOT NULL` | The due date, stored as an ISO 8601 string (e.g., 'YYYY-MM-DD'). |
| `createdAt` | `TEXT` | `DEFAULT CURRENT_TIMESTAMP` | Timestamp of task creation. |

**Indexing:**
An index (`idx_status_priority`) is created on the `status` and `priority` columns. This significantly speeds up queries for the `GET /tasks` endpoint when filtering.


## 4. Frontend Design

- **Framework:** React with Vite was chosen for its fast setup and modern development experience.

- **State Management:** All application state is managed within the main `App.jsx` component using React's `useState` and `useEffect` hooks. This is sufficient for a small application.

- **API Communication:** `axios` is used to make requests to the backend API. All API logic is centralized in `App.jsx` in `fetchData`, `handleAddTask`, and `handleUpdateTask` functions.

- **Components:** The UI is broken into logical components (`TaskForm`, `TaskList`, `Filters`, `Insights`), but they are all kept within `App.jsx` to simplify the file structure for this deliverable. In a larger project, these would be in separate files.

- **UX:** The filters (status, priority) and sorting (due date) are applied client-side after fetching all tasks. For a larger-scale app (the "Bonus Challenge"), this filtering and sorting should be moved to the backend API and database for performance.

## 5. Future Improvements (Bonus Challenge Path)

- **Authentication:** Implement JWT (JSON Web Tokens). A `users` table would be added. All `/tasks` endpoints would be protected, and tasks would be linked to a `userId`.

- **Pagination:** The `GET /tasks` endpoint would be updated to accept `page` and `limit` query parameters to avoid sending thousands of tasks to the client at once.

- **Backend Filtering:** Move the sorting and filtering logic from the React client to the `GET /tasks` SQL query. This is more efficient.

- **Charting:** The `GET /insights` data could be used to power a simple bar chart (using `Chart.js` or `Recharts`) showing tasks by priority or status.
