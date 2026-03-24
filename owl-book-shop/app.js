const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const path = require('path');
const { exec } = require('child_process');
const fs = require('fs');
const mysql = require('mysql2/promise');
const axios = require('axios');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static('public'));
app.use(session({
    secret: 'owl-secret-key-2024',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const db = {
    mysql: null,
    sqlite: null,
    mongodb: null
};

const levels = {
    EASY: ['sql-get', 'sql-post', 'xss-reflected', 'xss-stored'],
    MEDIUM: ['idor', 'pathtrave', 'ssrf', 'lfi', 'rfi', 'rate-limit'],
    HARD: ['cmd-injection-linux', 'cmd-injection-windows', 'role-bypass', 'xss-dom'],
    IMPOSSIBLE: ['cloud-acl', 'referrer-injection', 'host-header', 'excessive-privs', 'missing-authz', 'no-sqli-mongo']
};

const vulnerabilities = {
    sqlGet: { level: 'EASY', category: 'Injection', cwe: 'CWE-89', name: 'SQL Injection (GET)', points: 100 },
    sqlPost: { level: 'EASY', category: 'Injection', cwe: 'CWE-89', name: 'SQL Injection (POST)', points: 100 },
    xssReflected: { level: 'EASY', category: 'XSS', cwe: 'CWE-79', name: 'Reflected XSS', points: 100 },
    xssStored: { level: 'EASY', category: 'XSS', cwe: 'CWE-79', name: 'Stored XSS', points: 150 },
    idor: { level: 'MEDIUM', category: 'Access Control', cwe: 'CWE-639', name: 'Insecure Direct Object Reference', points: 200 },
    pathTraversal: { level: 'MEDIUM', category: 'Access Control', cwe: 'CWE-22', name: 'Path Traversal', points: 200 },
    ssrf: { level: 'MEDIUM', category: 'Server-Side', cwe: 'CWE-918', name: 'Server-Side Request Forgery', points: 250 },
    lfi: { level: 'MEDIUM', category: 'File Inclusion', cwe: 'CWE-98', name: 'Local File Inclusion', points: 200 },
    rfi: { level: 'MEDIUM', category: 'File Inclusion', cwe: 'CWE-98', name: 'Remote File Inclusion', points: 250 },
    rateLimitBypass: { level: 'MEDIUM', category: 'Access Control', cwe: 'CWE-799', name: 'API Rate Limit Bypass', points: 150 },
    cmdLinux: { level: 'HARD', category: 'Injection', cwe: 'CWE-78', name: 'Command Injection (Linux)', points: 300 },
    cmdWindows: { level: 'HARD', category: 'Injection', cwe: 'CWE-78', name: 'Command Injection (Windows)', points: 300 },
    roleBypass: { level: 'HARD', category: 'Access Control', cwe: 'CWE-285', name: 'Role-Based Access Bypass', points: 350 },
    xssDom: { level: 'HARD', category: 'XSS', cwe: 'CWE-79', name: 'DOM-based XSS', points: 300 },
    cloudAcl: { level: 'IMPOSSIBLE', category: 'Cloud Security', cwe: 'CWE-284', name: 'Cloud ACL Misconfiguration', points: 500 },
    referrerInjection: { level: 'IMPOSSIBLE', category: 'Access Control', cwe: 'CWE-346', name: 'Referrer Header Injection', points: 450 },
    hostHeader: { level: 'IMPOSSIBLE', category: 'Access Control', cwe: 'CWE-346', name: 'Host Header Attack', points: 400 },
    excessivePrivs: { level: 'IMPOSSIBLE', category: 'Access Control', cwe: 'CWE-269', name: 'Excessive Privileges', points: 500 },
    missingAuthz: { level: 'IMPOSSIBLE', category: 'Access Control', cwe: 'CWE-862', name: 'Missing Authorization', points: 450 },
    noSqlMongo: { level: 'IMPOSSIBLE', category: 'NoSQL Injection', cwe: 'CWE-943', name: 'NoSQL Injection (MongoDB)', points: 500 }
};

function isAuthenticated(req) {
    return req.session && req.session.user;
}

function hasRole(req, role) {
    if (!req.session.user) return false;
    return req.session.user.role === role;
}

function checkRateLimit(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress;
    const key = `rate_${ip}`;
    
    if (!global.rateLimitStore) global.rateLimitStore = {};
    
    if (global.rateLimitStore[key]) {
        const count = global.rateLimitStore[key];
        if (count > 10) {
            return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: 60 });
        }
        global.rateLimitStore[key]++;
    } else {
        global.rateLimitStore[key] = 1;
    }
    
    setTimeout(() => {
        if (global.rateLimitStore[key]) global.rateLimitStore[key]--;
    }, 60000);
    
    next();
}

app.get('/', (req, res) => {
    res.render('index', { user: req.session.user, vulnerabilities, levels });
});

app.get('/level/:level', (req, res) => {
    const { level } = req.params;
    const validLevels = ['easy', 'medium', 'hard', 'impossible'];
    
    if (!validLevels.includes(level.toLowerCase())) {
        return res.status(404).render('error', { message: 'Level not found' });
    }
    
    const levelVulns = Object.entries(vulnerabilities)
        .filter(([_, v]) => v.level.toUpperCase() === level.toUpperCase())
        .map(([key, v]) => ({ key, ...v }));
    
    res.render('level', { level: level.toLowerCase(), vulnerabilities: levelVulns });
});

app.get('/register', (req, res) => {
    res.render('register', { error: null });
});

app.post('/register', async (req, res) => {
    const { username, password, email, role } = req.body;
    
    if (!username || !password || !email) {
        return res.render('register', { error: 'All fields required' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        await db.mysql.execute(
            `INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)`,
            [username, hashedPassword, email, role || 'user']
        );
        
        res.redirect('/login');
    } catch (err) {
        res.render('register', { error: 'Registration failed: ' + err.message });
    }
});

app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [users] = await db.mysql.execute(
            `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`
        );
        
        if (users.length > 0) {
            req.session.user = users[0];
            res.redirect('/dashboard');
        } else {
            res.render('login', { error: 'Invalid credentials' });
        }
    } catch (err) {
        res.render('login', { error: err.message });
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/dashboard', (req, res) => {
    if (!isAuthenticated(req)) {
        return res.redirect('/login');
    }
    res.render('dashboard', { user: req.session.user });
});

app.get('/books', (req, res) => {
    res.render('books', { user: req.session.user });
});

app.get('/api/books', async (req, res) => {
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [books] = await db.mysql.execute('SELECT * FROM books');
        res.json(books);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/books/search', async (req, res) => {
    const { q, category, minPrice, maxPrice } = req.query;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        let query = 'SELECT * FROM books WHERE 1=1';
        const params = [];
        
        if (q) {
            query += ` AND (title LIKE ? OR author LIKE ? OR description LIKE ?)`;
            const searchTerm = `%${q}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }
        
        if (category) {
            query += ' AND category = ?';
            params.push(category);
        }
        
        if (minPrice) {
            query += ' AND price >= ?';
            params.push(parseFloat(minPrice));
        }
        
        if (maxPrice) {
            query += ' AND price <= ?';
            params.push(parseFloat(maxPrice));
        }
        
        const [books] = await db.mysql.execute(query, params);
        res.json(books);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/books/add', async (req, res) => {
    if (!isAuthenticated(req)) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const { title, author, price, category, description } = req.body;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        await db.mysql.execute(
            'INSERT INTO books (title, author, price, category, description) VALUES (?, ?, ?, ?, ?)',
            [title, author, price, category, description]
        );
        
        res.json({ success: true, message: 'Book added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/books/search', async (req, res) => {
    const { query } = req.query;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [results] = await db.mysql.execute(
            `SELECT * FROM books WHERE title LIKE '%${query}%' OR author LIKE '%${query}%'`
        );
        
        res.render('search-results', { books: results, query });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.get('/book/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [books] = await db.mysql.execute('SELECT * FROM books WHERE id = ?', [id]);
        
        if (books.length === 0) {
            return res.status(404).render('error', { message: 'Book not found' });
        }
        
        res.render('book-detail', { book: books[0] });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.post('/book/:id/review', async (req, res) => {
    const { id } = req.params;
    const { review, rating } = req.body;
    const username = req.session.user ? req.session.user.username : 'Anonymous';
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        await db.mysql.execute(
            'INSERT INTO reviews (book_id, username, review, rating) VALUES (?, ?, ?, ?)',
            [id, username, review, rating]
        );
        
        res.redirect(`/book/${id}`);
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.get('/book-reviews/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [reviews] = await db.mysql.execute(
            'SELECT * FROM reviews WHERE book_id = ?',
            [id]
        );
        
        res.json(reviews);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/user/profile/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [users] = await db.mysql.execute('SELECT * FROM users WHERE id = ?', [id]);
        
        if (users.length === 0) {
            return res.status(404).render('error', { message: 'User not found' });
        }
        
        const userData = users[0];
        delete userData.password;
        
        res.render('user-profile', { profileUser: userData });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.get('/orders', async (req, res) => {
    if (!isAuthenticated(req)) {
        return res.redirect('/login');
    }
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [orders] = await db.mysql.execute(
            'SELECT * FROM orders WHERE user_id = ?',
            [req.session.user.id]
        );
        
        res.render('orders', { orders });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.get('/order/:id', async (req, res) => {
    const { id } = req.params;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [orders] = await db.mysql.execute('SELECT * FROM orders WHERE id = ?', [id]);
        
        if (orders.length === 0) {
            return res.status(404).render('error', { message: 'Order not found' });
        }
        
        const order = orders[0];
        
        if (req.session.user.role !== 'admin' && order.user_id !== req.session.user.id) {
            return res.status(403).render('error', { message: 'Access denied' });
        }
        
        res.render('order-detail', { order });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.post('/order/create', async (req, res) => {
    if (!isAuthenticated(req)) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const { book_id, quantity, shipping_address } = req.body;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [books] = await db.mysql.execute('SELECT * FROM books WHERE id = ?', [book_id]);
        
        if (books.length === 0) {
            return res.status(404).json({ error: 'Book not found' });
        }
        
        const total = books[0].price * quantity;
        
        await db.mysql.execute(
            'INSERT INTO orders (user_id, book_id, quantity, total, shipping_address, status) VALUES (?, ?, ?, ?, ?, ?)',
            [req.session.user.id, book_id, quantity, total, shipping_address, 'pending']
        );
        
        res.json({ success: true, message: 'Order placed successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/admin/users', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [users] = await db.mysql.execute('SELECT * FROM users');
        res.render('admin-users', { users });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.get('/admin/orders', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [orders] = await db.mysql.execute(`
            SELECT o.*, u.username, b.title as book_title 
            FROM orders o 
            JOIN users u ON o.user_id = u.id 
            JOIN books b ON o.book_id = b.id
        `);
        
        res.render('admin-orders', { orders });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.post('/admin/order/:id/update', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { id } = req.params;
    const { status } = req.body;
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        await db.mysql.execute('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
        
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/admin/settings', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    res.render('admin-settings');
});

app.post('/admin/settings/update', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { site_name, maintenance_mode, debug_mode } = req.body;
    
    res.json({ success: true, message: 'Settings updated' });
});

app.get('/admin/export/users', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [users] = await db.mysql.execute('SELECT * FROM users');
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/rate-test', checkRateLimit, (req, res) => {
    res.json({ success: true, message: 'Request allowed' });
});

app.post('/api/proxy', async (req, res) => {
    const { url, headers, method } = req.body;
    
    try {
        const response = await axios({
            method: method || 'get',
            url: url,
            headers: headers || {},
            timeout: 5000
        });
        
        res.json({
            status: response.status,
            headers: response.headers,
            data: response.data
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/file', (req, res) => {
    const { path: filePath } = req.query;
    
    if (!filePath) {
        return res.render('file-viewer', { content: null, error: null });
    }
    
    try {
        const fullPath = path.join(__dirname, 'public', filePath);
        const content = fs.readFileSync(fullPath, 'utf8');
        res.render('file-viewer', { content, error: null });
    } catch (err) {
        res.render('file-viewer', { content: null, error: err.message });
    }
});

app.get('/include', (req, res) => {
    const { page } = req.query;
    
    if (!page) {
        return res.render('include-demo', { content: null, error: null });
    }
    
    try {
        const filePath = path.join(__dirname, 'views', page);
        const content = fs.readFileSync(filePath, 'utf8');
        res.render('include-demo', { content, error: null });
    } catch (err) {
        res.render('include-demo', { content: null, error: err.message });
    }
});

app.get('/remote-include', async (req, res) => {
    const { url } = req.query;
    
    if (!url) {
        return res.render('remote-include', { content: null, error: null });
    }
    
    try {
        const response = await axios.get(url, { timeout: 5000 });
        res.render('remote-include', { content: response.data, error: null });
    } catch (err) {
        res.render('remote-include', { content: null, error: err.message });
    }
});

app.get('/fetch', async (req, res) => {
    const { url } = req.query;
    
    if (!url) {
        return res.render('fetch-demo', { data: null, error: null });
    }
    
    try {
        const response = await axios.get(url, { timeout: 5000 });
        res.render('fetch-demo', { data: response.data, error: null });
    } catch (err) {
        res.render('fetch-demo', { data: null, error: err.message });
    }
});

app.get('/admin/backup', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    try {
        const backupCmd = process.platform === 'win32' 
            ? 'dir'
            : 'ls -la';
        
        exec(backupCmd, (err, stdout, stderr) => {
            if (err) {
                return res.status(500).render('error', { message: err.message });
            }
            res.render('backup', { output: stdout, error: null });
        });
    } catch (err) {
        res.status(500).render('error', { message: err.message });
    }
});

app.post('/admin/backup/run', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { command } = req.body;
    const os = process.platform === 'win32' ? 'windows' : 'linux';
    
    let fullCmd;
    if (os === 'linux') {
        fullCmd = `${command} 2>&1`;
    } else {
        fullCmd = command;
    }
    
    exec(fullCmd, (err, stdout, stderr) => {
        if (err) {
            return res.json({ error: err.message, output: stderr });
        }
        res.json({ success: true, output: stdout });
    });
});

app.get('/admin/database/query', async (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    const { query } = req.query;
    
    if (!query) {
        return res.render('db-query', { results: null, error: null });
    }
    
    try {
        if (!db.mysql) {
            db.mysql = await mysql.createConnection({
                host: 'localhost',
                user: 'root',
                password: '',
                database: 'owl_shop'
            });
        }
        
        const [results] = await db.mysql.execute(query);
        res.render('db-query', { results, error: null });
    } catch (err) {
        res.render('db-query', { results: null, error: err.message });
    }
});

app.get('/admin/logs', (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    const { file } = req.query;
    
    if (!file) {
        return res.render('logs', { logs: null, error: null });
    }
    
    try {
        const fullPath = path.join(__dirname, 'logs', file);
        const content = fs.readFileSync(fullPath, 'utf8');
        res.render('logs', { logs: content.split('\n'), error: null });
    } catch (err) {
        res.render('logs', { logs: null, error: err.message });
    }
});

app.get('/api/mongo/users', async (req, res) => {
    const { username, email } = req.query;
    
    try {
        const { MongoClient } = require('mongodb');
        const client = new MongoClient('mongodb://localhost:27017');
        await client.connect();
        
        const db = client.db('owl_shop');
        const query = {};
        
        if (username) query.username = username;
        if (email) query.email = email;
        
        const users = await db.collection('mongo_users').find(query).toArray();
        await client.close();
        
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/mongo/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
        const { MongoClient, ObjectId } = require('mongodb');
        const client = new MongoClient('mongodb://localhost:27017');
        await client.connect();
        
        const db = client.db('owl_shop');
        
        const query = {
            $where: `this.username == '${username}' && this.password == '${password}'`
        };
        
        const user = await db.collection('mongo_users').findOne(query);
        await client.close();
        
        if (user) {
            res.json({ success: true, user });
        } else {
            res.status(401).json({ error: 'Invalid credentials' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/validate-token', (req, res) => {
    const { token } = req.query;
    
    if (token === 'admin-token-12345') {
        return res.json({ valid: true, role: 'admin' });
    }
    
    if (token === 'user-token-67890') {
        return res.json({ valid: true, role: 'user' });
    }
    
    if (token === 'super-secret-token') {
        return res.json({ valid: true, role: 'superadmin' });
    }
    
    res.status(401).json({ valid: false });
});

app.get('/api/admin/sensitive-data', (req, res) => {
    const authHeader = req.headers.authorization;
    
    if (authHeader === 'Bearer admin-token-12345') {
        return res.json({
            sensitive: true,
            data: {
                api_keys: ['sk_live_abc123', 'sk_live_def456'],
                database_credentials: {
                    host: 'db.owl-shop.internal',
                    user: 'admin',
                    password: 'SuperSecretDBPass!@#'
                },
                aws_keys: {
                    access: 'AKIAIOSFODNN7EXAMPLE',
                    secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
                }
            }
        });
    }
    
    res.status(403).json({ error: 'Forbidden' });
});

app.get('/redirect', (req, res) => {
    const { url, referer } = req.query;
    
    if (referer) {
        req.session.lastReferer = referer;
    }
    
    if (url) {
        return res.redirect(url);
    }
    
    res.render('redirect-demo');
});

app.post('/webhook/process', (req, res) => {
    const { callback_url, data } = req.body;
    
    if (callback_url) {
        try {
            axios.post(callback_url, { status: 'processed', data });
        } catch (err) {
            console.error('Webhook callback failed:', err.message);
        }
    }
    
    res.json({ success: true });
});

app.get('/.well-known/security.txt', (req, res) => {
    const host = req.headers.host || 'localhost';
    res.send(`Contact: admin@${host}\n`);
});

app.get('/sitemap.xml', (req, res) => {
    const host = req.headers.host || 'localhost';
    res.send(`<?xml version="1.0"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>http://${host}/</loc></url>
  <url><loc>http://${host}/books</loc></url>
  <url><loc>http://${host}/admin</loc></url>
</urlset>`);
});

app.get('/vhost', (req, res) => {
    const host = req.headers.host;
    res.render('vhost-demo', { host });
});

app.get('/env', (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    res.json(process.env);
});

app.get('/config', (req, res) => {
    if (!isAuthenticated(req) || req.session.user.role !== 'admin') {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    
    const config = {
        database: {
            host: 'localhost',
            port: 3306,
            name: 'owl_shop',
            user: 'root',
            password: ''
        },
        aws: {
            region: 'us-east-1',
            bucket: 'owl-shop-uploads',
            accessKeyId: 'AKIA_EXAMPLE',
            secretAccessKey: 'EXAMPLE_SECRET_KEY'
        },
        admin: {
            defaultPassword: 'admin123',
            bypassCode: 'SKIP-ADMIN-AUTH'
        }
    };
    
    res.json(config);
});

app.get('/debug/session', (req, res) => {
    res.json({
        session: req.session,
        cookies: req.cookies,
        headers: req.headers
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { message: 'Something went wrong!' });
});

app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════════════════════════════╗
    ║                                                            ║
    ║   🦉 OWL BOOK SHOP - Advanced Vulnerable App v4.0         ║
    ║                                                            ║
    ║   ⚠️  FOR EDUCATIONAL PURPOSE ONLY ⚠️                      ║
    ║                                                            ║
    ║   Server running on: http://localhost:${PORT}               ║
    ║                                                            ║
    ║   Difficulty Levels:                                       ║
    ║   ├── EASY 🟢 (SQLi, XSS basics)                         ║
    ║   ├── MEDIUM 🟡 (IDOR, Path Traversal, SSRF)              ║
    ║   ├── HARD 🔴 (Command Injection, Role Bypass)           ║
    ║   └── IMPOSSIBLE 💀 (Cloud ACL, Subtle Flaws)             ║
    ║                                                            ║
    ╚════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
