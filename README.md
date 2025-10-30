# Task Tracker with Smart Insights

This is a full-stack mini-project demonstrating a Task Tracker application using a Node.js/Express/SQLite backend and a React/Vite frontend.

## Project Structure

-   `/backend`: Contains the Node.js API server.
-   `/frontend`: Contains the React (Vite) client application.
-   `README.md`: This file.
-   `notes.md`: Project design decisions and notes.

## 🚀 How to Run

You will need two terminal windows to run this project.

### 1. Backend Setup (Terminal 1)

1.  Navigate to the backend directory:
    ```sh
    cd backend
    ```

2.  Install the required dependencies:
    ```sh
    npm install
    ```

3.  Start the backend server:
    ```sh
    npm start
    ```

    The server will start (usually on `http://localhost:4000`) and automatically create and initialize the `tasks.db` SQLite database file.

### 2. Frontend Setup (Terminal 2)

1.  Navigate to the frontend directory:
    ```sh
    cd frontend
    ```

2.  Install the required dependencies:
    ```sh
    npm install
    ```

3.  Start the frontend development server:
    ```sh
    npm run dev
    ```

4.  Open your browser and navigate to the URL provided (usually `http://localhost:5173`).

The app is now running. You can add tasks, update their status, and see the "Smart Insights" panel update in real-time.
