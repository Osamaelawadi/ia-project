const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

async function initDB() {
    const db = await open({
        filename: path.join(__dirname, 'taskflow.db'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            username TEXT UNIQUE,
            email TEXT UNIQUE,
            password TEXT,
            role TEXT CHECK(role IN ('admin', 'manager', 'member')),
            status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'rejected')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS projects (
            id TEXT PRIMARY KEY,
            name TEXT,
            description TEXT,
            manager_id TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (manager_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id TEXT PRIMARY KEY,
            project_id TEXT,
            title TEXT,
            description TEXT,
            assigned_to TEXT,
            priority TEXT CHECK(priority IN ('low', 'medium', 'high')),
            due_date TEXT,
            status TEXT DEFAULT 'todo' CHECK(status IN ('todo', 'in-progress', 'done')),
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (project_id) REFERENCES projects(id),
            FOREIGN KEY (assigned_to) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS comments (
            id TEXT PRIMARY KEY,
            task_id TEXT,
            user_id TEXT,
            content TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (task_id) REFERENCES tasks(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS notifications (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            message TEXT,
            is_read INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );
    `);

    // Create default admins
    await db.run(`
        INSERT OR IGNORE INTO users (id, username, email, password, role, status)
        VALUES ('admin-1', 'admin', 'admin@taskflow.com', 'admin123', 'admin', 'active')
    `);
    await db.run(`
        INSERT OR IGNORE INTO users (id, username, email, password, role, status)
        VALUES ('admin-osama', 'Osama Admin', 'osama@admin.com', '123456', 'admin', 'active')
    `);

    return db;
}

module.exports = { initDB };
