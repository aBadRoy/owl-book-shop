# OWASP Owl Book Shop - Vulnerable Web Application

## Concept & Vision

Owl Book Shop is a deliberately vulnerable e-commerce book store application designed for security training, CTF challenges, and learning about web application security vulnerabilities. Inspired by OWASP Juice Shop, it includes vulnerabilities from the OWASP Top 10 and beyond, presented as a fully functional online bookstore where users can browse, search, review, and purchase books.

The application has a playful "wisdom of the owl" theme with book-related aesthetics. It includes a challenge system that tracks user progress in discovering security vulnerabilities.

## Technical Stack

- **Backend**: Node.js with Express.js
- **Database**: SQLite with `sqlite3` (intentionally vulnerable to SQL injection)
- **Authentication**: JWT tokens with deliberate weaknesses
- **Frontend**: HTML5, Bootstrap 5, vanilla JavaScript
- **Security**: Deliberately broken authentication and authorization
- **Port**: 3000

## Core Features

### 1. Public Features
- Browse book catalog with categories
- Search books by title, author, ISBN
- View book details with reviews
- User registration and login
- Shopping cart functionality
- Checkout process

### 2. User Features
- View and edit profile
- Order history
- Submit book reviews
- Password change
- Email update

### 3. Admin Features (Hidden)
- Admin login (easy credentials)
- Product management (add/edit/delete books)
- User management
- View all orders
- View all reviews
- Access score board

### 4. Challenge System
- Track vulnerability discoveries
- Progress persistence
- Challenge hints system
- Score display

## Vulnerabilities Included (OWASP Top 10 & Beyond)

### A1 - Broken Access Control
- IDOR on user profile editing (edit any user's profile)
- IDOR on order viewing (view any order)
- Admin panel accessible to regular users
- Missing function level access control

### A2 - Cryptographic Failures
- Weak password storage (MD5)
- Passwords stored in plaintext in some places
- No proper session management

### A3 - Injection
- SQL Injection in search
- SQL Injection in login
- SQL Injection in book reviews
- Command injection in admin panel

### A4 - Insecure Design
- No rate limiting on login
- No account lockout
- Weak security questions

### A5 - Security Misconfiguration
- Debug mode enabled
- Default credentials
- Information disclosure in errors

### A6 - Vulnerable Components
- Outdated dependencies with known vulnerabilities
- Debug endpoints exposed

### A7 - Authentication Failures
- Weak password policy
- Credential stuffing possible
- Session fixation
- Predictable tokens

### A8 - Software and Data Integrity Failures
- Unvalidated file uploads
- No integrity checks on uploads

### A9 - Security Logging Failures
- No logging of security events
- No monitoring of attacks

### A10 - Server-Side Request Fororship (SSRF)
- Image URL field vulnerable to SSRF
- Internal service access

### Additional Vulnerabilities
- **XSS**: Stored XSS in reviews, reflected XSS in search
- **File Inclusion**: Template injection
- **XXE**: XML parser in API
- **JWT**: Algorithm confusion, weak secret

## Database Schema

### Users Table
```
id, email, password, name, role (user/admin), created_at, deleted_flag
```

### Books Table
```
id, title, author, isbn, description, price, stock, category, image_url
```

### Reviews Table
```
id, book_id, user_id, rating, comment, created_at
```

### Orders Table
```
id, user_id, total, status, shipping_address, created_at
```

### Order_Items Table
```
id, order_id, book_id, quantity, price
```

### Cart Table
```
id, user_id, book_id, quantity
```

### Challenges Table
```
id, name, description, points, solved, category
```

## API Endpoints

### Public
- GET /api/books - List all books
- GET /api/books/:id - Get book details
- GET /api/search?q= - Search books (SQLi vulnerable)
- POST /api/register - Register user
- POST /api/login - Login (SQLi vulnerable)

### Protected (User)
- GET /api/profile - Get current user profile
- PUT /api/profile - Update profile (IDOR vulnerable)
- GET /api/orders - Get user orders
- GET /api/orders/:id - Get order details (IDOR vulnerable)
- POST /api/reviews - Add review (XSS vulnerable)
- GET /api/cart - Get cart
- POST /api/cart - Add to cart
- DELETE /api/cart/:id - Remove from cart
- POST /api/checkout - Place order

### Admin
- POST /api/admin/books - Add book
- PUT /api/admin/books/:id - Update book
- DELETE /api/admin/books/:id - Delete book
- GET /api/admin/users - List all users
- GET /api/admin/orders - List all orders
- GET /api/admin/reviews - List all reviews
- GET /api/admin/challenges - View challenges

### Hidden Endpoints
- GET /api/admin/continue - Redirect to admin
- GET /api/track/:id - Track order (IDOR vulnerable)
- GET /api/dataerasure - Delete user data
- POST /api/Feed%26zost.xml - XXE vulnerable endpoint

## Challenge List (CTF)

1. **Score Manipulation** - Change your score via API
2. **Admin Registration** - Register as admin
3. **Password Reset** - Reset admin password via SQL injection
4. **Access Scoreboard** - Find the scoreboard
5. **View Hidden Admin Panel** - Access admin panel
6. **API SQL Injection** - Exploit SQL injection in search
7. **Login SQL Injection** - Bypass login with SQL injection
8. **Stored XSS** - Execute XSS via review
9. **Reflected XSS** - Execute XSS via search
10. **IDOR Profile Edit** - Edit another user's profile
11. **IDOR Order View** - View another user's order
12. **Weak JWT** - Crack JWT secret
13. **SSRF** - Access internal services via image URL
14. **Command Injection** - Execute commands via admin panel
15. **XXE** - Exploit XXE vulnerability

## Security Configuration

### Deliberately Weak Settings
- JWT secret: "my-secret-key" (easily guessable)
- Admin credentials: admin@owlbookshop.com / admin123
- CORS enabled for all origins
- Stack traces enabled
- Debug mode in production

## User Experience Design

### Theme
- Dark blue owl-themed color scheme (#1a1a2e, #16213e, #0f3460)
- Owl mascot logo
- Book-related iconography
- Clean, simple Bootstrap-based UI

### Pages
1. **Home** - Featured books, categories, search
2. **Books Catalog** - Grid view with filtering
3. **Book Detail** - Full description, reviews, add to cart
4. **Login/Register** - Simple auth forms
5. **Cart** - Shopping cart management
6. **Checkout** - Order placement
7. **Profile** - User profile management
8. **Orders** - Order history
9. **Admin Dashboard** - Hidden admin panel
10. **Scoreboard** - Challenge progress

### Responsive Design
- Mobile-friendly Bootstrap layout
- Works on all screen sizes

## Setup & Running

```bash
npm install
npm start
# Visit http://localhost:3000
```

## Learning Outcomes

Users completing challenges will learn:
- How to identify and exploit OWASP Top 10 vulnerabilities
- Understanding web application security architecture
- Practical penetration testing techniques
- Secure coding best practices

## Disclaimer

This application is FOR EDUCATIONAL PURPOSES ONLY. It contains deliberate vulnerabilities and should NEVER be deployed in production or exposed to the internet.
