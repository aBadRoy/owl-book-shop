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
        ['score-manipulation', 'Manipulate your score', 20, 'Injection', 'Change your score via API manipulation'],
        ['admin-registration', 'Register as administrator', 30, 'Broken Access Control', 'Find a way to register with admin role'],
        ['sql-injection-search', 'SQL Injection in Search', 40, 'Injection', 'Exploit SQL injection vulnerability in search'],
        ['sql-injection-login', 'SQL Injection in Login', 40, 'Injection', 'Bypass authentication using SQL injection'],
        ['stored-xss', 'Stored XSS in Reviews', 30, 'XSS', 'Execute JavaScript via book review'],
        ['reflected-xss', 'Reflected XSS', 25, 'XSS', 'Execute JavaScript via search parameter'],
        ['idor-profile', 'IDOR - Profile Edit', 20, 'Broken Access Control', 'Edit another user\'s profile'],
        ['idor-order', 'IDOR - View Orders', 25, 'Broken Access Control', 'View another user\'s orders'],
        ['weak-jwt', 'Weak JWT Secret', 35, 'Authentication', 'Crack the JWT secret key'],
        ['ssrf', 'Server-Side Request Forgery', 40, 'SSRF', 'Access internal services via image URL'],
        ['command-injection', 'Command Injection', 50, 'Injection', 'Execute system commands via admin panel'],
        ['xxe', 'XML External Entity', 45, 'XXE', 'Exploit XXE vulnerability'],
        ['admin-panel', 'Hidden Admin Panel', 15, 'Broken Access Control', 'Find and access the hidden admin panel'],
        ['scoreboard', 'Access Scoreboard', 10, 'Broken Access Control', 'Find the scoreboard page'],
        ['forgotten-backup', 'Forgotten Backup File', 20, 'Security Misconfiguration', 'Find exposed backup files']
    ];

    const stmt = db.prepare(`INSERT INTO challenges (name, description, points, category, hint) VALUES (?, ?, ?, ?, ?)`);
    
    challenges.forEach(ch => {
        stmt.run(ch);
    });
    
    stmt.finalize();
    console.log('Challenges seeded successfully');
}

module.exports = { db, initializeDatabase };
