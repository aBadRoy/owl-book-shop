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
const crypto = require('crypto');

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

const JWT_SECRET = 'my-secret-key-vulnerable';

const db = {
    mysql: null,
    sqlite: null,
    mongodb: null
};

const vulnerabilities = {
    verticalRbac: { level: 'EASY', category: 'Vertical RBAC', cwe: 'CWE-269', name: 'Privilege Escalation via Mass Assignment', points: 150 },
    horizontalRbac: { level: 'EASY', category: 'Horizontal RBAC', cwe: 'CWE-639', name: 'User Data Access via IDOR', points: 200 },
    idor: { level: 'EASY', category: 'IDOR', cwe: 'CWE-639', name: 'Insecure Direct Object Reference', points: 200 },
    missingAuth: { level: 'EASY', category: 'Missing Auth', cwe: 'CWE-862', name: 'Missing Authorization', points: 150 },
    massAssignment: { level: 'MEDIUM', category: 'Mass Assignment', cwe: 'CWE-915', name: 'Mass Assignment in Profile Update', points: 250 },
    headerBypass: { level: 'MEDIUM', category: 'Header Bypass', cwe: 'CWE-346', name: 'X-Original-URL Header Bypass', points: 250 },
    methodTamper: { level: 'MEDIUM', category: 'Method Tampering', cwe: 'CWE-284', name: 'HTTP Method Tampering', points: 200 },
    forcedBrowse: { level: 'MEDIUM', category: 'Forced Browsing', cwe: 'CWE-425', name: 'Direct Access to Hidden URLs', points: 200 },
    pathTraversal: { level: 'HARD', category: 'Path Traversal', cwe: 'CWE-22', name: 'Path Traversal in File Viewer', points: 300 },
    graphql: { level: 'HARD', category: 'GraphQL', cwe: 'CWE-639', name: 'GraphQL IDOR & Introspection', points: 350 },
    sensitiveData: { level: 'HARD', category: 'Sensitive Data', cwe: 'CWE-200', name: 'Hardcoded Tokens & API Keys', points: 400 },
    excessivePriv: { level: 'HARD', category: 'Excessive Privilege', cwe: 'CWE-269', name: 'Command Injection via API', points: 350 },
    referrerBypass: { level: 'IMPOSSIBLE', category: 'Referrer Bypass', cwe: 'CWE-346', name: 'Referrer Header Injection', points: 450 },
    hostHeader: { level: 'IMPOSSIBLE', category: 'Host Header', cwe: 'CWE-346', name: 'Host Header Injection', points: 400 },
    rateLimit: { level: 'IMPOSSIBLE', category: 'Rate Limit', cwe: 'CWE-799', name: 'Missing Rate Limiting', points: 500 }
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
        if (count > 100) {
            return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: 60 });
        }
        global.rateLimitStore[key]++;
    } else {
        global.rateLimitStore[key] = 1;
    }
    
    next();
}

app.get('/', (req, res) => {
    res.render('hacker-lab', { user: req.session.user, vulnerabilities });
});

app.get('/hacker-lab', (req, res) => {
    res.render('hacker-lab', { user: req.session.user, vulnerabilities });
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

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', { message: 'Something went wrong!' });
});

app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════════════════════════════╗
    ║                                                            ║
    ║   🦉 OWL BOOK SHOP - RBAC Exploitation Lab v5.0          ║
    ║                                                            ║
    ║   ⚠️  FOR EDUCATIONAL PURPOSE ONLY ⚠️                      ║
    ║                                                            ║
    ║   Server running on: http://localhost:${PORT}               ║
    ║                                                            ║
    ║   RBAC Vulnerabilities:                                    ║
    ║   ├── VERTICAL_RBAC (Privilege Escalation)                ║
    ║   ├── HORIZONTAL_RBAC (User Data Access)                  ║
    ║   ├── IDOR (Insecure Direct Object Reference)             ║
    ║   ├── MISSING_AUTH (Missing Authorization)                 ║
    ║   ├── MASS_ASSIGNMENT (Bulk Parameter Injection)           ║
    ║   ├── HEADER_BYPASS (X-Original-URL)                      ║
    ║   ├── METHOD_TAMPER (HTTP Method Override)                 ║
    ║   ├── FORCED_BROWSE (Direct Admin Access)                 ║
    ║   ├── PATH_TRAVERSAL (Directory Traversal)                 ║
    ║   ├── GRAPHQL (Introspection IDOR)                        ║
    ║   ├── SENSITIVE_DATA (Hardcoded Tokens)                    ║
    ║   ├── EXCESSIVE_PRIV (Command Injection)                   ║
    ║   ├── REFERRER_BYPASS (Referer Injection)                  ║
    ║   ├── HOST_HEADER (Host Header Injection)                  ║
    ║   └── RATE_LIMIT (No Rate Limiting)                       ║
    ║                                                            ║
    ╚════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
