const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const db = new sqlite3.Database('./owlbookshop.db');

function initializeDatabase() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                name TEXT NOT NULL,
                role TEXT DEFAULT 'user',
                score INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                deleted_flag INTEGER DEFAULT 0
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS books (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                author TEXT NOT NULL,
                isbn TEXT,
                description TEXT,
                price REAL NOT NULL,
                stock INTEGER DEFAULT 0,
                category TEXT,
                image_url TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                book_id INTEGER,
                user_id INTEGER,
                rating INTEGER,
                comment TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (book_id) REFERENCES books(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                total REAL,
                status TEXT DEFAULT 'pending',
                shipping_address TEXT,
                payment_method TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER,
                book_id INTEGER,
                quantity INTEGER,
                price REAL,
                FOREIGN KEY (order_id) REFERENCES orders(id),
                FOREIGN KEY (book_id) REFERENCES books(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS cart (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                book_id INTEGER,
                quantity INTEGER DEFAULT 1,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (book_id) REFERENCES books(id)
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS challenges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                points INTEGER DEFAULT 10,
                category TEXT,
                solved_by TEXT,
                hint TEXT
            )`);

            db.run(`CREATE TABLE IF NOT EXISTS logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event TEXT,
                user_id INTEGER,
                details TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )`);

            const adminPassword = crypto.createHash('md5').update('admin123').digest('hex');
            
            db.get("SELECT id FROM users WHERE email = ?", ['admin@owlbookshop.com'], (err, row) => {
                if (!row) {
                    db.run(`INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)`,
                        ['admin@owlbookshop.com', adminPassword, 'Administrator', 'admin']);
                    console.log('Admin user created: admin@owlbookshop.com / admin123');
                }
            });

            db.get("SELECT COUNT(*) as count FROM books", (err, row) => {
                if (row.count === 0) {
                    seedBooks();
                }
            });

            db.get("SELECT COUNT(*) as count FROM challenges", (err, row) => {
                if (row.count === 0) {
                    seedChallenges();
                }
            });

            resolve();
        });
    });
}

function seedBooks() {
    const books = [
        ['The Great Hacking Handbook', 'John Smith', '978-0-13-468599-1', 
         'A comprehensive guide to ethical hacking and penetration testing.', 49.99, 50, 'Security', 'https://via.placeholder.com/200x300/1a1a2e/ffffff?text=Hacking+Handbook'],
        
        ['Web Security Fundamentals', 'Sarah Johnson', '978-1-4919-5576-9',
         'Learn the basics of web application security and OWASP Top 10.', 39.99, 35, 'Security', 'https://via.placeholder.com/200x300/16213e/ffffff?text=Web+Security'],
        
        ['Python for Cybersecurity', 'Mike Davis', '978-1-59327-895-8',
         'Automate security tasks with Python programming.', 54.99, 40, 'Programming', 'https://via.placeholder.com/200x300/0f3460/ffffff?text=Python+Security'],
        
        ['Network Defense Essentials', 'Lisa Wang', '978-1-119-70548-6',
         'Essential concepts for defending network infrastructure.', 44.99, 30, 'Networking', 'https://via.placeholder.com/200x300/533483/ffffff?text=Network+Defense'],
        
        ['The Art of Exploitation', 'Robert Chen', '978-1-59327-144-2',
         'Understanding how attackers think and operate.', 59.99, 25, 'Hacking', 'https://via.placeholder.com/200x300/1a1a2e/ffffff?text=Art+of+Exploitation'],
        
        ['Secure Coding Practices', 'Emily Brown', '978-0-13-685810-0',
         'Write secure code from the start.', 34.99, 45, 'Programming', 'https://via.placeholder.com/200x300/16213e/ffffff?text=Secure+Coding'],
        
        ['Penetration Testing Guide', 'David Lee', '978-1-119-69467-5',
         'Complete guide to penetration testing methodologies.', 64.99, 20, 'Security', 'https://via.placeholder.com/200x300/0f3460/ffffff?text=Pen+Testing'],
        
        ['Cloud Security Handbook', 'Jennifer Taylor', '978-1-119-82176-5',
         'Securing cloud infrastructure and services.', 55.99, 35, 'Cloud', 'https://via.placeholder.com/200x300/533483/ffffff?text=Cloud+Security'],
        
        ['Malware Analysis Mastery', 'Chris Martin', '978-1-59327-852-1',
         'Learn to analyze and reverse engineer malware.', 69.99, 15, 'Malware', 'https://via.placeholder.com/200x300/1a1a2e/ffffff?text=Malware+Analysis'],
        
        ['Cryptography Demystified', 'Amanda White', '978-0-07-158899-8',
         'Understanding encryption and cryptographic systems.', 45.99, 40, 'Cryptography', 'https://via.placeholder.com/200x300/16213e/ffffff?text=Cryptography'],
        
        ['Social Engineering Tactics', 'Kevin Harris', '978-0-07-177626-5',
         'The art of manipulating people to reveal secrets.', 29.99, 50, 'Social Engineering', 'https://via.placeholder.com/200x300/0f3460/ffffff?text=Social+Engineering'],
        
        ['CTF Write-ups Collection', 'Team Owl', '978-0-000000000-0',
         'Solutions to common Capture The Flag challenges.', 24.99, 100, 'CTF', 'https://via.placeholder.com/200x300/533483/ffffff?text=CTF+Writeups']
    ];

    const stmt = db.prepare(`INSERT INTO books (title, author, isbn, description, price, stock, category, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    
    books.forEach(book => {
        stmt.run(book);
    });
    
    stmt.finalize();
    console.log('Sample books seeded successfully');
}

function seedChallenges() {
    const challenges = [
        { name: 'SQLi GET', description: 'SQL Injection in GET search', points: 20, category: 'Injection', hint: 'Check the search parameter in URL...' },
        { name: 'SQLi POST', description: 'SQL Injection in POST search', points: 25, category: 'Injection', hint: 'The search form might send POST requests...' },
        { name: 'NoSQLi MongoDB', description: 'NoSQL Injection (MongoDB-style)', points: 30, category: 'Injection', hint: 'Try the alternative login endpoint...' },
        { name: 'Cmd Injection Linux', description: 'Command Injection (Linux)', points: 40, category: 'Injection', hint: 'The ping feature might be vulnerable...' },
        { name: 'Cmd Injection Windows', description: 'Command Injection (Windows)', points: 40, category: 'Injection', hint: 'Windows commands work too...' },
        { name: 'IDOR User Data', description: 'IDOR - Access other users data', points: 25, category: 'Access Control', hint: 'Can you access another users data by changing the ID?' },
        { name: 'IDOR Orders', description: 'IDOR - View other users orders', points: 25, category: 'Access Control', hint: 'View all orders by manipulating user_id...' },
        { name: 'Vertical RBAC', description: 'Vertical Privilege Escalation', points: 35, category: 'Access Control', hint: 'Escalate from user to admin...' },
        { name: 'Horizontal RBAC', description: 'Horizontal Access Control', points: 30, category: 'Access Control', hint: 'Access another regular user data...' },
        { name: 'Path Traversal', description: 'Path Traversal vulnerability', points: 30, category: 'Access Control', hint: 'The file parameter might allow directory traversal...' },
        { name: 'Path Traversal 2', description: 'Path Traversal via download', points: 35, category: 'Access Control', hint: 'The download endpoint is also vulnerable...' },
        { name: 'Rate Limit Bypass', description: 'Rate Limiting bypass', points: 20, category: 'Access Control', hint: 'Headers can help bypass rate limits...' },
        { name: 'Host Header Attack', description: 'Host Header Injection', points: 25, category: 'Access Control', hint: 'Manipulate the Host header...' },
        { name: 'GraphQL Introspection', description: 'GraphQL Schema Disclosure', points: 15, category: 'GraphQL', hint: 'Query the schema...' },
        { name: 'GraphQL Query', description: 'GraphQL Data Extraction', points: 35, category: 'GraphQL', hint: 'Query all data via GraphQL...' },
        { name: 'Missing Auth', description: 'Missing Function Level Access Control', points: 20, category: 'Access Control', hint: 'Some endpoints should require auth...' },
        { name: 'Mass Assignment', description: 'Mass Assignment vulnerability', points: 30, category: 'Access Control', hint: 'Can you set admin role during registration?' },
        { name: 'Weak JWT', description: 'Weak JWT Implementation', points: 35, category: 'Authentication', hint: 'The JWT secret might be guessable...' },
        { name: 'Admin Shell', description: 'Command Injection via Admin', points: 50, category: 'Injection', hint: 'Admin shell access endpoint...' },
        { name: 'SSRF', description: 'Server-Side Request Forgery', points: 40, category: 'Injection', hint: 'Webhook callback URL might be exploitable...' },
        { name: 'Referrer Bypass', description: 'Referer-based access bypass', points: 20, category: 'Access Control', hint: 'Try spoofing the referer header...' },
        { name: 'Cloud ACL', description: 'Cloud ACL Misconfiguration', points: 30, category: 'Access Control', hint: 'Cloud access control might be bypassable...' },
        { name: 'Insecure Direct Object Ref', description: 'IDOR in profile', points: 25, category: 'Access Control', hint: 'Direct reference to user objects...' },
        { name: 'Excessive Privileges', description: 'Excessive Privileges', points: 35, category: 'Access Control', hint: 'Admin endpoint accessible to users...' },
        { name: 'Method Tampering', description: 'HTTP Method Tampering', points: 20, category: 'Access Control', hint: 'Try changing the HTTP method...' },
        { name: 'Forced Browsing', description: 'Forced Browsing', points: 25, category: 'Access Control', hint: 'Direct access to hidden endpoints...' }
    ];

    const stmt = db.prepare(`INSERT INTO challenges (name, description, points, category, hint) VALUES (?, ?, ?, ?, ?)`);
    
    challenges.forEach(ch => {
        stmt.run([ch.name, ch.description, ch.points, ch.category, ch.hint]);
    });
    
    stmt.finalize();
    console.log('Challenges seeded successfully');
}

module.exports = { db, initializeDatabase };
