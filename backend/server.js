const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { initDB } = require('./database');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

let db;

// Socket.io logic
io.on('connection', (socket) => {
    console.log('A user connected:', socket.id);

    socket.on('join_user_room', (userId) => {
        socket.join(userId);
        console.log(`User ${userId} joined their notification room`);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });
});

// Middleware to notify users
const sendNotification = async (userId, message) => {
    const id = uuidv4();
    await db.run('INSERT INTO notifications (id, user_id, message) VALUES (?, ?, ?)', [id, userId, message]);
    io.to(userId).emit('new_notification', { id, message, created_at: new Date() });
};

// API Routes
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password, role } = req.body;
    const id = uuidv4();
    try {
        const status = role === 'manager' ? 'pending' : 'active';
        await db.run(
            'INSERT INTO users (id, username, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
            [id, username, email, password, role, status]
        );
        res.status(201).json({ id, username, role, status });
    } catch (error) {
        res.status(400).json({ error: 'User already exists or invalid data' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
    if (user) {
        if (user.status === 'pending') return res.status(403).json({ error: 'Account pending approval' });
        res.json(user);
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

// Admin Routes
app.get('/api/admin/pending-managers', async (req, res) => {
    const managers = await db.all('SELECT * FROM users WHERE role = "manager" AND status = "pending"');
    res.json(managers);
});

app.post('/api/admin/approve-manager', async (req, res) => {
    const { userId, action } = req.body; // action: 'active' or 'rejected'
    await db.run('UPDATE users SET status = ? WHERE id = ?', [action, userId]);
    res.json({ success: true });
});

// Manager Routes
app.post('/api/projects', async (req, res) => {
    const { name, description, manager_id } = req.body;
    const id = uuidv4();
    await db.run('INSERT INTO projects (id, name, description, manager_id) VALUES (?, ?, ?, ?)', [id, name, description, manager_id]);
    res.status(201).json({ id, name });
});

app.get('/api/projects/:userId', async (req, res) => {
    // Return all projects so everyone can see the global progress
    const projects = await db.all('SELECT * FROM projects');
    res.json(projects);
});

app.post('/api/tasks', async (req, res) => {
    const { project_id, title, description, assigned_to, priority, due_date } = req.body;
    const id = uuidv4();
    await db.run(
        'INSERT INTO tasks (id, project_id, title, description, assigned_to, priority, due_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, project_id, title, description, assigned_to, priority, due_date]
    );
    
    if (assigned_to) {
        await sendNotification(assigned_to, `You have been assigned a new task: ${title}`);
    }
    
    res.status(201).json({ id, title });
});

// Team Member Routes
app.get('/api/tasks/:userId', async (req, res) => {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.params.userId]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    let tasks;
    if (user.role === 'admin') {
        tasks = await db.all(`
            SELECT tasks.*, projects.name as project_name 
            FROM tasks 
            JOIN projects ON tasks.project_id = projects.id`);
    } else if (user.role === 'manager') {
        tasks = await db.all(`
            SELECT tasks.*, projects.name as project_name 
            FROM tasks 
            JOIN projects ON tasks.project_id = projects.id 
            WHERE projects.manager_id = ?`, 
        [req.params.userId]);
    } else {
        tasks = await db.all(`
            SELECT tasks.*, projects.name as project_name 
            FROM tasks 
            JOIN projects ON tasks.project_id = projects.id 
            WHERE assigned_to = ? OR assigned_to = ?`, 
        [req.params.userId, user.email]); // Check by ID or Email for flexibility
    }
    res.json(tasks);
});

app.get('/api/users', async (req, res) => {
    const users = await db.all('SELECT id, username, email, role FROM users WHERE status = "active"');
    res.json(users);
});

app.patch('/api/tasks/:id', async (req, res) => {
    const { status } = req.body;
    await db.run('UPDATE tasks SET status = ? WHERE id = ?', [status, req.params.id]);
    
    // Notify manager (simplified: notify all for demo)
    const task = await db.get('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    const project = await db.get('SELECT * FROM projects WHERE id = ?', [task.project_id]);
    await sendNotification(project.manager_id, `Task "${task.title}" updated to ${status}`);
    
    res.json({ success: true });
});

const PORT = 5000;
initDB().then(database => {
    db = database;
    server.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
