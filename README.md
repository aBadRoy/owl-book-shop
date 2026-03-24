```
██████╗ ██╗  ██╗ ██████╗ ███████╗██████╗ ███████╗██╗   ██╗
██╔══██╗██║  ██║██╔═══██╗██╔════╝██╔══██╗██╔════╝██║   ██║
██████╔╝███████║██║   ██║███████╗██████╔╝█████╗  ██║   ██║
██╔═══╝ ██╔══██║██║   ██║╚════██║██╔═══╝ ██╔══╝  ╚██╗ ██╔╝
██║     ██║  ██║╚██████╔╝███████║██║     ███████╗ ╚████╔╝ 
╚═╝     ╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚═╝     ╚══════╝  ╚═══╝  
                                                       
██╗      ██████╗  ██████╗ ██████╗ ███████╗██████╗ ███████╗██╗   ██╗
██║     ██╔═══██╗██╔═══██╗██╔══██╗██╔════╝██╔══██╗██╔════╝██║   ██║
██║     ██║   ██║██║   ██║██████╔╝█████╗  ██████╔╝█████╗  ██║   ██║
██║     ██║   ██║██║   ██║██╔══██╗██╔══╝  ██╔══██╗██╔══╝  ╚██╗ ██╔╝
███████╗╚██████╔╝╚██████╔╝██║  ██║███████╗██║  ██║███████╗ ╚████╔╝ 
╚══════╝ ╚═════╝  ╚═════╝ ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚══════╝  ╚═══╝  
```
# [+] OWASP OWL BOOK SHOP
### _A Deliberately Vulnerable Web Application for Security Research_

---

## ⚠️ DISCLAIMER

```
╔══════════════════════════════════════════════════════════════════════╗
║  ⚠️  WARNING: THIS APPLICATION CONTAINS INTENTIONAL VULNERABILITIES  ║
║  FOR EDUCATIONAL PURPOSES ONLY. DO NOT DEPLOY TO PRODUCTION.         ║
║  THE AUTHOR ASSUMES NO LIABILITY FOR ANY MISUSE.                     ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

## [>>] QUICK START

```bash
# Check environment
$ node --version && npm --version

# Install dependencies
$ npm install

# Launch the application
$ npm start
```

**Access Point:** `http://localhost:3000`

---

## [>>] DEFAULT CREDENTIALS

| Account | Email | Password |
|---------|-------|----------|
| ADMIN | `admin@owlbookshop.com` | `admin123` |

---

## [>>] EXPLOIT DEMO - SQL INJECTION

Navigate to `/login` and execute:

```
Email:    admin@owlbookshop.com'--
Password: anything
```

This payload exploits SQL injection to bypass authentication.

---

## [>>] PROJECT STRUCTURE

```
owl-book-shop/
│
├── server.js              # Main application entry point
├── database.js           # SQLite database initialization & seeding
├── package.json          # Project dependencies
│
├── middleware/
│   └── auth.js           # JWT authentication (WEAK SECRET!)
│
├── routes/
│   ├── api.js            # API endpoints [VULNERABLE]
│   └── views.js          # View routing
│
├── public/
│   ├── css/
│   │   └── styles.css    # Styling
│   ├── js/
│   │   ├── api.js        # Frontend API client
│   │   └── app.js        # Utility functions
│   │
│   ├── index.html        # Landing page
│   ├── books.html        # Book catalog [SQLi in search]
│   ├── book-detail.html  # Book details [XSS in reviews]
│   ├── cart.html         # Shopping cart
│   ├── checkout.html     # Checkout
│   ├── login.html        # Login [SQLi]
│   ├── register.html     # Registration [Privilege Escalation]
│   ├── orders.html       # Order history [IDOR]
│   ├── profile.html      # User profile [IDOR]
│   ├── scoreboard.html   # CTF scoreboard
│   └── admin.html        # Admin panel [Command Injection]
│
├── SPEC.md               # Technical specification
└── README.md             # This file
```

---

## [>>] VULNERABILITIES INDEX

### [A1] BROKEN ACCESS CONTROL
- [x] IDOR on profile editing (`/api/profile`)
- [x] IDOR on order viewing (`/api/orders/:id`)
- [x] Unprotected admin panel (`/admin.html`)

### [A2] CRYPTOGRAPHIC FAILURES
- [x] Weak password hashing (MD5)
- [x] Predictable JWT secret: `my-secret-key`

### [A3] INJECTION
- [x] SQL Injection - Login (`/api/login`)
- [x] SQL Injection - Search (`/api/books/search`)
- [x] Stored XSS - Reviews (`/api/reviews`)
- [x] Command Injection - Admin (`/api/admin/execute`)

### [A5] SECURITY MISCONFIGURATION
- [x] Debug mode enabled
- [x] Default credentials
- [x] Information disclosure (`/robots.txt`, `/backup.sql`)

### [A7] IDENTIFICATION & AUTHENTICATION FAILURES
- [x] Weak password policy
- [x] No rate limiting
- [x] Session fixation

### [A10] SERVER-SIDE REQUEST FORGERY
- [x] SSRF via book image URL (`/api/admin/books`)

---

## [>>] CTF CHALLENGES

| # | Challenge | Description |
|---|-----------|-------------|
| 01 | Score Manipulation | Modify score via API |
| 02 | Admin Registration | Register with admin role |
| 03 | SQLi (Search) | Exploit search SQL injection |
| 04 | SQLi (Login) | Bypass authentication |
| 05 | Stored XSS | Execute JS via review |
| 06 | Reflected XSS | Execute JS via search param |
| 07 | IDOR (Profile) | Modify other user's profile |
| 08 | IDOR (Orders) | View other user's orders |
| 09 | Weak JWT | Crack the secret key |
| 10 | SSRF | Access internal endpoints |
| 11 | Command Injection | RCE via admin terminal |
| 12 | Hidden Admin | Discover /admin.html |
| 13 | Scoreboard | Access the scoreboard |

---

## [>>] TECH STACK

```
[+] Backend:    Node.js + Express
[+] Database:   SQLite3
[+] Auth:       JWT (weak secret: 'my-secret-key')
[+] Frontend:   HTML5 + Bootstrap 5
```

---

## [>>] TROUBLESHOOTING

**Port 3000 in use:**
```bash
# Kill process on port 3000 (Linux/Mac)
$ lsof -ti:3000 | xargs kill -9

# Windows
$ netstat -ano | findstr :3000
$ taskkill /PID <PID> /F
```

**Reset Database:**
```bash
$ rm owlbookshop.db && npm start
```

---

## [>>] LEARNING RESOURCES

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security)
- [OWASP Juice Shop](https://owasp.org/www-project-juice-shop/)

---

```
[+] Author:    Security Researcher
[+] Purpose:   Security Training & CTF
[+] License:   MIT

Type 'exit' to quit...
```
