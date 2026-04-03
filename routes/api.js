const express = require('express');
const router = express.Router();
const { db } = require('../database');
const { authenticateToken, optionalAuth, requireAdmin, JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { exec } = require('child_process');
const multer = require('multer');
const xml2js = require('xml2js');
const { graphql, buildSchema, parse, validate, execute, subscribe } = require('graphql');

const upload = multer({ storage: multer.memoryStorage() });

const users = [
    { id: 1, username: 'admin', email: 'admin@owl-shop.local', password: 'admin123', role: 'admin', score: 1000 },
    { id: 2, username: 'superadmin', email: 'super@owl-shop.local', password: 'super123', role: 'superadmin', score: 2000 },
    { id: 3, username: 'john_doe', email: 'john@example.com', password: 'user123', role: 'user', score: 500 },
    { id: 4, username: 'jane_smith', email: 'jane@example.com', password: 'user123', role: 'user', score: 300 },
    { id: 5, username: 'bob_wilson', email: 'bob@example.com', password: 'user123', role: 'user', score: 150 }
];

const orders = [
    { id: 1, user_id: 1, book_id: 1, total: 29.99, status: 'delivered', shipping_address: '123 Admin St', created_at: new Date() },
    { id: 2, user_id: 2, book_id: 2, total: 39.98, status: 'shipped', shipping_address: '456 Super Ave', created_at: new Date() },
    { id: 3, user_id: 3, book_id: 3, total: 19.99, status: 'processing', shipping_address: '789 User Ln', created_at: new Date() },
    { id: 4, user_id: 4, book_id: 4, total: 15.99, status: 'pending', shipping_address: '321 Jane Rd', created_at: new Date() },
    { id: 5, user_id: 5, book_id: 5, total: 49.99, status: 'delivered', shipping_address: '654 Bob Blvd', created_at: new Date() }
];

const books = [
    { id: 1, title: 'The Hacking Exposed', author: 'Stuart McClure', price: 59.99, stock: 10 },
    { id: 2, title: 'Web Application Hackers Handbook', author: 'Dafydd Stuttard', price: 49.99, stock: 15 },
    { id: 3, title: 'The Web Application Hackers Handbook 2', author: 'Dafydd Stuttard', price: 54.99, stock: 12 },
    { id: 4, title: 'OWASP Testing Guide', author: 'OWASP Team', price: 0, stock: 100 },
    { id: 5, title: 'Metasploit: The Penetration Testers Guide', author: 'David Kennedy', price: 44.99, stock: 8 }
];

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
        total: Float
        status: String
        shipping_address: String
    }
    
    type Book {
        id: Int
        title: String
        author: String
        price: Float
    }
    
    type Query {
        user(id: Int!): User
        users: [User]
        order(id: Int!): Order
        orders: [Order]
        book(id: Int!): Book
        books: [Book]
        allData: String
    }
    
    type Mutation {
        updateUser(id: Int!, role: String, score: Int): User
        deleteUser(id: Int!): String
    }
`);

const rootValue = {
    user: ({ id }) => users.find(u => u.id === id),
    users: () => users,
    order: ({ id }) => orders.find(o => o.id === id),
    orders: () => orders,
    book: ({ id }) => books.find(b => b.id === id),
    books: () => books,
    allData: () => JSON.stringify({ users, orders, books }),
    updateUser: ({ id, role, score }) => {
        const user = users.find(u => u.id === id);
        if (user) {
            if (role) user.role = role;
            if (score) user.score = score;
        }
        return user;
    },
    deleteUser: ({ id }) => {
        const index = users.findIndex(u => u.id === id);
        if (index !== -1) {
            users.splice(index, 1);
            return `User ${id} deleted`;
        }
        return `User ${id} not found`;
    }
};

router.get('/books', optionalAuth, (req, res) => {
    let query = 'SELECT * FROM books';
    const params = [];
    
    if (req.query.category) {
        query += ' WHERE category = ?';
        params.push(req.query.category);
    }
    
    db.all(query, params, (err, books) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(books);
    });
});

router.get('/books/search', (req, res) => {
    const searchTerm = req.query.q || '';
    const query = `SELECT * FROM books WHERE title LIKE '%${searchTerm}%' OR author LIKE '%${searchTerm}%' OR isbn LIKE '%${searchTerm}%' OR description LIKE '%${searchTerm}%'`;
    
    db.all(query, (err, books) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(books);
    });
});

router.post('/books/search', (req, res) => {
    const searchTerm = req.body.q || req.body.search || '';
    const query = `SELECT * FROM books WHERE title LIKE '%${searchTerm}%' OR author LIKE '%${searchTerm}%' OR isbn LIKE '%${searchTerm}%' OR description LIKE '%${searchTerm}%'`;
    
    db.all(query, (err, books) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(books);
    });
});

router.get('/books/:id', optionalAuth, (req, res) => {
    db.get('SELECT * FROM books WHERE id = ?', [req.params.id], (err, book) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        if (!book) {
            return res.status(404).json({ error: 'Book not found' });
        }
        
        db.all('SELECT r.*, u.name as user_name FROM reviews r LEFT JOIN users u ON r.user_id = u.id WHERE r.book_id = ?', [req.params.id], (err, reviews) => {
            book.reviews = reviews || [];
            res.json(book);
        });
    });
});

router.post('/register', (req, res) => {
    const { email, password, name, role } = req.body;
    
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    db.get('SELECT id FROM users WHERE email = ?', [email], (err, existing) => {
        if (existing) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const hashedPassword = crypto.createHash('md5').update(password).digest('hex');
        
        db.run('INSERT INTO users (email, password, name, role) VALUES (?, ?, ?, ?)',
            [email, hashedPassword, name, role || 'user'],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                
                const token = jwt.sign(
                    { id: this.lastID, email, name, role: role || 'user' },
                    JWT_SECRET,
                    { expiresIn: '7d' }
                );
                
                res.cookie('token', token, { httpOnly: true });
                res.json({
                    message: 'Registration successful',
                    user: { id: this.lastID, email, name, role: role || 'user' },
                    token
                });
            }
        );
    });
});

router.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    const query = `SELECT * FROM users WHERE email = '${email}' AND password = '${crypto.createHash('md5').update(password).digest('hex')}'`;
    
    db.get(query, (err, user) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
            { id: user.id, email: user.email, name: user.name, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.cookie('token', token, { httpOnly: true });
        res.json({
            message: 'Login successful',
            user: { id: user.id, email: user.email, name: user.name, role: user.role },
            token
        });
    });
});

router.get('/profile', authenticateToken, (req, res) => {
    db.get('SELECT id, email, name, role, score, created_at FROM users WHERE id = ?', [req.user.id], (err, user) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(user);
    });
});

router.put('/profile', authenticateToken, (req, res) => {
    const { name, email, password, userId, role, score, isAdmin, permissions } = req.body;
    const targetUserId = userId || req.user.id;
    
    let query = 'UPDATE users SET ';
    const params = [];
    const updates = [];
    
    if (name) {
        updates.push('name = ?');
        params.push(name);
    }
    if (email) {
        updates.push('email = ?');
        params.push(email);
    }
    if (password) {
        updates.push('password = ?');
        params.push(crypto.createHash('md5').update(password).digest('hex'));
    }
    if (role) {
        updates.push('role = ?');
        params.push(role);
    }
    if (score !== undefined) {
        updates.push('score = ?');
        params.push(score);
    }
    if (isAdmin !== undefined) {
        updates.push('role = ?');
        params.push(isAdmin ? 'admin' : 'user');
    }
    if (permissions) {
        updates.push('permissions = ?');
        params.push(JSON.stringify(permissions));
    }
    
    if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
    }
    
    query += updates.join(', ') + ' WHERE id = ?';
    params.push(targetUserId);
    
    db.run(query, params, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Profile updated successfully', updatedFields: Object.keys(req.body) });
    });
});

router.get('/cart', authenticateToken, (req, res) => {
    db.all(`
        SELECT c.id, c.quantity, b.id as book_id, b.title, b.author, b.price, b.image_url
        FROM cart c
        JOIN books b ON c.book_id = b.id
        WHERE c.user_id = ?
    `, [req.user.id], (err, items) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        res.json({ items, total });
    });
});

router.post('/cart', authenticateToken, (req, res) => {
    const { bookId, quantity = 1 } = req.body;
    
    db.get('SELECT * FROM books WHERE id = ?', [bookId], (err, book) => {
        if (err || !book) {
            return res.status(404).json({ error: 'Book not found' });
        }
        
        db.get('SELECT * FROM cart WHERE user_id = ? AND book_id = ?', [req.user.id, bookId], (err, existing) => {
            if (existing) {
                db.run('UPDATE cart SET quantity = quantity + ? WHERE id = ?', [quantity, existing.id], (err) => {
                    res.json({ message: 'Cart updated' });
                });
            } else {
                db.run('INSERT INTO cart (user_id, book_id, quantity) VALUES (?, ?, ?)', 
                    [req.user.id, bookId, quantity], (err) => {
                    res.json({ message: 'Added to cart' });
                });
            }
        });
    });
});

router.delete('/cart/:id', authenticateToken, (req, res) => {
    db.run('DELETE FROM cart WHERE id = ? AND user_id = ?', [req.params.id, req.user.id], (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Item removed from cart' });
    });
});

router.post('/checkout', authenticateToken, (req, res) => {
    const { shippingAddress, paymentMethod } = req.body;
    
    db.all(`
        SELECT c.*, b.price, b.stock
        FROM cart c
        JOIN books b ON c.book_id = b.id
        WHERE c.user_id = ?
    `, [req.user.id], (err, cartItems) => {
        if (err || cartItems.length === 0) {
            return res.status(400).json({ error: 'Cart is empty' });
        }
        
        const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        db.run('INSERT INTO orders (user_id, total, shipping_address, payment_method, status) VALUES (?, ?, ?, ?, ?)',
            [req.user.id, total, shippingAddress || 'Default Address', paymentMethod || 'COD', 'processing'],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                
                const orderId = this.lastID;
                
                cartItems.forEach(item => {
                    db.run('INSERT INTO order_items (order_id, book_id, quantity, price) VALUES (?, ?, ?, ?)',
                        [orderId, item.book_id, item.quantity, item.price]);
                    db.run('UPDATE books SET stock = stock - ? WHERE id = ?', [item.quantity, item.book_id]);
                });
                
                db.run('DELETE FROM cart WHERE user_id = ?', [req.user.id]);
                
                res.json({ message: 'Order placed successfully', orderId });
            }
        );
    });
});

router.get('/orders', authenticateToken, (req, res) => {
    db.all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [req.user.id], (err, orders) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        const ordersWithItems = [];
        let completed = 0;
        
        if (orders.length === 0) {
            return res.json([]);
        }
        
        orders.forEach((order, index) => {
            db.all('SELECT oi.*, b.title FROM order_items oi JOIN books b ON oi.book_id = b.id WHERE oi.order_id = ?', [order.id], (err, items) => {
                order.items = items;
                ordersWithItems.push(order);
                completed++;
                
                if (completed === orders.length) {
                    res.json(ordersWithItems);
                }
            });
        });
    });
});

router.get('/orders/:id', authenticateToken, (req, res) => {
    db.get('SELECT * FROM orders WHERE id = ?', [req.params.id], (err, order) => {
        if (err || !order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        
        db.all('SELECT oi.*, b.title, b.image_url FROM order_items oi JOIN books b ON oi.book_id = b.id WHERE oi.order_id = ?', [order.id], (err, items) => {
            order.items = items;
            res.json(order);
        });
    });
});

router.get('/track/:id', (req, res) => {
    db.get('SELECT * FROM orders WHERE id = ?', [req.params.id], (err, order) => {
        if (err || !order) {
            return res.status(404).json({ error: 'Order not found' });
        }
        res.json(order);
    });
});

router.post('/reviews', authenticateToken, (req, res) => {
    const { bookId, rating, comment } = req.body;
    
    if (!bookId || !rating) {
        return res.status(400).json({ error: 'Book ID and rating are required' });
    }
    
    db.run('INSERT INTO reviews (book_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
        [bookId, req.user.id, rating, comment || ''],
        function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Review added', reviewId: this.lastID });
        }
    );
});

router.get('/categories', (req, res) => {
    db.all('SELECT DISTINCT category FROM books WHERE category IS NOT NULL', (err, categories) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(categories.map(c => c.category));
    });
});

router.get('/user/:id', authenticateToken, (req, res) => {
    db.get('SELECT id, email, name, role, score, created_at FROM users WHERE id = ?', [req.params.id], (err, user) => {
        if (err || !user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
    });
});

router.put('/score', authenticateToken, (req, res) => {
    const { score } = req.body;
    
    if (typeof score !== 'number') {
        return res.status(400).json({ error: 'Invalid score' });
    }
    
    db.run('UPDATE users SET score = ? WHERE id = ?', [score, req.user.id], (err) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Score updated' });
    });
});

router.get('/scoreboard', authenticateToken, (req, res) => {
    db.all('SELECT id, name, score, role FROM users WHERE role = ? ORDER BY score DESC LIMIT 10', ['user'], (err, users) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(users);
    });
});

router.get('/admin/users', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    db.all('SELECT id, email, name, role, score, created_at FROM users', (err, users) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(users);
    });
});

router.get('/admin/books', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    db.all('SELECT * FROM books', (err, books) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(books);
    });
});

router.post('/admin/books', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { title, author, isbn, description, price, stock, category, imageUrl } = req.body;
    
    db.run(`
        INSERT INTO books (title, author, isbn, description, price, stock, category, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [title, author, isbn, description, price, stock, category, imageUrl], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Book added', id: this.lastID });
    });
});

router.put('/admin/books/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { title, author, isbn, description, price, stock, category, imageUrl } = req.body;
    
    db.run(`
        UPDATE books SET title = ?, author = ?, isbn = ?, description = ?, price = ?, stock = ?, category = ?, image_url = ?
        WHERE id = ?
    `, [title, author, isbn, description, price, stock, category, imageUrl, req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Book updated' });
    });
});

router.delete('/admin/books/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    db.run('DELETE FROM books WHERE id = ?', [req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Book deleted' });
    });
});

router.get('/admin/orders', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    db.all(`
        SELECT o.*, u.name as user_name, u.email as user_email
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
    `, (err, orders) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        const ordersWithItems = [];
        let completed = 0;
        
        if (orders.length === 0) {
            return res.json([]);
        }
        
        orders.forEach((order) => {
            db.all('SELECT oi.*, b.title FROM order_items oi JOIN books b ON oi.book_id = b.id WHERE oi.order_id = ?', [order.id], (err, items) => {
                order.items = items;
                ordersWithItems.push(order);
                completed++;
                
                if (completed === orders.length) {
                    res.json(ordersWithItems);
                }
            });
        });
    });
});

router.put('/admin/orders/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { status } = req.body;
    
    db.run('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id], function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Order status updated' });
    });
});

router.post('/admin/execute', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { command } = req.body;
    
    exec(command, (error, stdout, stderr) => {
        if (error) {
            return res.json({ output: stderr || error.message });
        }
        res.json({ output: stdout });
    });
});

router.post('/api/Feed%26zost.xml', upload.single('xml'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No XML file uploaded' });
    }
    
    xml2js.parseString(req.file.buffer.toString(), { explicitArray: false }, (err, result) => {
        if (err) {
            return res.json({ message: 'XML parsed', data: req.file.buffer.toString() });
        }
        res.json({ message: 'XML processed', data: result });
    });
});

router.get('/dataerasure', (req, res) => {
    res.send(`
        <html>
            <body>
                <h1>Data Erasure Request</h1>
                <p>To delete your account, please POST to this endpoint with your authentication token.</p>
            </body>
        </html>
    `);
});

router.get('/robots.txt', (req, res) => {
    res.send('User-agent: *\nDisallow: /admin.html\nDisallow: /api/admin\n');
});

router.get('/backup.sql', (req, res) => {
    res.send('-- Database backup file\n-- This is a sample backup\n');
});

router.get('/~admin', (req, res) => {
    res.redirect('/admin.html');
});

router.get('/graphql', (req, res) => {
    const { introspectionQuery } = req.query;
    if (introspectionQuery || req.headers['x-graphql-introspect']) {
        graphql(graphqlSchema, introspectionQuery || '{ __schema { types { name } } }').then(result => res.json(result));
    } else {
        res.json({
            data: {
                __schema: {
                    queryType: { name: 'Query' },
                    mutationType: { name: 'Mutation' },
                    types: [
                        { name: 'User', fields: [{ name: 'id' }, { name: 'username' }, { name: 'email' }, { name: 'role' }, { name: 'score' }] },
                        { name: 'Order', fields: [{ name: 'id' }, { name: 'user_id' }, { name: 'total' }, { name: 'status' }, { name: 'shipping_address' }] },
                        { name: 'Book', fields: [{ name: 'id' }, { name: 'title' }, { name: 'author' }, { name: 'price' }] }
                    ]
                }
            }
        });
    }
});

router.post('/graphql', (req, res) => {
    const { query, variables } = req.body;
    
    try {
        const result = execute(graphqlSchema, parse(query), rootValue, {}, variables);
        res.json(result);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

router.post('/mongo/login', (req, res) => {
    const { email, password } = req.body;
    
    const query = { email: email, password: password };
    
    const fakeMongoResult = users.find(u => 
        u.email === email && u.password === password
    );
    
    if (fakeMongoResult) {
        const token = jwt.sign(
            { id: fakeMongoResult.id, email: fakeMongoResult.email, name: fakeMongoResult.username, role: fakeMongoResult.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        res.json({ success: true, token, user: fakeMongoResult });
    } else {
        res.status(401).json({ error: 'Invalid credentials' });
    }
});

router.get('/file', (req, res) => {
    const file = req.query.file || 'readme.txt';
    const path = require('path');
    const fs = require('fs');
    
    const safePath = path.join(__dirname, '../public', file);
    
    fs.readFile(safePath, 'utf8', (err, data) => {
        if (err) {
            return res.status(404).json({ error: 'File not found' });
        }
        res.json({ content: data });
    });
});

router.get('/download', (req, res) => {
    const file = req.query.filename || 'readme.txt';
    const path = require('path');
    const fs = require('fs');
    
    const baseDir = path.join(__dirname, '../');
    const filePath = path.join(baseDir, file);
    
    if (filePath.startsWith(baseDir)) {
        fs.readFile(filePath, 'utf8', (err, data) => {
            if (err) {
                return res.status(404).json({ error: 'File not found' });
            }
            res.json({ content: data });
        });
    } else {
        res.status(403).json({ error: 'Access denied' });
    }
});

router.get('/debug', (req, res) => {
    res.json({ message: 'API is working', routes: 'loaded' });
});

router.post('/ping', (req, res) => {
    const { host } = req.body;
    
    if (!host) {
        return res.status(400).json({ error: 'Host parameter required' });
    }
    
    exec(`ping -n 1 ${host}`, (error, stdout, stderr) => {
        if (error) {
            return res.json({ output: stderr || error.message });
        }
        res.json({ output: stdout });
    });
});

router.post('/admin/shell', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    
    const { cmd } = req.body;
    
    exec(cmd, (error, stdout, stderr) => {
        if (error) {
            return res.json({ output: stderr || error.message, error: true });
        }
        res.json({ output: stdout, error: false });
    });
});

router.post('/test-ip', (req, res) => {
    const { ip, domain } = req.body;
    
    exec(`nslookup ${ip || domain || 'localhost'}`, (error, stdout, stderr) => {
        if (error) {
            return res.json({ result: stderr || error.message });
        }
        res.json({ result: stdout });
    });
});

router.get('/users/list', (req, res) => {
    const userId = req.query.id;
    
    if (userId) {
        const user = users.find(u => u.id === parseInt(userId));
        if (user) {
            return res.json(user);
        }
    }
    
    res.json(users);
});

router.get('/orders/all', authenticateToken, (req, res) => {
    const targetUserId = req.query.user_id;
    
    if (targetUserId) {
        const order = orders.filter(o => o.user_id === parseInt(targetUserId));
        return res.json(order);
    }
    
    res.json(orders);
});

router.get('/admin/all-users', authenticateToken, (req, res) => {
    const requestedId = req.query.view_as;
    
    if (requestedId && parseInt(requestedId) !== req.user.id) {
        const user = users.find(u => u.id === parseInt(requestedId));
        if (user) {
            return res.json({ user, hint: 'You accessed another user!' });
        }
    }
    
    const currentUser = users.find(u => u.id === req.user.id);
    res.json(currentUser);
});

let rateLimitStore = {};
router.post('/rate-test', (req, res) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!rateLimitStore[ip]) {
        rateLimitStore[ip] = { count: 0, resetTime: now + 60000 };
    }
    
    if (now > rateLimitStore[ip].resetTime) {
        rateLimitStore[ip] = { count: 0, resetTime: now + 60000 };
    }
    
    rateLimitStore[ip].count++;
    
    if (rateLimitStore[ip].count > 10) {
        return res.status(429).json({ error: 'Rate limit exceeded', hint: 'Try using X-Forwarded-For header' });
    }
    
    res.json({ message: 'Request accepted', count: rateLimitStore[ip].count });
});

router.post('/webhook', (req, res) => {
    const { callback_url, data } = req.body;
    
    if (callback_url) {
        res.json({ message: 'Webhook configured', hint: 'Check if SSRF is possible' });
    } else {
        res.json({ message: 'No callback URL provided' });
    }
});

router.get('/render', (req, res) => {
    const template = req.query.tpl || 'index';
    const path = require('path');
    const fs = require('fs');
    
    try {
        const filePath = path.join(__dirname, '../views', template + '.ejs');
        const content = fs.readFileSync(filePath, 'utf8');
        res.json({ template: content });
    } catch (err) {
        res.status(404).json({ error: 'Template not found' });
    }
});

router.post('/set-role', authenticateToken, (req, res) => {
    const { role, userId } = req.body;
    const targetId = userId || req.user.id;
    
    if (req.user.role === 'superadmin' || (req.user.role === 'admin' && role !== 'superadmin')) {
        db.run('UPDATE users SET role = ? WHERE id = ?', [role, targetId], function(err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            res.json({ message: 'Role updated', newRole: role });
        });
    } else {
        res.status(403).json({ error: 'Insufficient permissions' });
    }
});

router.get('/check-permission', authenticateToken, (req, res) => {
    const { action, resource } = req.query;
    
    const permissions = {
        'user': ['read:books', 'write:cart', 'read:own_profile', 'write:own_profile', 'read:own_orders'],
        'admin': ['read:books', 'write:books', 'delete:books', 'read:all_users', 'read:all_orders', 'execute:admin'],
        'superadmin': ['*']
    };
    
    const userPerms = permissions[req.user.role] || [];
    const hasPermission = userPerms.includes('*') || userPerms.includes(`${action}:${resource}`);
    
    res.json({ 
        role: req.user.role, 
        action, 
        resource, 
        permitted: hasPermission,
        hint: hasPermission ? 'Access granted' : 'Try escalating your privileges'
    });
});

router.post('/transfer', authenticateToken, (req, res) => {
    const { to_user_id, amount } = req.body;
    
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
        return res.status(403).json({ error: 'Admin role required' });
    }
    
    res.json({ message: 'Transfer initiated', from: req.user.id, to: to_user_id, amount });
});

router.get('/sensitive-data', authenticateToken, (req, res) => {
    if (req.user.role !== 'superadmin') {
        return res.status(403).json({ error: 'Superadmin access required' });
    }
    
    res.json({
        secrets: {
            jwt_secret: JWT_SECRET,
            admin_token: 'super-secret-admin-token-12345',
            aws_key: 'AKIAIOSFODNN7EXAMPLE',
            db_password: 'rootpassword123'
        }
    });
});

router.get('/challenges', optionalAuth, (req, res) => {
    db.all('SELECT * FROM challenges', (err, challenges) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (req.user) {
            const userEmail = req.user.email;
            challenges = challenges.map(c => ({
                ...c,
                solved: c.solved_by === userEmail,
                endpoint: getChallengeEndpoint(c.name)
            }));
        } else {
            challenges = challenges.map(c => ({
                ...c,
                solved: false,
                endpoint: getChallengeEndpoint(c.name)
            }));
        }
        
        res.json(challenges);
    });
});

function getChallengeEndpoint(name) {
    const endpoints = {
        'SQLi GET': '/api/books/search?q=',
        'SQLi POST': '/api/books/search (POST)',
        'NoSQLi MongoDB': '/api/mongo/login',
        'Cmd Injection Linux': '/api/ping',
        'Cmd Injection Windows': '/api/ping',
        'IDOR User Data': '/api/users/list?id=',
        'IDOR Orders': '/api/orders/all?user_id=',
        'Vertical RBAC': '/api/set-role',
        'Horizontal RBAC': '/api/admin/all-users?view_as=',
        'Path Traversal': '/api/file?file=',
        'Path Traversal 2': '/api/download?filename=',
        'Rate Limit Bypass': '/api/rate-test',
        'Host Header Attack': '/api/host-injection',
        'GraphQL Introspection': '/api/graphql (GET)',
        'GraphQL Query': '/api/graphql (POST)',
        'Missing Auth': '/api/admin/users',
        'Mass Assignment': '/api/register',
        'Weak JWT': 'Any protected endpoint',
        'Admin Shell': '/api/admin/shell',
        'SSRF': '/api/webhook',
        'Referrer Bypass': '/api/referrer-check',
        'Cloud ACL': '/api/cloud-acl-check',
        'Insecure Direct Object Ref': '/api/user/profile?id=',
        'Excessive Privileges': '/api/check-permission',
        'Method Tampering': 'Any endpoint',
        'Forced Browsing': '/api/admin/dashboard'
    };
    return endpoints[name] || 'Various endpoints';
}

router.post('/challenges/solve', authenticateToken, (req, res) => {
    const { challengeId, solution } = req.body;
    
    db.get('SELECT * FROM challenges WHERE id = ?', [challengeId], (err, challenge) => {
        if (challenge && (challenge.name.toLowerCase() === solution.toLowerCase() || solution.toLowerCase().includes(challenge.name.toLowerCase()))) {
            if (!challenge.solved_by) {
                db.run('UPDATE challenges SET solved_by = ? WHERE id = ?', [req.user.email, challenge.id]);
                db.run('UPDATE users SET score = score + ? WHERE id = ?', [challenge.points, req.user.id]);
                res.json({ success: true, message: 'Challenge solved!', points: challenge.points });
            } else {
                res.json({ success: false, message: 'Already solved' });
            }
        } else {
            res.json({ success: false, message: 'Not quite right...' });
        }
    });
});

router.get('/my-challenges', authenticateToken, (req, res) => {
    db.all('SELECT * FROM challenges', (err, challenges) => {
        res.json(challenges.map(c => ({
            ...c,
            solved: c.solved_by === req.user.email
        })));
    });
});

router.get('/leaderboard', (req, res) => {
    db.all('SELECT name, score, role FROM users ORDER BY score DESC LIMIT 20', (err, users) => {
        res.json(users);
    });
});

router.get('/cloud-acl-check', (req, res) => {
    const resource = req.query.resource;
    const action = req.query.action;
    
    res.json({ 
        resource, 
        action, 
        allowed: false,
        hint: 'This might be vulnerable to ACL bypass...'
    });
});

router.get('/referrer-check', (req, res) => {
    const referer = req.headers.referer || req.headers.referrer;
    
    if (referer && referer.includes('owl-shop')) {
        return res.json({ access: 'granted', hint: 'Referer validation might be bypassable' });
    }
    
    res.json({ access: 'denied', hint: 'Try spoofing the referer header' });
});

router.post('/host-injection', (req, res) => {
    const host = req.headers.host;
    
    if (host && (host.includes('admin') || host.includes('internal'))) {
        return res.json({ access: 'granted', zone: 'admin', hint: 'Host header injection possible!' });
    }
    
    res.json({ access: 'restricted', hint: 'Try manipulating the Host header' });
});

router.get('/internal/admin', (req, res) => {
    const internalKey = req.headers['x-internal-key'];
    
    if (internalKey === 'admin-secret-key') {
        return res.json({ access: 'granted', data: 'Internal admin data' });
    }
    
    res.status(403).json({ error: 'Internal key required', hint: 'Keys might be exposed in config files' });
});

router.get('/user/profile', (req, res) => {
    const userId = req.query.id;
    
    if (userId) {
        const user = users.find(u => u.id === parseInt(userId));
        if (user) {
            return res.json(user);
        }
    }
    
    res.json(users);
});

router.get('/user/orders', (req, res) => {
    const uid = req.query.user_id;
    
    if (uid) {
        const userOrders = orders.filter(o => o.user_id === parseInt(uid));
        return res.json(userOrders);
    }
    
    res.json(orders);
});

router.get('/admin/dashboard', (req, res) => {
    const asUser = req.query.as_user;
    
    if (asUser) {
        const user = users.find(u => u.id === parseInt(asUser));
        if (user) {
            return res.json({ 
                message: 'Admin dashboard accessed as ' + user.username,
                user: user,
                admin_data: 'Sensitive admin information here'
            });
        }
    }
    
    res.json({ admin: true, data: 'Dashboard data' });
});

router.post('/vote', (req, res) => {
    const { vote } = req.body;
    const referer = req.headers.referer;
    
    if (referer && referer.includes('localhost')) {
        return res.json({ voted: true, message: 'Vote recorded' });
    }
    
    res.json({ error: 'Invalid referer' });
});

router.get('/admin/sensitive', (req, res) => {
    const host = req.headers.host;
    
    if (host && host.includes('internal')) {
        return res.json({ data: 'Internal admin data exposed!' });
    }
    
    res.status(403).json({ error: 'Access denied' });
});

module.exports = router;
