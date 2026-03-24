const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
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

const levels = {
    EASY: ['sql-get', 'sql-post', 'xss-reflected', 'xss-stored'],
    MEDIUM: ['idor', 'path-traversal', 'ssrf', 'lfi', 'rfi', 'rate-limit'],
    HARD: ['cmd-injection-linux', 'cmd-injection-windows', 'role-bypass', 'xss-dom'],
    IMPOSSIBLE: ['cloud-acl', 'referrer-injection', 'host-header', 'excessive-privs', 'missing-authz', 'no-sqli-mongo']
};

const books = [
    { id: 1, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', price: 12.99, category: 'Classic', description: 'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.' },
    { id: 2, title: '1984', author: 'George Orwell', price: 14.99, category: 'Dystopian', description: 'A dystopian social science fiction novel and cautionary tale about totalitarianism.' },
    { id: 3, title: 'To Kill a Mockingbird', author: 'Harper Lee', price: 11.99, category: 'Classic', description: 'A novel about racial injustice in the American South.' },
    { id: 4, title: 'The Catcher in the Rye', author: 'J.D. Salinger', price: 10.99, category: 'Fiction', description: 'The story of Holden Caulfield, a teenage boy dealing with complex issues of identity.' },
    { id: 5, title: "Harry Potter and the Sorcerer's Stone", author: 'J.K. Rowling', price: 19.99, category: 'Fantasy', description: 'The first book in the Harry Potter series about a young wizard.' },
    { id: 6, title: 'The Hobbit', author: 'J.R.R. Tolkien', price: 15.99, category: 'Fantasy', description: 'A fantasy novel about the adventures of Bilbo Baggins.' },
    { id: 7, title: 'Pride and Prejudice', author: 'Jane Austen', price: 9.99, category: 'Romance', description: 'A romantic novel following the emotional development of Elizabeth Bennet.' },
    { id: 8, title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', price: 24.99, category: 'Fantasy', description: 'An epic high-fantasy novel about the quest to destroy the One Ring.' },
    { id: 9, title: 'Brave New World', author: 'Aldous Huxley', price: 13.99, category: 'Dystopian', description: 'A dystopian novel set in a futuristic World State.' },
    { id: 10, title: 'The Picture of Dorian Gray', author: 'Oscar Wilde', price: 8.99, category: 'Classic', description: 'A Gothic novel about a man whose portrait ages.' }
];

const users = [
    { id: 1, username: 'admin', password: 'admin123', email: 'admin@owl-shop.local', role: 'admin', created_at: new Date() },
    { id: 2, username: 'superadmin', password: 'super123', email: 'super@owl-shop.local', role: 'superadmin', created_at: new Date() },
    { id: 3, username: 'john_doe', password: 'user123', email: 'john@example.com', role: 'user', created_at: new Date() },
    { id: 4, username: 'jane_smith', password: 'user123', email: 'jane@example.com', role: 'user', created_at: new Date() },
    { id: 5, username: 'bob_wilson', password: 'user123', email: 'bob@example.com', role: 'user', created_at: new Date() }
];

let reviews = [
    { id: 1, book_id: 1, username: 'john_doe', review: 'A timeless classic! <script>console.log("XSS")</script>', rating: 5 },
    { id: 2, book_id: 2, username: 'jane_smith', review: 'Thought-provoking and still relevant today.', rating: 5 },
    { id: 3, book_id: 3, username: 'bob_wilson', review: 'A powerful story about justice.', rating: 4 },
    { id: 4, book_id: 5, username: 'john_doe', review: 'Magical! Best fantasy series ever.', rating: 5 },
    { id: 5, book_id: 6, username: 'jane_smith', review: 'An adventure of a lifetime!', rating: 5 }
];

let orders = [
    { id: 1, user_id: 3, book_id: 1, quantity: 1, total: 12.99, shipping_address: '123 Main St, New York, NY', status: 'delivered', created_at: new Date() },
    { id: 2, user_id: 3, book_id: 5, quantity: 2, total: 39.98, shipping_address: '123 Main St, New York, NY', status: 'shipped', created_at: new Date() },
    { id: 3, user_id: 4, book_id: 2, quantity: 1, total: 14.99, shipping_address: '456 Oak Ave, Los Angeles, CA', status: 'processing', created_at: new Date() },
    { id: 4, user_id: 4, book_id: 8, quantity: 1, total: 24.99, shipping_address: '456 Oak Ave, Los Angeles, CA', status: 'pending', created_at: new Date() },
    { id: 5, user_id: 5, book_id: 3, quantity: 1, total: 11.99, shipping_address: '789 Pine Rd, Chicago, IL', status: 'delivered', created_at: new Date() }
];

function isAuthenticated(req) {
    return req.session && req.session.user;
}

function checkRateLimit(req, res, next) {
    const ip = req.ip || req.connection.remoteAddress;
    if (!global.rateLimitStore) global.rateLimitStore = {};
    if (global.rateLimitStore[ip]) {
        if (global.rateLimitStore[ip] > 10) {
            return res.status(429).json({ error: 'Rate limit exceeded' });
        }
        global.rateLimitStore[ip]++;
    } else {
        global.rateLimitStore[ip] = 1;
    }
    setTimeout(() => { if (global.rateLimitStore[ip]) global.rateLimitStore[ip]--; }, 60000);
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
    const newUser = {
        id: users.length + 1,
        username,
        password: hashedPassword,
        email,
        role: role || 'user',
        created_at: new Date()
    };
    users.push(newUser);
    res.redirect('/login');
});

app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', async (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);
    
    if (user && await bcrypt.compare(password, user.password)) {
        req.session.user = user;
        return res.redirect('/dashboard');
    }
    
    const sqlUser = users.find(u => {
        const query = `SELECT * FROM users WHERE username = '${username}' AND password = '${password}'`;
        return u.username === username && u.password === password;
    });
    
    if (sqlUser) {
        req.session.user = sqlUser;
        return res.redirect('/dashboard');
    }
    
    res.render('login', { error: 'Invalid credentials' });
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

app.get('/dashboard', (req, res) => {
    if (!isAuthenticated(req)) return res.redirect('/login');
    res.render('dashboard', { user: req.session.user });
});

app.get('/books', (req, res) => {
    res.render('books', { user: req.session.user, books });
});

app.get('/api/books', (req, res) => {
    res.json(books);
});

app.get('/api/books/search', (req, res) => {
    const { q, category } = req.query;
    let result = [...books];
    
    if (q) {
        result = result.filter(b => 
            b.title.toLowerCase().includes(q.toLowerCase()) ||
            b.author.toLowerCase().includes(q.toLowerCase())
        );
    }
    if (category) {
        result = result.filter(b => b.category === category);
    }
    res.json(result);
});

app.get('/books/search', (req, res) => {
    const { query } = req.query;
    let results = [];
    
    if (query) {
        const sqlPattern = new RegExp(query.replace(/'/g, "''"), 'i');
        results = books.filter(b => 
            sqlPattern.test(b.title) || sqlPattern.test(b.author)
        );
    }
    res.render('search-results', { books: results, query: query || '' });
});

app.get('/book/:id', (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).render('error', { message: 'Book not found' });
    const bookReviews = reviews.filter(r => r.book_id === book.id);
    res.render('book-detail', { book, reviews: bookReviews, user: req.session.user });
});

app.post('/book/:id/review', (req, res) => {
    const { review, rating } = req.body;
    const username = req.session.user ? req.session.user.username : 'Anonymous';
    const book_id = parseInt(req.params.id);
    
    const newReview = {
        id: reviews.length + 1,
        book_id,
        username,
        review,
        rating: parseInt(rating)
    };
    reviews.push(newReview);
    res.redirect(`/book/${book_id}`);
});

app.get('/user/profile/:id', (req, res) => {
    const userId = parseInt(req.params.id);
    const profileUser = users.find(u => u.id === userId);
    if (!profileUser) return res.status(404).render('error', { message: 'User not found' });
    const { password, ...safeUser } = profileUser;
    res.render('user-profile', { profileUser: safeUser });
});

app.get('/orders', (req, res) => {
    if (!isAuthenticated(req)) return res.redirect('/login');
    const userOrders = orders.filter(o => o.user_id === req.session.user.id);
    res.render('orders', { orders: userOrders });
});

app.get('/order/:id', (req, res) => {
    const orderId = parseInt(req.params.id);
    const order = orders.find(o => o.id === orderId);
    if (!order) return res.status(404).render('error', { message: 'Order not found' });
    if (req.session.user.role !== 'admin' && req.session.user.role !== 'superadmin' && order.user_id !== req.session.user.id) {
        return res.status(403).render('error', { message: 'Access denied' });
    }
    const book = books.find(b => b.id === order.book_id);
    res.render('order-detail', { order, book });
});

app.post('/order/create', (req, res) => {
    if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    const { book_id, quantity, shipping_address } = req.body;
    const book = books.find(b => b.id === parseInt(book_id));
    if (!book) return res.status(404).json({ error: 'Book not found' });
    
    const newOrder = {
        id: orders.length + 1,
        user_id: req.session.user.id,
        book_id: parseInt(book_id),
        quantity: parseInt(quantity),
        total: book.price * parseInt(quantity),
        shipping_address,
        status: 'pending',
        created_at: new Date()
    };
    orders.push(newOrder);
    res.json({ success: true, message: 'Order placed successfully' });
});

app.get('/admin/users', (req, res) => {
    if (!isAuthenticated(req) || (req.session.user.role !== 'admin' && req.session.user.role !== 'superadmin')) {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    res.render('admin-users', { users });
});

app.get('/admin/orders', (req, res) => {
    if (!isAuthenticated(req) || (req.session.user.role !== 'admin' && req.session.user.role !== 'superadmin')) {
        return res.status(403).render('error', { message: 'Admin access required' });
    }
    const fullOrders = orders.map(o => ({
        ...o,
        username: users.find(u => u.id === o.user_id)?.username || 'Unknown',
        book_title: books.find(b => b.id === o.book_id)?.title || 'Unknown'
    }));
    res.render('admin-orders', { orders: fullOrders });
});

app.get('/admin/settings', (req, res) => {
    res.render('admin-settings', { user: req.session.user });
});

app.get('/admin/backup', (req, res) => {
    res.render('backup');
});

app.post('/admin/backup/run', (req, res) => {
    const { command } = req.body;
    const { exec } = require('child_process');
    exec(command, (err, stdout, stderr) => {
        if (err) return res.json({ error: err.message, output: stderr });
        res.json({ success: true, output: stdout });
    });
});

app.get('/file', (req, res) => {
    const { path: filePath } = req.query;
    if (!filePath) return res.render('file-viewer', { content: null, error: null });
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
    if (!page) return res.render('include-demo', { content: null, error: null });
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
    if (!url) return res.render('remote-include', { content: null, error: null });
    try {
        const axios = require('axios');
        const response = await axios.get(url, { timeout: 5000 });
        res.render('remote-include', { content: response.data, error: null });
    } catch (err) {
        res.render('remote-include', { content: null, error: err.message });
    }
});

app.get('/fetch', async (req, res) => {
    const { url } = req.query;
    if (!url) return res.render('fetch-demo', { data: null, error: null });
    try {
        const axios = require('axios');
        const response = await axios.get(url, { timeout: 5000 });
        res.render('fetch-demo', { data: response.data, error: null });
    } catch (err) {
        res.render('fetch-demo', { data: null, error: err.message });
    }
});

app.get('/api/rate-test', checkRateLimit, (req, res) => {
    res.json({ success: true, message: 'Request allowed' });
});

app.get('/api/validate-token', (req, res) => {
    const { token } = req.query;
    if (token === 'admin-token-12345') return res.json({ valid: true, role: 'admin' });
    if (token === 'user-token-67890') return res.json({ valid: true, role: 'user' });
    if (token === 'super-secret-token') return res.json({ valid: true, role: 'superadmin' });
    res.status(401).json({ valid: false });
});

app.get('/api/admin/sensitive-data', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader === 'Bearer admin-token-12345' || authHeader === 'Bearer super-secret-token') {
        return res.json({
            sensitive: true,
            data: {
                api_keys: ['sk_live_abc123', 'sk_live_def456'],
                database_credentials: { host: 'db.owl-shop.internal', user: 'admin', password: 'SuperSecretDBPass!@#' },
                aws_keys: { access: 'AKIAIOSFODNN7EXAMPLE', secret: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' }
            }
        });
    }
    res.status(403).json({ error: 'Forbidden' });
});

app.get('/redirect', (req, res) => {
    const { url, referer } = req.query;
    if (referer) req.session.lastReferer = referer;
    if (url) return res.redirect(url);
    res.render('redirect-demo');
});

app.get('/vhost', (req, res) => {
    const host = req.headers.host || 'localhost';
    res.render('vhost-demo', { host });
});

app.get('/config', (req, res) => {
    res.json({
        database: { host: 'localhost', port: 3306, name: 'owl_shop', user: 'root', password: '' },
        aws: { region: 'us-east-1', bucket: 'owl-shop-uploads', accessKeyId: 'AKIA_EXAMPLE', secretAccessKey: 'EXAMPLE_SECRET_KEY' },
        admin: { defaultPassword: 'admin123', bypassCode: 'SKIP-ADMIN-AUTH' }
    });
});

app.get('/env', (req, res) => {
    res.json({ PORT: '3000', NODE_ENV: 'development', SECRET: 'owl-secret-key' });
});

app.get('/debug/session', (req, res) => {
    res.json({ session: req.session, cookies: req.cookies, headers: req.headers });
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
║   Server running on: http://localhost:${PORT}                 ║
║                                                            ║
║   Test Accounts:                                           ║
║   ├── admin / admin123                                    ║
║   ├── superadmin / super123                               ║
║   └── john_doe / user123                                  ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});

module.exports = app;
