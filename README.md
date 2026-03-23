# 🦉 OWASP Owl Book Shop

A deliberately vulnerable web application for security training, inspired by OWASP Juice Shop.

## ⚠️ Warning

This application contains **deliberate security vulnerabilities** for educational purposes. **NEVER** deploy this to production or expose it to the internet.

---

## 📖 How to Run (Step by Step)

### Prerequisites
- **Node.js** installed (version 14 or higher)
- **npm** (comes with Node.js)

### Step 1: Check if Node.js is installed
Open your terminal/command prompt and run:
```bash
node --version
npm --version
```
If you see version numbers, you're good to go. If not, [download and install Node.js](https://nodejs.org/).

### Step 2: Download/Clone the Repository
```bash
# If using Git
git clone <repository-url>
cd owl-book-shop

# Or download and extract the ZIP file, then:
cd owl-book-shop
```

### Step 3: Install Dependencies
```bash
npm install
```
This will install all required packages (Express, SQLite, JWT, etc.). It may take 1-2 minutes.

### Step 4: Start the Server
```bash
npm start
```

You should see this output:
```
╔═══════════════════════════════════════════════════════════╗
║   🦉  OWASP Owl Book Shop - Vulnerable Application  🦉    ║
║   Server running on: http://localhost:3000               ║
║   ⚠️  FOR EDUCATIONAL PURPOSES ONLY  ⚠️                  ║
╚═══════════════════════════════════════════════════════════╝
```

### Step 5: Open in Browser
Open your web browser and go to:
```
http://localhost:3000
```

### Step 6: Login as Admin
Navigate to the login page and use these credentials:

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@owlbookshop.com | admin123 |

Or register a new user account and explore!

---

## 🎯 Quick Test - Try SQL Injection

After starting the server, go to `/login` and try:

**Email:** `admin@owlbookshop.com'--`
**Password:** `anything`

This bypasses authentication by exploiting the SQL injection vulnerability!

---

## 🛑 How to Stop the Server

Press `Ctrl + C` in the terminal where the server is running.

---

## 📁 Project Structure

```
owl-book-shop/
├── server.js           # Main server file
├── database.js         # Database setup & seed data
├── package.json        # Dependencies
├── middleware/
│   └── auth.js         # Authentication middleware
├── routes/
│   ├── api.js          # API routes (vulnerable!)
│   └── views.js        # View routes
├── public/
│   ├── css/
│   │   └── styles.css  # Styling
│   ├── js/
│   │   ├── api.js      # API client
│   │   └── app.js      # App utilities
│   ├── index.html      # Home page
│   ├── books.html      # Books catalog
│   ├── book-detail.html# Book details
│   ├── cart.html       # Shopping cart
│   ├── checkout.html   # Checkout
│   ├── login.html      # Login page
│   ├── register.html   # Register page
│   ├── orders.html     # Order history
│   ├── profile.html    # User profile
│   ├── scoreboard.html # Challenge scoreboard
│   └── admin.html      # Admin panel
├── SPEC.md             # Full specification
└── README.md           # This file
```

---

## 🎯 Vulnerabilities Included

### A1 - Broken Access Control
- IDOR on profile editing
- IDOR on order viewing
- Hidden admin panel accessible to all

### A2 - Cryptographic Failures
- Weak password hashing (MD5)
- Predictable session tokens

### A3 - Injection
- SQL Injection in search
- SQL Injection in login
- Stored XSS in reviews
- Command Injection in admin panel

### A5 - Security Misconfiguration
- Debug mode enabled
- Default credentials
- Information disclosure

### A7 - Authentication Failures
- Weak password policy
- No rate limiting
- Session fixation

### A10 - Server-Side Request Forgery
- Vulnerable image URL field

---

## 🎮 CTF Challenges

1. **Score Manipulation** - Change your score via API
2. **Admin Registration** - Register as admin
3. **SQL Injection (Search)** - Exploit search vulnerability
4. **SQL Injection (Login)** - Bypass authentication
5. **Stored XSS** - Execute JS via review
6. **Reflected XSS** - Execute JS via search
7. **IDOR Profile** - Edit another user's profile
8. **IDOR Orders** - View another user's orders
9. **Weak JWT** - Crack the secret key
10. **SSRF** - Access internal services
11. **Command Injection** - Execute system commands
12. **Hidden Admin Panel** - Find /admin
13. **Scoreboard Access** - View the scoreboard

---

## 🛠️ Tools & Technologies

- **Backend**: Node.js + Express
- **Database**: SQLite
- **Auth**: JWT (with weak secret: `my-secret-key`)
- **Frontend**: HTML5 + Bootstrap 5

---

## ❓ Troubleshooting

### Error: `EADDRINUSE port 3000`
Another application is using port 3000. Either:
- Stop the other application, or
- Change the port in `server.js` line 10: `const PORT = process.env.PORT || 3000;`

### Error: `npm install` fails
- Make sure Node.js is properly installed
- Try running: `npm cache clean --force`
- Then run `npm install` again

### Database issues
The database file `owlbookshop.db` is created automatically on first run. To reset:
1. Stop the server
2. Delete `owlbookshop.db`
3. Run `npm start` again

---

## 📚 Learning Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Web Security Academy](https://portswigger.net/web-security)
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)

---

## 🎓 Educational Use

This application is designed for:
- Security training workshops
- CTF competitions
- Learning web application security
- Testing security tools

---

## 📝 License

MIT License - Use responsibly!
