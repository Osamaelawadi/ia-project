# TaskFlow - Premium Project Management System

TaskFlow is a state-of-the-art project management application built with a focus on aesthetics, real-time collaboration, and robust architecture.

## ✨ Features
- **Role-Based Dashboards**: Tailored interfaces for Admin, Project Managers, and Team Members.
- **Admin Control**: Approval workflow for new Project Manager registrations.
- **Project & Task Management**: Kanban-style task tracking with priorities and due dates.
- **Real-Time Notifications**: Instant updates via Socket.io when tasks are assigned or updated.
- **Collaboration**: Commenting system and file attachment simulation.
- **Modern UI**: High-end Glassmorphism design with smooth animations.

## 🛠 Tech Stack
- **Frontend**: Vanilla HTML5, CSS3 (Premium Design), Javascript (ES6+).
- **Backend**: Node.js, Express, Socket.io.
- **Database**: SQLite (Relational, ACID compliant).

## 🚀 Getting Started (Using Docker)

The easiest way to run TaskFlow is using **Docker**, as it handles all dependencies (Node, NPM, SQLite, etc.) for you automatically.

### 1. Start the Application
Open your terminal in the project directory and run:
```bash
docker-compose up --build
```

### 2. Access the App
- **Frontend**: [http://localhost:8080](http://localhost:8080)
- **Backend API**: [http://localhost:5000](http://localhost:5000)

## 👤 Test Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@taskflow.com` | `admin123` |
| **Manager** | `pm@taskflow.com` | `any` |
| **Member** | `member@taskflow.com` | `any` |

*Note: The frontend includes a fallback to mock data if the backend server is not running, allowing you to explore the UI immediately.*

## 📊 Database Schema
The database schema is automatically initialized in `backend/database.js` using SQLite. It includes tables for `users`, `projects`, `tasks`, `comments`, and `notifications`.
