```
  /$$$$$$  /$$$$$$$  /$$$$$$$        /$$$$$$  /$$      /$$ /$$$$$$$   /$$$$$$ 
 /$$__  $$| $$__  $$| $$__  $$      /$$__  $$| $$  /$ | $$| $$__  $$ /$$__  $$
| $$  \__/| $$  \ $$| $$  \ $$     | $$  \__/| $$ /$$$| $$| $$  \ $$| $$  \__/
|  $$$$$$ | $$$$$$$ | $$  | $$     |  $$$$$$ | $$/$$ $$ $$| $$  | $$|  $$$$$$ 
 \____  $$| $$__  $$| $$  | $$      \____  $$| $$$$_  $$$$| $$  | $$ \____  $$
 /$$  \ $$| $$  \ $$| $$  | $$      /$$  \ $$| $$$/ \  $$$| $$  | $$ /$$  \ $$
|  $$$$$$/| $$$$$$$/| $$$$$$$/      |  $$$$$$/| $$/   \  $$| $$$$$$$/|  $$$$$$/
 \______/ |_______/ |_______/        \______/ |__/     \__/|_______/  \______/ 
                                                                               
 /$$$$$$$  /$$    /$$/$$$$$$ /$$   /$$/$$$$$$$/$$$$$$ 
| $$__  $$| $$   | $$|_  $$_/| $$$ | $$| $$__  $$_  $$
| $$  \ $$| $$   | $$  | $$  | $$$$| $$| $$  \ $$| $$
| $$$$$$$/| $$   | $$  | $$  | $$ $$ $$| $$$$$$$  | $$
| $$__  $$| $$   | $$  | $$  | $$  $$$$| $$__  $$  | $$
| $$  \ $$| $$   | $$  | $$  | $$\  $$$| $$  \ $$  | $$
| $$$$$$$/|  $$$$$$/ /$$$$$$ | $$ \  $$| $$$$$$$/ /$$$$$$
|_______/  \______/  |______/  |__/  \__/|_______/  |______/ 
```

# OWL-BOOK-SHOP
### A Vulnerable Web Application for Security Research

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ⚠️ WARNING - READ BEFORE PROCEEDING
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

This application contains **intentional security vulnerabilities**.
For educational purposes only. Do not deploy to production.
Use responsibly.

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ GETTING STARTED
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

```
# Check Node.js
node --version
npm --version

# Install dependencies
npm install

# Start the server
npm start
```

Server runs at: `http://localhost:3000`

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ DEFAULT CREDENTIALS
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

```
┌─────────────────────────────────────────┐
│  ADMIN ACCOUNT                         │
│  ─────────────                         │
│  Email:    admin@owlbookshop.com        │
│  Password: admin123                    │
└─────────────────────────────────────────┘
```

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ PROJECT STRUCTURE
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

```
owl-book-shop/
│
├── server.js              # Main entry point
├── database.js           # Database initialization
├── package.json          # Dependencies
│
├── middleware/
│   └── auth.js           # JWT authentication
│
├── routes/
│   ├── api.js            # API endpoints
│   └── views.js          # View routing
│
├── public/
│   ├── css/styles.css    # Styles
│   ├── js/
│   │   ├── api.js        # API client
│   │   └── app.js        # Utilities
│   │
│   ├── index.html        # Home
│   ├── login.html        # Login
│   ├── register.html     # Registration
│   ├── books.html        # Catalog
│   ├── book-detail.html  # Product page
│   ├── cart.html         # Shopping cart
│   ├── checkout.html     # Checkout
│   ├── orders.html       # Order history
│   ├── profile.html      # User profile
│   ├── scoreboard.html   # CTF scoreboard
│   └── admin.html        # Admin panel
│
├── SPEC.md               # Technical specification
└── README.md             # This file
```

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ WHAT'S INSIDE
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

This is a deliberately vulnerable Node.js web application featuring:

- SQL Injection vulnerabilities
- Cross-Site Scripting (XSS)
- Insecure Direct Object References (IDOR)
- Broken Authentication
- Command Injection
- Security Misconfigurations
- And more...

Includes 13+ CTF-style challenges. Find them all.

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ TECH STACK
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

```
┌────────────────────────────────────────────────┐
│  Backend     │  Node.js + Express              │
│  Database    │  SQLite3                        │
│  Auth        │  JWT                            │
│  Frontend    │  HTML5 + Bootstrap 5            │
└────────────────────────────────────────────────┘
```

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ TROUBLESHOOTING
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

```
Port in use (3000):
  Windows:  netstat -ano | findstr :3000
  Linux:    lsof -ti:3000 | xargs kill -9

Database reset:
  rm owlbookshop.db && npm start
```

---

## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓
## ▶ LEARN MORE
## ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- PortSwigger Academy: https://portswigger.net/web-security

---

```
╔═══════════════════════════════════════════════════════════╗
║  Created by: BadRoy                                     ║
║  Project: owl-book-shop                                  ║
║  Purpose: Security Training & Research                  ║
║  License: MIT                                           ║
╚═══════════════════════════════════════════════════════════╝
```
