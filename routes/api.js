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

const upload = multer({ storage: multer.memoryStorage() });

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
    const { email, password, name } = req.body;
    
    if (!email || !password || !name) {
        return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    db.get('SELECT id FROM users WHERE email = ?', [email], (err, existing) => {
        if (existing) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const hashedPassword = crypto.createHash('md5').update(password).digest('hex');
        
        db.run('INSERT INTO users (email, password, name) VALUES (?, ?, ?)',
            [email, hashedPassword, name],
            function(err) {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                
                const token = jwt.sign(
                    { id: this.lastID, email, name, role: 'user' },
                    JWT_SECRET,
                    { expiresIn: '7d' }
                );
                
                res.cookie('token', token, { httpOnly: true });
                res.json({
                    message: 'Registration successful',
                    user: { id: this.lastID, email, name, role: 'user' },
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
    const { name, email, password, userId } = req.body;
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
    
    if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
    }
    
    query += updates.join(', ') + ' WHERE id = ?';
    params.push(targetUserId);
    
    db.run(query, params, function(err) {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: 'Profile updated successfully' });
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
    db.get('SELECT id, email, name, role, created_at FROM users WHERE id = ?', [req.params.id], (err, user) => {
        if (err || !user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json(user);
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

router.get('/admin/continue', (req, res) => {
    res.redirect('/admin.html');
});

router.get('/scoreboard', authenticateToken, (req, res) => {
    db.all('SELECT id, name, score, role FROM users WHERE role = ? ORDER BY score DESC LIMIT 10', ['user'], (err, users) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(users);
    });
});

router.get('/api/admin/users', authenticateToken, (req, res) => {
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

router.get('/api/admin/books', authenticateToken, (req, res) => {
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

router.post('/api/admin/books', authenticateToken, (req, res) => {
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

router.put('/api/admin/books/:id', authenticateToken, (req, res) => {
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

router.delete('/api/admin/books/:id', authenticateToken, (req, res) => {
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

router.get('/api/admin/orders', authenticateToken, (req, res) => {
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

router.put('/api/admin/orders/:id', authenticateToken, (req, res) => {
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

router.post('/api/admin/execute', authenticateToken, (req, res) => {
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

router.get('/api/challenges', authenticateToken, (req, res) => {
    db.all('SELECT * FROM challenges', (err, challenges) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        res.json(challenges);
    });
});

router.post('/api/challenges/:name/solve', authenticateToken, (req, res) => {
    db.get('SELECT * FROM challenges WHERE name = ?', [req.params.name], (err, challenge) => {
        if (err || !challenge) {
            return res.status(404).json({ error: 'Challenge not found' });
        }
        
        const userScore = challenge.points;
        
        if (challenge.solved_by && challenge.solved_by.includes(String(req.user.id))) {
            return res.json({ message: 'Already solved', points: 0 });
        }
        
        const newSolvedBy = challenge.solved_by ? challenge.solved_by + ',' + req.user.id : String(req.user.id);
        
        db.run('UPDATE challenges SET solved_by = ? WHERE id = ?', [newSolvedBy, challenge.id], (err) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }
            
            db.run('UPDATE users SET score = score + ? WHERE id = ?', [userScore, req.user.id], (err) => {
                res.json({ message: 'Challenge solved!', points: userScore });
            });
        });
    });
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

module.exports = router;
