const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
    let connection;
    
    try {
        connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            multipleStatements: true
        });
        
        await connection.query('CREATE DATABASE IF NOT EXISTS owl_shop');
        await connection.query('USE owl_shop');
        
        await connection.query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                role ENUM('user', 'admin', 'superadmin') DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        await connection.query(`
            CREATE TABLE IF NOT EXISTS books (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                author VARCHAR(255) NOT NULL,
                price DECIMAL(10,2) NOT NULL,
                category VARCHAR(100),
                description TEXT,
                stock INT DEFAULT 100,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        await connection.query(`
            CREATE TABLE IF NOT EXISTS reviews (
                id INT AUTO_INCREMENT PRIMARY KEY,
                book_id INT NOT NULL,
                username VARCHAR(100) NOT NULL,
                review TEXT NOT NULL,
                rating INT CHECK (rating >= 1 AND rating <= 5),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (book_id) REFERENCES books(id)
            )
        `);
        
        await connection.query(`
            CREATE TABLE IF NOT EXISTS orders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                book_id INT NOT NULL,
                quantity INT DEFAULT 1,
                total DECIMAL(10,2) NOT NULL,
                shipping_address TEXT,
                status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id),
                FOREIGN KEY (book_id) REFERENCES books(id)
            )
        `);
        
        await connection.query('DELETE FROM reviews');
        await connection.query('DELETE FROM orders');
        await connection.query('DELETE FROM books');
        await connection.query('DELETE FROM users');
        
        const adminPassword = await bcrypt.hash('admin123', 10);
        const userPassword = await bcrypt.hash('user123', 10);
        const superPassword = await bcrypt.hash('super123', 10);
        
        await connection.query(`
            INSERT INTO users (username, password, email, role) VALUES
            ('admin', '${adminPassword}', 'admin@owl-shop.local', 'admin'),
            ('superadmin', '${superPassword}', 'super@owl-shop.local', 'superadmin'),
            ('john_doe', '${userPassword}', 'john@example.com', 'user'),
            ('jane_smith', '${userPassword}', 'jane@example.com', 'user'),
            ('bob_wilson', '${userPassword}', 'bob@example.com', 'user')
        `);
        
        await connection.query(`
            INSERT INTO books (title, author, price, category, description) VALUES
            ('The Great Gatsby', 'F. Scott Fitzgerald', 12.99, 'Classic', 'A story of the fabulously wealthy Jay Gatsby and his love for the beautiful Daisy Buchanan.'),
            ('1984', 'George Orwell', 14.99, 'Dystopian', 'A dystopian social science fiction novel and cautionary tale about totalitarianism.'),
            ('To Kill a Mockingbird', 'Harper Lee', 11.99, 'Classic', 'A novel about racial injustice in the American South.'),
            ('The Catcher in the Rye', 'J.D. Salinger', 10.99, 'Fiction', 'The story of Holden Caulfield, a teenage boy dealing with complex issues of identity.'),
            ('Harry Potter and the Sorcerer''s Stone', 'J.K. Rowling', 19.99, 'Fantasy', 'The first book in the Harry Potter series about a young wizard.'),
            ('The Hobbit', 'J.R.R. Tolkien', 15.99, 'Fantasy', 'A fantasy novel about the adventures of Bilbo Baggins.'),
            ('Pride and Prejudice', 'Jane Austen', 9.99, 'Romance', 'A romantic novel following the emotional development of Elizabeth Bennet.'),
            ('The Lord of the Rings', 'J.R.R. Tolkien', 24.99, 'Fantasy', 'An epic high-fantasy novel about the quest to destroy the One Ring.'),
            ('Brave New World', 'Aldous Huxley', 13.99, 'Dystopian', 'A dystopian novel set in a futuristic World State.'),
            ('The Picture of Dorian Gray', 'Oscar Wilde', 8.99, 'Classic', 'A Gothic novel about a man whose portrait ages.')
        `);
        
        await connection.query(`
            INSERT INTO reviews (book_id, username, review, rating) VALUES
            (1, 'john_doe', 'A timeless classic! <script>console.log("XSS")</script>', 5),
            (2, 'jane_smith', 'Thought-provoking and still relevant today.', 5),
            (3, 'bob_wilson', 'A powerful story about justice.', 4),
            (5, 'john_doe', 'Magical! Best fantasy series ever.', 5),
            (6, 'jane_smith', 'An adventure of a lifetime!', 5)
        `);
        
        await connection.query(`
            INSERT INTO orders (user_id, book_id, quantity, total, shipping_address, status) VALUES
            (3, 1, 1, 12.99, '123 Main St, New York, NY', 'delivered'),
            (3, 5, 2, 39.98, '123 Main St, New York, NY', 'shipped'),
            (4, 2, 1, 14.99, '456 Oak Ave, Los Angeles, CA', 'processing'),
            (4, 8, 1, 24.99, '456 Oak Ave, Los Angeles, CA', 'pending'),
            (5, 3, 1, 11.99, '789 Pine Rd, Chicago, IL', 'delivered')
        `);
        
        console.log('✅ Database seeded successfully!');
        console.log('\n📚 Test Accounts:');
        console.log('   Admin: admin / admin123');
        console.log('   Superadmin: superadmin / super123');
        console.log('   User: john_doe / user123');
        console.log('\n🎯 Vulnerability Challenges Loaded!');
        
    } catch (error) {
        console.error('❌ Seeding failed:', error.message);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

seed();
