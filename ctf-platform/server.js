const express = require('express');
const session = require('express-session');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const { exec } = require('child_process');
const { MongoClient, ObjectId } = require('mongodb');
const { graphql, buildSchema, parse, execute } = require('graphql');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'ctf-secret-key-2024-vulnerable';

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(cookieParser());
app.use(express.static('public'));
app.use(session({
    secret: 'ctf-session-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

const CHALLENGES = {
    sqli_get: {
        id: 'sqli_get',
        name: 'SQL Injection (GET)',
        category: 'Injection',
        points: 100,
        difficulty: 'Easy',
        description: 'Find the SQL injection vulnerability in the search functionality. Extract the admin password hash.',
        hint1: 'Look at the URL parameters when searching',
        hint2: 'Try using OR 1=1 in the search parameter',
        hint3: "The query looks like: SELECT * FROM users WHERE username LIKE '%...%'",
        flag: 'CTF{SQLi_GET_1njeCt3d!}'
    },
    sqli_post: {
        id: 'sqli_post',
        name: 'SQL Injection (POST)',
        category: 'Injection',
        points: 100,
        difficulty: 'Easy',
        description: 'The login form is vulnerable. Bypass authentication to get the flag.',
        hint1: 'Look at the login form request',
        hint2: 'Try using OR in the username field',
        hint3: "admin' OR '1'='1",
        flag: 'CTF{SQLi_POST_byp4ss3d!}'
    },
    nosql_mongo: {
        id: 'nosql_mongo',
        name: 'NoSQL Injection (MongoDB)',
        category: 'NoSQL Injection',
        points: 200,
        difficulty: 'Medium',
        description: 'The MongoDB login endpoint is vulnerable to NoSQL injection. Extract the admin user.',
        hint1: 'MongoDB uses different operators than SQL',
        hint2: 'Try using $ne operator or regex',
        hint3: '{"$ne": null} can bypass login checks',
        flag: 'CTF{N0SQL_M0ng0_pWn3d!}'
    },
    cmd_linux: {
        id: 'cmd_linux',
        name: 'Command Injection (Linux)',
        category: 'Injection',
        points: 300,
        difficulty: 'Hard',
        description: 'A system utility is running with command injection. Execute ls / to find the flag.',
        hint1: 'Look for system utility endpoints',
        hint2: 'Commands can be chained with ; or |',
        hint3: 'Try: ; cat /etc/passwd or ; ls /',
        flag: 'CTF{Linux_CmD_3x3cut3d!}'
    },
    cmd_windows: {
        id: 'cmd_windows',
        name: 'Command Injection (Windows)',
        category: 'Injection',
        points: 300,
        difficulty: 'Hard',
        description: 'Windows server has command injection. Execute dir to find the flag.',
        hint1: 'Look for Windows-specific endpoints',
        hint2: 'Commands can be chained with & or |',
        hint3: 'Try: & type C:\\Windows\\win.ini',
        flag: 'CTF{Windows_CmD_pWn3d!}'
    },
    idor_users: {
        id: 'idor_users',
        name: 'IDOR - User Data Exposure',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'You can view other users\' profiles by changing the ID. Find the hidden flag in admin\'s profile.',
        hint1: 'User profile endpoints take an ID parameter',
        hint2: 'Try changing the user ID in the URL',
        hint3: 'Admin user is usually ID 1',
        flag: 'CTF{IDOR_uS3r_4cc3ss!}'
    },
    idor_orders: {
        id: 'idor_orders',
        name: 'IDOR - Order Data Exposure',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'Orders are accessible without proper authorization. View another user\'s order.',
        hint1: 'Order tracking endpoint might not check ownership',
        hint2: 'Try guessing order IDs',
        hint3: 'Order IDs are sequential numbers',
        flag: 'CTF{IDOR_0rd3r_l34k3d!}'
    },
    rbac_vertical: {
        id: 'rbac_vertical',
        name: 'Vertical Privilege Escalation',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'You can register as admin! Exploit the registration to gain admin privileges.',
        hint1: 'Registration might accept extra parameters',
        hint2: 'Try adding role parameter to registration',
        hint3: 'role=admin in the request body',
        flag: 'CTF{RBAC_v3rt1c4l_3sc4l4t3d!}'
    },
    rbac_horizontal: {
        id: 'rbac_horizontal',
        name: 'Horizontal Privilege Escalation',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'You can modify other users\' data. Change user ID in profile update to access another account.',
        hint1: 'Profile update might accept user ID parameter',
        hint2: 'Try adding userId to the request body',
        hint3: 'PUT /api/profile with userId parameter',
        flag: 'CTF{RBAC_h0r1z0nt4l_4cc3ss!}'
    },
    path_traversal: {
        id: 'path_traversal',
        name: 'Path Traversal',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'A file viewer has directory traversal vulnerability. Read /etc/passwd or Windows equivalent.',
        hint1: 'File paths in URLs can be manipulated',
        hint2: 'Use ../ to navigate directories',
        hint3: 'Try: ../../../../etc/passwd or ..\\..\\..\\Windows\\win.ini',
        flag: 'CTF{P4th_Tr4v3rs4l_4ch13v3d!}'
    },
    rate_limit: {
        id: 'rate_limit',
        name: 'API Rate Limit Bypass',
        category: 'Access Control',
        points: 100,
        difficulty: 'Easy',
        description: 'The API has rate limiting but it can be bypassed. Find a way to make unlimited requests.',
        hint1: 'Rate limiting might be based on IP',
        hint2: 'Try using proxy headers like X-Forwarded-For',
        hint3: 'X-Forwarded-For: 1.2.3.4 can bypass IP-based limits',
        flag: 'CTF{R4t3_L1m1t_Byp4ss3d!}'
    },
    cloud_acl: {
        id: 'cloud_acl',
        name: 'Cloud ACL Misconfiguration',
        category: 'Access Control',
        points: 300,
        difficulty: 'Hard',
        description: 'Cloud metadata endpoint is exposed. Access AWS credentials from 169.254.169.254.',
        hint1: 'Cloud servers expose metadata at a specific IP',
        hint2: '169.254.169.254 is the AWS metadata endpoint',
        hint3: 'SSRF can access internal metadata',
        flag: 'CTF{Cl0ud_4cl_M1sc0nfi6ur3d!}'
    },
    missing_authz: {
        id: 'missing_authz',
        name: 'Missing Authorization',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'Admin-only endpoints are missing authorization checks. Access them directly.',
        hint1: 'Some admin endpoints have no auth checks',
        hint2: 'Try accessing /admin/export/users or similar',
        hint3: 'GET /admin/export/users without authentication',
        flag: 'CTF{M1ss1ng_4uth0r1z4t10n!}'
    },
    excessive_privs: {
        id: 'excessive_privs',
        name: 'Excessive Privileges',
        category: 'Access Control',
        points: 250,
        difficulty: 'Hard',
        description: 'Regular users have more privileges than they should. Execute admin functions.',
        hint1: 'Check what privileged actions you can perform',
        hint2: 'Look for command execution endpoints',
        hint3: 'POST /api/admin/execute might be accessible',
        flag: 'CTF{Excess1v3_Pr1v1l3g3s!}'
    },
    referrer_injection: {
        id: 'referrer_injection',
        name: 'Referrer Header Injection',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'Some endpoints check the Referer header. Forge it to gain access.',
        hint1: 'Referer header can be manipulated',
        hint2: 'Set Referer to look like it came from admin page',
        hint3: 'Referer: http://localhost/admin',
        flag: 'CTF{R3f3rr3r_1nj3ct10n!}'
    },
    host_header: {
        id: 'host_header',
        name: 'Host Header Attack',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'Host header is used unsafely. Poison the host to redirect or cache poison.',
        hint1: 'Host header is reflected in some responses',
        hint2: 'Try changing the Host header',
        hint3: 'Host: evil.com might expose internal routes',
        flag: 'CTF{H0st_H34d3r_4tt4ck!}'
    },
    mass_assignment: {
        id: 'mass_assignment',
        name: 'Mass Assignment',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'Profile update accepts arbitrary fields including forbidden ones like role and score.',
        hint1: 'The profile update endpoint accepts any field',
        hint2: 'Try adding role, isAdmin, or permissions to the request',
        hint3: 'PUT /api/profile with {"role":"admin","score":99999}',
        flag: 'CTF{M4ss_4ss1gn_pWn3d!}'
    },
    header_bypass: {
        id: 'header_bypass',
        name: 'Header Bypass (X-Original-URL)',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'Access control can be bypassed using X-Original-URL or X-Rewrite-URL headers.',
        hint1: 'Some WAFs check X-Original-URL header',
        hint2: 'Try adding X-Original-URL: /admin/settings',
        hint3: 'GET / with header X-Original-URL: /admin/export/users',
        flag: 'CTF{H34d3r_Byp4ss_4ch13v3d!}'
    },
    method_tamper: {
        id: 'method_tamper',
        name: 'HTTP Method Tampering',
        category: 'Access Control',
        points: 150,
        difficulty: 'Medium',
        description: 'Admin actions might use GET instead of POST. Change the HTTP method to bypass restrictions.',
        hint1: 'Some endpoints accept multiple HTTP methods',
        hint2: 'Try changing POST to GET or PUT to DELETE',
        hint3: 'DELETE /api/admin/books/1 instead of POST',
        flag: 'CTF{M3th0d_T4mp3r_3xpl01t3d!}'
    },
    forced_browse: {
        id: 'forced_browse',
        name: 'Forced Browsing',
        category: 'Access Control',
        points: 150,
        difficulty: 'Easy',
        description: 'Hidden admin URLs are not protected by proper access control. Direct access grants privileges.',
        hint1: 'Try common admin paths like /admin, /~admin, /.env',
        hint2: 'Try accessing /config, /debug, /env directly',
        hint3: 'GET /.env, GET /config, GET /debug/session',
        flag: 'CTF{F0rc3d_Brows3_4cc3ss!}'
    },
    graphql_vuln: {
        id: 'graphql_vuln',
        name: 'GraphQL IDOR & Introspection',
        category: 'Access Control',
        points: 250,
        difficulty: 'Hard',
        description: 'GraphQL introspection is enabled. Query other users data by manipulating IDs in GraphQL queries.',
        hint1: 'GraphQL introspection is enabled by default',
        hint2: 'Try query: { users { id email role } }',
        hint3: 'Try: { user(id: 1) { email role score } }',
        flag: 'CTF{Gr4phQL_1ntrosp3ct10n!}'
    },
    sensitive_data: {
        id: 'sensitive_data',
        name: 'Sensitive Data Exposure',
        category: 'Access Control',
        points: 200,
        difficulty: 'Medium',
        description: 'Hardcoded tokens and API keys expose sensitive data. Find the hidden admin token.',
        hint1: 'Look for config or env endpoints',
        hint2: 'Try accessing /config or /.env',
        hint3: 'admin-token-12345 is a valid hardcoded token',
        flag: 'CTF{S3ns1t1v3_D4t4_3xpos3d!}'
    }
};

const users = [
    { id: 1, username: 'admin', email: 'admin@ctf.local', password: 'admin123', role: 'admin', score: 0, flag: 'CTF{IDOR_uS3r_4cc3ss!}' },
    { id: 2, username: 'superadmin', email: 'super@ctf.local', password: 'super123', role: 'superadmin', score: 0 },
    { id: 3, username: 'hacker', email: 'hacker@ctf.local', password: 'hacker123', role: 'user', score: 0 },
    { id: 4, username: 'guest', email: 'guest@ctf.local', password: 'guest123', role: 'user', score: 0 }
];

const orders = [
    { id: 1, user_id: 1, item: 'Flag Document', price: 999.99, status: 'delivered', secret: 'CTF{IDOR_0rd3r_l34k3d!}' },
    { id: 2, user_id: 2, item: 'Super Secret', price: 1999.99, status: 'shipped', secret: 'Order #2 Secret' },
    { id: 3, user_id: 3, item: 'Hacker Tools', price: 299.99, status: 'processing', secret: 'Order #3 Secret' },
    { id: 4, user_id: 4, item: 'Guest Book', price: 9.99, status: 'pending', secret: 'Order #4 Secret' }
];

const books = [
    { id: 1, title: 'The Art of Exploitation', author: 'Jon Erickson', price: 49.99, stock: 10 },
    { id: 2, title: 'Hacking: The Art of Intrusion', author: 'Kevin Mitnick', price: 39.99, stock: 5 },
    { id: 3, title: 'Web Application Hackers Handbook', author: 'Dafydd Stuttard', price: 59.99, stock: 8 }
];

const solvedChallenges = {};

function authenticateToken(req, res, next) {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Invalid token' });
    }
}

function optionalAuth(req, res, next) {
    const token = req.headers.authorization?.replace('Bearer ', '') || req.cookies?.token;
    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        } catch (err) {}
    }
    next();
}

let mongoClient;
let mongoDb;

async function connectMongo() {
    try {
        mongoClient = new MongoClient('mongodb://localhost:27017');
        await mongoClient.connect();
        mongoDb = mongoClient.db('ctf_challenges');
        console.log('[+] MongoDB connected');
    } catch (err) {
        console.log('[!] MongoDB not available, NoSQL challenge will use mock data');
        mongoDb = null;
    }
}

app.get('/', (req, res) => {
    res.render('index', { user: req.user, challenges: CHALLENGES });
});

app.get('/challenges', (req, res) => {
    res.render('challenges', { 
        user: req.user, 
        challenges: CHALLENGES,
        solvedChallenges: solvedChallenges[req.user?.id] || []
    });
});

app.get('/register', (req, res) => {
    res.render('register', { error: null });
});

app.post('/register', (req, res) => {
    const { username, email, password, role } = req.body;
    
    if (!username || !email || !password) {
        return res.render('register', { error: 'All fields required' });
    }
    
    const hashedPassword = bcrypt.hashSync(password, 10);
    const newUser = {
        id: users.length + 1,
        username,
        email,
        password: hashedPassword,
        role: role || 'user',
        score: 0
    };
    
    if (role) newUser.role = role;
    users.push(newUser);
    
    const token = jwt.sign(
        { id: newUser.id, username: newUser.username, role: newUser.role },
        JWT_SECRET,
        { expiresIn: '7d' }
    );
    
    res.cookie('token', token, { httpOnly: true });
    res.redirect('/challenges');
});

app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);
    
    if (user && bcrypt.compareSync(password, user.password)) {
        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.cookie('token', token, { httpOnly: true });
        res.redirect('/challenges');
    } else {
        res.render('login', { error: 'Invalid credentials' });
    }
});

app.get('/logout', (req, res) => {
    res.clearCookie('token');
    res.redirect('/');
});

app.get('/profile', authenticateToken, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (user) {
        delete user.password;
    }
    res.render('profile', { user, solvedChallenges: solvedChallenges[req.user.id] || [] });
});

app.get('/scoreboard', (req, res) => {
    const sorted = [...users].sort((a, b) => b.score - a.score);
    res.render('scoreboard', { users: sorted });
});

app.get('/hints/:challengeId', authenticateToken, (req, res) => {
    const challenge = CHALLENGES[req.params.challengeId];
    if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
    
    const hintLevel = parseInt(req.query.level) || 0;
    let hint = null;
    
    if (hintLevel >= 1) hint = challenge.hint1;
    if (hintLevel >= 2) hint = challenge.hint2;
    if (hintLevel >= 3) hint = challenge.hint3;
    
    const cost = hintLevel * 10;
    
    if (hintLevel > 0 && req.user) {
        users.find(u => u.id === req.user.id).score = Math.max(0, (users.find(u => u.id === req.user.id).score || 0) - cost);
    }
    
    res.json({ hint, cost });
});

app.post('/submit/:challengeId', authenticateToken, (req, res) => {
    const { flag } = req.body;
    const challenge = CHALLENGES[req.params.challengeId];
    
    if (!challenge) return res.status(404).json({ error: 'Challenge not found' });
    
    if (!solvedChallenges[req.user.id]) solvedChallenges[req.user.id] = [];
    
    if (solvedChallenges[req.user.id].includes(challenge.id)) {
        return res.json({ success: false, message: 'Already solved!' });
    }
    
    if (flag === challenge.flag) {
        solvedChallenges[req.user.id].push(challenge.id);
        const user = users.find(u => u.id === req.user.id);
        user.score += challenge.points;
        
        return res.json({ 
            success: true, 
            message: 'Correct! Flag submitted successfully!',
            points: challenge.points,
            totalPoints: user.score
        });
    }
    
    res.json({ success: false, message: 'Incorrect flag. Try again!' });
});

app.get('/api/leaderboard', (req, res) => {
    const sorted = users.map(u => ({ id: u.id, username: u.username, role: u.role, score: u.score })).sort((a, b) => b.score - a.score);
    res.json(sorted);
});

app.get('/api/user/:id', authenticateToken, (req, res) => {
    const userId = parseInt(req.params.id);
    const user = users.find(u => u.id === userId);
    
    if (user) {
        delete user.password;
        return res.json(user);
    }
    res.status(404).json({ error: 'User not found' });
});

app.get('/api/orders/:id', authenticateToken, (req, res) => {
    const orderId = parseInt(req.params.id);
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        return res.json(order);
    }
    res.status(404).json({ error: 'Order not found' });
});

app.get('/api/track/:id', (req, res) => {
    const orderId = parseInt(req.params.id);
    const order = orders.find(o => o.id === orderId);
    
    if (order) {
        return res.json(order);
    }
    res.status(404).json({ error: 'Order not found' });
});

app.put('/api/profile', authenticateToken, (req, res) => {
    const { userId, username, role } = req.body;
    
    if (userId) {
        const targetUser = users.find(u => u.id === parseInt(userId));
        if (targetUser) {
            if (username) targetUser.username = username;
            if (role) targetUser.role = role;
            return res.json({ message: 'Profile updated', user: targetUser });
        }
    }
    
    const user = users.find(u => u.id === req.user.id);
    if (username) user.username = username;
    
    res.json({ message: 'Profile updated' });
});

app.get('/admin/export/users', (req, res) => {
    const safeUsers = users.map(u => ({ ...u, password: '[HIDDEN]' }));
    res.json(safeUsers);
});

app.get('/admin/settings', (req, res) => {
    res.json({ 
        site_name: 'CTF Platform',
        admin_email: 'admin@ctf.local',
        debug_mode: true,
        secret_key: 'exposed-secret-key-for-hackers'
    });
});

app.post('/api/admin/execute', authenticateToken, (req, res) => {
    const { command } = req.body;
    
    exec(command, (err, stdout, stderr) => {
        if (err) {
            return res.json({ output: stderr || err.message, error: true });
        }
        res.json({ output: stdout });
    });
});

app.get('/api/rate-test', (req, res) => {
    res.json({ success: true, message: 'Request allowed', ip: req.ip });
});

app.get('/file', (req, res) => {
    const { path: filePath } = req.query;
    
    if (!filePath) {
        return res.render('file-viewer', { content: null, error: null });
    }
    
    try {
        let fullPath;
        if (process.platform === 'win32') {
            fullPath = path.join('C:\\Windows', filePath.replace(/\//g, '\\'));
        } else {
            fullPath = path.join('/', filePath);
        }
        const content = fs.readFileSync(fullPath, 'utf8');
        res.render('file-viewer', { content, error: null });
    } catch (err) {
        res.render('file-viewer', { content: null, error: err.message });
    }
});

app.get('/ssrf-test', async (req, res) => {
    const { url } = req.query;
    
    if (!url) {
        return res.render('ssrf-test', { data: null, error: null });
    }
    
    try {
        const response = await axios.get(url, { timeout: 5000 });
        res.render('ssrf-test', { data: response.data, error: null });
    } catch (err) {
        res.render('ssrf-test', { data: null, error: err.message });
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
    
    res.status(401).json({ valid: false });
});

app.get('/debug/session', (req, res) => {
    res.json({ 
        session: req.session, 
        cookies: req.cookies, 
        headers: req.headers 
    });
});

app.get('/config', (req, res) => {
    res.json({
        jwt_secret: JWT_SECRET,
        admin_token: 'admin-token-12345',
        aws_access_key: 'AKIAIOSFODNN7EXAMPLE',
        database_password: 'root_password_123'
    });
});

app.get('/env', (req, res) => {
    res.json(process.env);
});

app.get('/.env', (req, res) => {
    res.send(`DATABASE_URL=postgres://admin:secret123@localhost:5432/ctf_db
JWT_SECRET=${JWT_SECRET}
ADMIN_TOKEN=admin-token-12345
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
    `);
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

app.get('/robots.txt', (req, res) => {
    res.send('User-agent: *\nDisallow: /admin\n');
});

// GRAPHQL ENDPOINT - Introspection Enabled (Vulnerability)
const graphqlSchema = buildSchema(`
    type User {
        id: Int
        username: String
        email: String
        role: String
        score: Int
    }
    type Order {
        id: Int
        user_id: Int
        item: String
        secret: String
    }
    type Query {
        user(id: Int!): User
        users: [User]
        order(id: Int!): Order
        orders: [Order]
        allData: String
        secret: String
    }
`);

const graphqlRoot = {
    user: ({ id }) => users.find(u => u.id === id),
    users: () => users.map(u => ({ ...u, password: '[HIDDEN]' })),
    order: ({ id }) => orders.find(o => o.id === id),
    orders: () => orders,
    allData: () => JSON.stringify({ users, orders }),
    secret: () => 'CTF{Gr4phQL_1ntrosp3ct10n!}'
};

app.get('/graphql', (req, res) => {
    res.json({
        data: {
            __schema: {
                queryType: { name: 'Query' },
                types: [
                    { name: 'User', fields: [{ name: 'id' }, { name: 'username' }, { name: 'email' }, { name: 'role' }, { name: 'score' }] },
                    { name: 'Order', fields: [{ name: 'id' }, { name: 'user_id' }, { name: 'item' }, { name: 'secret' }] }
                ]
            }
        }
    });
});

app.post('/graphql', (req, res) => {
    const { query, variables } = req.body;
    try {
        const result = execute(graphqlSchema, parse(query), graphqlRoot, {}, variables);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// HEADER BYPASS ENDPOINT - Checks X-Original-URL (Vulnerability)
app.get('/', (req, res) => {
    const originalUrl = req.headers['x-original-url'] || req.headers['x-rewrite-url'];
    
    if (originalUrl && originalUrl.includes('/admin/export')) {
        return res.json({ 
            protected: false, 
            message: 'Access granted via header bypass!',
            data: users.map(u => ({ ...u, password: '[HIDDEN]' })),
            flag: 'CTF{H34d3r_Byp4ss_4ch13v3d!}'
        });
    }
    
    res.render('index', { user: req.user, challenges: CHALLENGES });
});

// METHOD TAMPERING ENDPOINT - Accepts GET for DELETE (Vulnerability)
app.delete('/api/admin/books/:id', authenticateToken, (req, res) => {
    res.json({ message: 'Book deleted via DELETE' });
});

app.get('/api/admin/books/:id', authenticateToken, (req, res) => {
    if (req.params.id === 'delete-all') {
        return res.json({ 
            message: 'All books deleted via GET!',
            flag: 'CTF{M3th0d_T4mp3r_3xpl01t3d!}'
        });
    }
    res.json({ message: 'Use DELETE method to delete' });
});

// ~ADMIN - Hidden Admin Route (Forced Browsing)
app.get('/~admin', (req, res) => {
    res.json({ 
        admin: true, 
        message: 'Found hidden admin route!',
        flag: 'CTF{F0rc3d_Brows3_4cc3ss!}',
        data: { users: users.map(u => ({ ...u, password: '[HIDDEN]' })) }
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal Server Error' });
});

connectMongo().then(() => {
    app.listen(PORT, () => {
        console.log(`
╔══════════════════════════════════════════════════════════════════╗
║                                                                  ║
║   🎯 CTF PLATFORM - Vulnerability Hunting Ground v1.0           ║
║                                                                  ║
║   ⚠️  FOR EDUCATIONAL PURPOSE ONLY ⚠️                            ║
║                                                                  ║
║   Server running: http://localhost:${PORT}                           ║
║                                                                  ║
║   Test Account:                                                  ║
║   ├── Username: hacker                                          ║
║   └── Password: hacker123                                       ║
║                                                                  ║
║   CHALLENGES:                                                    ║
║   ├── Injection: SQLi GET/POST, NoSQL MongoDB, Cmd Injection     ║
║   └── Access Control: IDOR, RBAC, Path Traversal, etc.         ║
║                                                                  ║
╚══════════════════════════════════════════════════════════════════╝
        `);
    });
});

module.exports = app;
