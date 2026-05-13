// State Management
let currentUser = null;
let socket = null;
const API_URL = 'http://localhost:5000/api';

// DOM Elements & Initialization
document.addEventListener('DOMContentLoaded', () => {
    console.log('TaskFlow Core Logic Initialized');
    
    // Safety check for external libraries
    if (typeof lucide !== 'undefined') lucide.createIcons();

    // Select elements with safety checks
    const getEl = (id) => document.getElementById(id);
    
    const authView = getEl('auth-view');
    const dashboardView = getEl('dashboard-view');
    const viewTitle = getEl('view-title');
    const viewContent = getEl('view-content');
    const modalContainer = getEl('modal-container');
    const loginForm = getEl('login-form');
    const registerForm = getEl('register-form');
    const navLinks = document.querySelectorAll('nav a');

    if (!loginForm || !registerForm) {
        console.error('Core auth forms missing from DOM');
        return;
    }

    // --- Session Restoration ---
    const savedUser = localStorage.getItem('taskflow_user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        console.log('Restoring session for:', currentUser.username);
        loginSuccess();
    }

// --- Auth Logic ---
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        if (response.ok) {
            currentUser = await response.json();
            loginSuccess();
        } else {
            const err = await response.json();
            alert(err.error || 'Login failed');
            // Mock fallback...
            if (email === 'admin@taskflow.com' && password === 'admin123') {
                currentUser = { id: 'admin-1', username: 'Admin', role: 'admin', status: 'active' };
                loginSuccess();
            }
        }
    } catch (error) {
        console.warn('Backend unreachable, using mock login');
        if (email === 'admin@taskflow.com') {
            currentUser = { id: 'admin-1', username: 'Admin', role: 'admin' };
            loginSuccess();
        } else if (email.includes('pm')) {
            currentUser = { id: 'pm-1', username: 'Alex PM', role: 'manager' };
            loginSuccess();
        } else {
            currentUser = { id: 'member-1', username: 'Sarah Team', role: 'member' };
            loginSuccess();
        }
    }
});

registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password, role })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.status === 'pending') {
                alert('Registration successful! Please wait for Admin approval.');
                registerSection.classList.add('hidden');
                loginSection.classList.remove('hidden');
            } else {
                alert('Registration successful! You can now log in.');
                registerSection.classList.add('hidden');
                loginSection.classList.remove('hidden');
            }
        } else {
            const err = await response.json();
            alert(err.error || 'Registration failed');
        }
    } catch (error) {
        alert('Registration successful! (Demo Mode - Please wait for approval if PM)');
        registerSection.classList.add('hidden');
        loginSection.classList.remove('hidden');
    }
});

function loginSuccess() {
    // Save to session
    localStorage.setItem('taskflow_user', JSON.stringify(currentUser));

    const authView = document.getElementById('auth-view');
    const dashboardView = document.getElementById('dashboard-view');
    
    authView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    
    document.getElementById('user-name').textContent = currentUser.username;
    document.getElementById('user-role').textContent = currentUser.role.toUpperCase();
    document.getElementById('user-avatar').textContent = currentUser.username.substring(0,2).toUpperCase();

    // Adjust Nav based on role
    if (currentUser.role === 'admin') {
        document.getElementById('nav-admin').classList.remove('hidden');
        switchView('admin');
    } else if (currentUser.role === 'manager') {
        // Manager can see both projects and tasks
        switchView('projects');
    } else {
        switchView('tasks');
    }

    initSocket();
}

function initSocket() {
    try {
        socket = io('http://localhost:5000');
        socket.emit('join_user_room', currentUser.id);
        socket.on('new_notification', (notif) => {
            showNotification(notif.message);
        });
    } catch (e) {
        console.warn('Socket connection failed');
    }
}

// --- View Management ---
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const view = link.getAttribute('data-view');
        switchView(view);
        
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
    });
});

function switchView(view) {
    viewTitle.textContent = view.charAt(0).toUpperCase() + view.slice(1);
    viewContent.innerHTML = ''; // Clear content
    
    switch(view) {
        case 'overview': renderOverview(); break;
        case 'projects': renderProjects(); break;
        case 'tasks': renderTasks(); break;
        case 'admin': renderAdmin(); break;
    }
    lucide.createIcons();
}

// --- Renderers ---
function renderOverview() {
    viewContent.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card glass">
                <div class="stat-icon" style="background: rgba(99, 102, 241, 0.2); color: var(--primary);">
                    <i data-lucide="layers"></i>
                </div>
                <div class="stat-info">
                    <span class="label">Total Projects</span>
                    <span class="value">12</span>
                </div>
            </div>
            <div class="stat-card glass">
                <div class="stat-icon" style="background: rgba(16, 185, 129, 0.2); color: var(--success);">
                    <i data-lucide="check-circle"></i>
                </div>
                <div class="stat-info">
                    <span class="label">Completed Tasks</span>
                    <span class="value">48</span>
                </div>
            </div>
            <div class="stat-card glass">
                <div class="stat-icon" style="background: rgba(239, 68, 68, 0.2); color: var(--danger);">
                    <i data-lucide="clock"></i>
                </div>
                <div class="stat-info">
                    <span class="label">Pending Tasks</span>
                    <span class="value">15</span>
                </div>
            </div>
        </div>
        <div class="glass" style="padding: 2rem; border-radius: 20px;">
            <h3>Recent Activity</h3>
            <p style="margin-top: 1rem; color: var(--text-muted);">Real-time activity feed will appear here...</p>
        </div>
    `;
}

async function renderProjects() {
    let projects = [];
    try {
        const res = await fetch(`${API_URL}/projects/${currentUser.id}`);
        if (res.ok) projects = await res.json();
    } catch (e) {
        console.warn('Backend unreachable, using mock projects');
        projects = [
            { id: '1', name: 'Cloud Migration', description: 'Migrate core infra to AWS.', progress: 85 },
            { id: '2', name: 'Mobile App Redesign', description: 'Update UI for iOS/Android.', progress: 40 }
        ];
    }

    const canCreate = currentUser.role === 'admin' || currentUser.role === 'manager';

    viewContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
            <h3>Project Portfolio</h3>
            ${canCreate ? `
                <button class="btn-primary" style="width: auto; padding: 0.5rem 1.5rem;" id="create-project-btn">
                    <i data-lucide="plus"></i> New Project
                </button>
            ` : ''}
        </div>
        <div class="projects-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem;">
            ${projects.map(p => renderProjectCard(p.id, p.name, p.description, p.progress || 0)).join('')}
        </div>
    `;
    
    document.getElementById('create-project-btn')?.addEventListener('click', () => {
        showModal('Create New Project', `
            <div class="input-group">
                <label>Project Name</label>
                <input type="text" id="proj-name" placeholder="Enter name...">
            </div>
            <div class="input-group">
                <label>Description</label>
                <textarea id="proj-desc" style="width: 100%; height: 100px; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white; padding: 10px;"></textarea>
            </div>
            <button class="btn-primary" id="submit-project">Create Project</button>
        `);

        document.getElementById('submit-project').addEventListener('click', async () => {
            const name = document.getElementById('proj-name').value;
            const description = document.getElementById('proj-desc').value;
            try {
                const res = await fetch(`${API_URL}/projects`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, description, manager_id: currentUser.id })
                });
                if (res.ok) {
                    alert('Project Created Successfully!');
                    modalContainer.classList.add('hidden');
                    renderProjects();
                }
            } catch (e) {
                alert('Project Created (Local Demo)');
                modalContainer.classList.add('hidden');
            }
        });
    });
}

function renderProjectCard(id, name, desc, progress) {
    return `
        <div class="task-card glass">
            <h4>${name}</h4>
            <p>${desc}</p>
            <div style="height: 6px; background: rgba(255,255,255,0.1); border-radius: 10px; margin: 1rem 0;">
                <div style="width: ${progress}%; height: 100%; background: var(--primary); border-radius: 10px;"></div>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; margin-bottom: 1rem;">
                <span>Progress</span>
                <span>${progress}%</span>
            </div>
            <button class="btn-primary" style="background: var(--glass); font-size: 0.75rem; padding: 0.4rem;" onclick="showAddTaskModal('${id}')">
                <i data-lucide="plus-circle" style="width: 14px;"></i> Add Task
            </button>
        </div>
    `;
}

window.showAddTaskModal = async (projectId) => {
    let users = [];
    try {
        const res = await fetch(`${API_URL}/users`);
        if (res.ok) users = await res.json();
    } catch (e) {
        users = [{ id: 'm1', username: 'Sarah Member' }, { id: 'm2', username: 'John Doe' }];
    }

    const isAdminOrManager = currentUser.role === 'admin' || currentUser.role === 'manager';

    showModal('Assign New Task', `
        <div class="input-group">
            <label>Task Title</label>
            <input type="text" id="task-title" placeholder="Fix UI bug...">
        </div>
        <div class="input-group">
            <label>Description</label>
            <textarea id="task-desc" style="width: 100%; height: 80px; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white; padding: 10px;"></textarea>
        </div>
        ${isAdminOrManager ? `
            <div class="input-group">
                <label>Assign To (Team Member)</label>
                <select id="task-assignee" style="width: 100%; padding: 0.75rem; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white;">
                    <option value="">Select a member...</option>
                    ${users.map(u => `<option value="${u.id}">${u.username} (${u.role})</option>`).join('')}
                </select>
            </div>
            <div class="input-group">
                <label>Priority</label>
                <select id="task-priority" style="width: 100%; padding: 0.75rem; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white;">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                </select>
            </div>
        ` : ''}
        <div class="input-group">
            <label>Due Date</label>
            <input type="date" id="task-due">
        </div>
        <button class="btn-primary" id="submit-task-btn">Create & Assign Task</button>
    `);

    document.getElementById('submit-task-btn').addEventListener('click', async () => {
        const title = document.getElementById('task-title').value;
        const description = document.getElementById('task-desc').value;
        const assigned_to = isAdminOrManager ? document.getElementById('task-assignee').value : null;
        const priority = isAdminOrManager ? document.getElementById('task-priority').value : 'low';
        const due_date = document.getElementById('task-due').value;

        try {
            const res = await fetch(`${API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    project_id: projectId, 
                    title, 
                    description, 
                    assigned_to, 
                    priority, 
                    due_date 
                })
            });
            if (res.ok) {
                alert('Task assigned successfully!');
                modalContainer.classList.add('hidden');
                if (window.location.hash === '#tasks') renderTasks();
            }
        } catch (e) {
            alert('Task Assigned (Demo Mode)');
            modalContainer.classList.add('hidden');
        }
    });
};

async function renderTasks() {
    let tasks = [];
    try {
        const res = await fetch(`${API_URL}/tasks/${currentUser.id}`);
        if (res.ok) tasks = await res.json();
    } catch (e) {
        console.warn('Backend unreachable, using mock tasks');
        tasks = [
            { id: 't1', title: 'Fix Navigation Bug', project_name: 'Core UI', priority: 'High', due_date: '2026-05-15', status: 'todo' },
            { id: 't2', title: 'Database Schema', project_name: 'Backend API', priority: 'High', due_date: '2026-05-14', status: 'in-progress' },
            { id: 't3', title: 'Auth Implementation', project_name: 'Security', priority: 'Medium', due_date: '2026-05-12', status: 'done' }
        ];
    }

    const todoTasks = tasks.filter(t => t.status === 'todo');
    const inProgressTasks = tasks.filter(t => t.status === 'in-progress');
    const doneTasks = tasks.filter(t => t.status === 'done');

    viewContent.innerHTML = `
        <div class="kanban-board">
            <div class="kanban-col">
                <h3><i data-lucide="circle" style="color: var(--text-muted);"></i> To Do</h3>
                <div class="task-list">
                    ${todoTasks.map(t => renderTaskCard(t)).join('')}
                </div>
            </div>
            <div class="kanban-col">
                <h3><i data-lucide="play-circle" style="color: var(--primary);"></i> In Progress</h3>
                <div class="task-list">
                    ${inProgressTasks.map(t => renderTaskCard(t)).join('')}
                </div>
            </div>
            <div class="kanban-col">
                <h3><i data-lucide="check-circle" style="color: var(--success);"></i> Done</h3>
                <div class="task-list">
                    ${doneTasks.map(t => renderTaskCard(t)).join('')}
                </div>
            </div>
        </div>
    `;
    lucide.createIcons();
}

function renderTaskCard(task) {
    const pClass = `priority-${task.priority.toLowerCase()}`;
    // Stringify task object for the onclick handler
    const taskJson = JSON.stringify(task).replace(/"/g, '&quot;');
    return `
        <div class="task-card glass" onclick="showTaskDetail(${taskJson})">
            <div style="font-size: 0.7rem; color: var(--primary); font-weight: 700; margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 1px;">
                ${task.project_name || 'Project'}
            </div>
            <h4>${task.title}</h4>
            <div class="task-meta">
                <span class="priority-badge ${pClass}">${task.priority}</span>
                <span style="color: var(--text-muted);"><i data-lucide="calendar" style="width: 12px;"></i> ${task.due_date}</span>
            </div>
        </div>
    `;
}

async function renderAdmin() {
    let requests = [];
    try {
        const res = await fetch(`${API_URL}/admin/pending-managers`);
        if (res.ok) requests = await res.json();
    } catch (e) {
        requests = [{ id: 'req-1', username: 'Robert Fox', email: 'robert@comp.com' }];
    }

    viewContent.innerHTML = `
        <div class="glass" style="padding: 2rem; border-radius: 20px;">
            <h3>Manager Approval Requests</h3>
            <div style="margin-top: 1.5rem;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="text-align: left; color: var(--text-muted); border-bottom: 1px solid var(--border);">
                            <th style="padding: 1rem;">Name</th>
                            <th style="padding: 1rem;">Email</th>
                            <th style="padding: 1rem;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${requests.map(req => `
                            <tr>
                                <td style="padding: 1rem;">${req.username}</td>
                                <td style="padding: 1rem;">${req.email}</td>
                                <td style="padding: 1rem;">
                                    <button class="btn-primary" style="width: auto; padding: 0.25rem 1rem; background: var(--success);" onclick="handleApproval('${req.id}', 'active')">Approve</button>
                                    <button class="btn-primary" style="width: auto; padding: 0.25rem 1rem; background: var(--danger);" onclick="handleApproval('${req.id}', 'rejected')">Reject</button>
                                </td>
                            </tr>
                        `).join('')}
                        ${requests.length === 0 ? '<tr><td colspan="3" style="padding: 2rem; text-align: center; color: var(--text-muted);">No pending requests</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

window.handleApproval = async (userId, action) => {
    try {
        await fetch(`${API_URL}/admin/approve-manager`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, action })
        });
        alert(`Manager ${action === 'active' ? 'Approved' : 'Rejected'}`);
        renderAdmin();
    } catch (e) {
        alert('Action completed (Demo)');
    }
};

// --- Utils ---
function showModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    modalContainer.classList.remove('hidden');
    lucide.createIcons();
}

document.querySelector('.close-modal').addEventListener('click', () => {
    modalContainer.classList.add('hidden');
});

function showNotification(msg) {
    const badge = document.querySelector('.notifications .badge');
    badge.classList.remove('hidden');
    badge.textContent = parseInt(badge.textContent || 0) + 1;
    
    // In a real app, append to notif-list
    console.log('New Notification:', msg);
}

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('taskflow_user');
    location.reload();
});

function showTaskDetail(task) {
    console.log('Opening task detail for:', task.title);
    showModal(`Task: ${task.title}`, `
        <p style="color: var(--text-muted); margin-bottom: 1.5rem;">Manage this task's progress and collaborate with your team.</p>
        <div class="input-group">
            <label>Status</label>
            <select id="task-status-select" style="width: 100%; padding: 0.75rem; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white;">
                <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
                <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
        </div>
        <div class="input-group">
            <label>Team Comments</label>
            <div id="comment-list" style="max-height: 150px; overflow-y: auto; margin-bottom: 10px; background: rgba(0,0,0,0.2); padding: 10px; border-radius: 12px;">
                <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; margin-bottom: 5px; font-size: 0.85rem;">
                    <strong>Sarah (Member):</strong> I'm working on the database migrations now.
                </div>
                <div style="background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; margin-bottom: 5px; font-size: 0.85rem;">
                    <strong>Alex (PM):</strong> Great, please notify me when it's done.
                </div>
            </div>
            <div style="display: flex; gap: 0.5rem;">
                <input type="text" id="new-comment" placeholder="Add a comment..." style="flex: 1; padding: 0.75rem; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 12px; color: white;">
                <button class="btn-primary" style="width: auto; padding: 0.75rem 1.25rem;" id="send-comment-btn"><i data-lucide="send"></i></button>
            </div>
        </div>
        <button class="btn-primary" id="update-task-btn" style="margin-top: 1rem; background: var(--success);">Update Status</button>
    `);

    document.getElementById('send-comment-btn').addEventListener('click', () => {
        const comment = document.getElementById('new-comment').value;
        if (!comment) return;
        const list = document.getElementById('comment-list');
        const div = document.createElement('div');
        div.style = "background: rgba(255,255,255,0.05); padding: 10px; border-radius: 8px; margin-bottom: 5px; font-size: 0.85rem;";
        div.innerHTML = `<strong>You:</strong> ${comment}`;
        list.appendChild(div);
        document.getElementById('new-comment').value = '';
        list.scrollTop = list.scrollHeight;
        
        // Notify via socket (demo)
        if (socket) socket.emit('new_comment', { taskId: task.id, comment });
    });

    document.getElementById('update-task-btn').addEventListener('click', async () => {
        const status = document.getElementById('task-status-select').value;
        try {
            await fetch(`${API_URL}/tasks/${task.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            alert('Task Status Updated!');
            modalContainer.classList.add('hidden');
            renderTasks();
        } catch (e) {
            alert('Task Updated (Demo)');
            modalContainer.classList.add('hidden');
        }
    });
}

// Make globally accessible for inline onclicks
window.showTaskDetail = showTaskDetail;
window.switchView = switchView;
});
