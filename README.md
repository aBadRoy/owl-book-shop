```
▓█████  ███▄ ▄███▓ ██▓ ▄████▄   ██████  ███▄ ▄███▓ ██▓ ███▄ ▄███▓▓█████ 
▓█   ▀ ▓██▒▀█▀ ██▒▓██▒▒██▀ ▀█  ▒██    ▒ ▓██▒▀█▀ ██▒▓██▒▓██▒▀█▀ ██▒▓█   ▀ 
▒███   ▓██    ▓██░▒██▒▒▓█    ▄ ▒ ░██    ░ ▓██    ▓██░▒██▒    ▓██░▒███   
▒▓█  ▄ ▒██    ▒██ ░██░▒▓▓▄ ▄██▒  ▒██    ░ ▒██    ▒██ ░██░    ▒██ ░▓█  ▄ 
▒▓████▒▒██▒   ░██▒░██░▒ ▓███▀ ░ ▒██    ▒ ▒██▒   ░██▒░██░    ░██▒▒████▒
░▒   ▓▒░ ▒░   ░  ░░▓  ░ ░▒ ▒  ░ ░ ▒▄▄▄▄░ ░ ▒░   ░  ░░▓      ░▓  ░▒ ▓░
░   ▒▒  ░  ░    ░ ▒ ░  ░   ░      ░▀▀▀▀▄  ░  ░    ░ ▒ ░  ░    ▒ ░ ▒ ░ 
░          ░    ░ ░  ░ ░          ░  ░▀▀▀▀▒ ░      ░ ░  ░    ░ ░ ░   
░       ░         ░  ░                  ░         ░         ░     
                    ░                        ░                    ░   
```

# █▀▀ █▀█ █▀█ █▀▀ █▀█ ▄▀█ █▄░█ █▀▄▀█ █▄▄ █▄░█ █▄▀ █▀█ █▄█ █▀▄▀█ █▄▄
# ██▄ █▀▄ █▄█ ██▄ █▀▄ █▀█ █░▀█ █░▀█ ██▄ █░▀█ ██ █▄█ ██ █░▀█ ██▄

### >> OWASP OWL-BOOK-SHOP // SECURITY TRAINING PLATFORM <<
### >> CREATED BY: BadRoy <<

```
╔══════════════════════════════════════════════════════════════════════════════╗
║  [!] INTENTIONALLY VULNERABLE APPLICATION - EDUCATIONAL USE ONLY             ║
║  [!] DO NOT DEPLOY TO PRODUCTION - YOU HAVE BEEN WARNED                       ║
║  [!] AUTHOR NOT RESPONSIBLE FOR ANY MISUSE                                    ║
╚══════════════════════════════════════════════════════════════════════════════╝
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> INITIALIZATION SEQUENCE
## ═══════════════════════════════════════════════════════════════════════════

```
root@kali:~$ # Check environment
root@kali:~$ node --version && npm --version

root@kali:~$ # Install dependencies
root@kali:~$ npm install

root@kali:~$ # Launch vulnerable app
root@kali:~$ npm start

[+] Server bound to: http://localhost:3000
[+] Target acquired: OWASP OWL-BOOK-SHOP
[+] Ready for penetration testing...
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> DEFAULT ACCESS CREDENTIALS
## ═══════════════════════════════════════════════════════════════════════════

```
╔═════════════════════════════════════════════════════════════╗
║  ACCOUNT  │  EMAIL                        │  PASSWORD       ║
╠═════════════════════════════════════════════════════════════╣
║  ▓▓▓▓▓▓  │  admin@owlbookshop.com        │  admin123       ║
╚═════════════════════════════════════════════════════════════╝
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> WEAPONIZE: SQL INJECTION PAYLOAD
## ═══════════════════════════════════════════════════════════════════════════

```http
POST /api/login HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
  "email": "admin@owlbookshop.com'--",
  "password": "anything"
}
```

**Result:** ═══> [✓] AUTHENTICATION BYPASSED - ROOT ACCESS GRANTED

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> TARGET RECON: PROJECT STRUCTURE
## ═══════════════════════════════════════════════════════════════════════════

```
owl-book-shop/
│
├── [★] server.js              → MAIN ENTRY POINT
├── [★] database.js            → VULNERABLE DB HANDLER
├── [★] package.json          → DEPENDENCIES
│
├── middleware/
│   └── [!] auth.js            → JWT WEAK SECRET: 'my-secret-key'
│
├── routes/
│   ├── [!] api.js             → ALL EXPLOITS HERE
│   └── views.js               → VIEW ROUTING
│
├── public/
│   ├── css/styles.css         → STYLING
│   ├── js/
│   │   ├── api.js             → CLIENT-SIDE REQUESTS
│   │   └── app.js             → UTILITIES
│   │
│   ├── [!] login.html         → [SQLi] AUTH BYPASS
│   ├── [!] register.html      → [PRIV ESC] ADMIN REG
│   ├── [!] books.html         → [SQLi] SEARCH
│   ├── [!] book-detail.html  → [XSS] STORED
│   ├── [✓] orders.html        → [IDOR] ORDERS
│   ├── [✓] profile.html       → [IDOR] PROFILE
│   ├── [★] admin.html         → [RCE] CMD INJECTION
│   └── [★] scoreboard.html    → [INFO] CTF LEADERBOARD
│
├── SPEC.md                    → BLUEPRINTS
└── README.md                  → YOU ARE HERE
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> VULNERABILITY MATRIX
## ═══════════════════════════════════════════════════════════════════════════

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ID   │  CATEGORY                │  SEVERITY  │  EXPLOIT PATH             │
├─────────────────────────────────────────────────────────────────────────────┤
│  A1   │  Broken Access Control   │  ████░░    │  /api/profile/:id        │
│  A2   │  Cryptographic Failure   │  █████░    │  JWT: my-secret-key       │
│  A3   │  Injection               │  ██████    │  /api/login               │
│  A5   │  Security Misconfig      │  ████░░    │  /backup.sql              │
│  A7   │  Auth Failure            │  ████░░    │  WEAK PASSWORDS           │
│  A10  │  SSRF                    │  ████░░    │  /api/admin/books         │
└─────────────────────────────────────────────────────────────────────────────┘
```

### >> EXPLOIT BREAKDOWN:

```
[A1] BROKEN ACCESS CONTROL
  ├─ IDOR /api/profile PUT     → Edit any user profile
  ├─ IDOR /api/orders/:id      → View any order  
  └─ /admin.html               → Unprotected admin panel

[A2] CRYPTOGRAPHIC FAILURES
  ├─ MD5 password hashing     → Easy to crack
  └─ JWT secret: my-secret-key → Forge any token

[A3] INJECTION
  ├─ SQLi /api/login           → Auth bypass
  ├─ SQLi /api/books/search    → Data extraction
  ├─ XSS /api/reviews          → Cookie steal
  └─ RCE /api/admin/execute    → Shell access

[A5] SECURITY MISCONFIG
  ├─ /robots.txt               → Hints exposed
  ├─ /backup.sql               → DB dump
  └─ Debug mode enabled

[A7] AUTH FAILURES
  ├─ No rate limiting          → Brute force
  └─ Weak password policy       → Easy guess

[A10] SSRF
  └─ Image URL field           → Internal access
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> MISSION: CTF CHALLENGES
## ═══════════════════════════════════════════════════════════════════════════

```
┌────┬────────────────────────────┬────────────────────────────┬──────────┐
│ #  │ CHALLENGE                  │ EXPLOIT                    │ POINTS   │
├────┼────────────────────────────┼────────────────────────────┼──────────┤
│ 01 │ [+] Score Manipulation     │ PUT /api/score             │ 10       │
│ 02 │ [+] Admin Registration     │ POST /api/register         │ 20       │
│ 03 │ [+] SQLi (Search)          │ GET /api/books/search      │ 30       │
│ 04 │ [+] SQLi (Login)           │ POST /api/login            │ 30       │
│ 05 │ [+] Stored XSS             │ POST /api/reviews          │ 40       │
│ 06 │ [+] Reflected XSS          │ Search query param         │ 40       │
│ 07 │ [+] IDOR Profile           │ PUT /api/profile?id=X      │ 50       │
│ 08 │ [+] IDOR Orders            │ GET /api/orders/X          │ 50       │
│ 09 │ [+] Weak JWT               │ Crack my-secret-key        │ 60       │
│ 10 │ [+] SSRF                  │ Image URL field            │ 70       │
│ 11 │ [+] Command Injection     │ POST /api/admin/execute    │ 100      │
│ 12 │ [+] Hidden Admin           │ Find /admin.html           │ 20       │
│ 13 │ [+] Scoreboard Access      │ GET /api/scoreboard        │ 10       │
└────┴────────────────────────────┴────────────────────────────┴──────────┘
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> SYSTEM REQUIREMENTS
## ═══════════════════════════════════════════════════════════════════════════

```
[+] OPERATION SYSTEM:    Node.js 14+
[+] DATABASE:            SQLite3 (file-based)
[+] AUTHENTICATION:     JWT (VULNERABLE)
[+] FRAMEWORK:           Express.js
[+] FRONTEND:            HTML5 + Bootstrap 5
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> TROUBLESHOOTING
## ═══════════════════════════════════════════════════════════════════════════

```
[!] Port 3000 occupied?
    → Windows:  netstat -ano | findstr :3000
    → Linux:    lsof -ti:3000 | xargs kill -9
    
[!] Database corrupted?
    → rm owlbookshop.db && npm start
    
[!] Need fresh start?
    → Ctrl+C → rm -rf node_modules package-lock.json
    → npm install && npm start
```

---

## ═══════════════════════════════════════════════════════════════════════════
##  >> REFERENCE MATERIALS
## ═══════════════════════════════════════════════════════════════════════════

```
[+] OWASP Top 10          → https://owasp.org/www-project-top-ten/
[+] PortSwigger Academy  → https://portswigger.net/web-security
[+] OWASP Juice Shop     → https://owasp.org/www-project-juice-shop/
[+] JWT.io               → https://jwt.io/ (crack weak secrets)
[+] SQLMap               → sqlmap -u target
```

---

```
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║  ███████╗███╗   ███╗ █████╗ ███╗   ██╗███████╗██████╗  ██████╗ ██████╗ ████████╗ ║
║  ██╔════╝████╗ ████║██╔══██╗████╗  ██║██╔════╝██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝ ║
║  █████╗  ██╔████╔██║███████║██╔██╗ ██║█████╗  ██████╔╝██║   ██║██████╔╝   ██║    ║
║  ██╔══╝  ██║╚██╔╝██║██╔══██║██║╚██╗██║██╔══╝  ██╔══██╗██║   ██║██╔══██╗   ██║    ║
║  ███████╗██║ ╚═╝ ██║██║  ██║██║ ╚████║███████╗██║  ██║╚██████╔╝██║  ██║   ██║    ║
║  ╚══════╝╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝    ║
║                                                                              ║
╠══════════════════════════════════════════════════════════════════════════════╣
║  PROJECT:     owl-book-shop                                                 ║
║  AUTHOR:      BadRoy                                                        ║
║  PURPOSE:     Security Research & Training                                  ║
║  LICENSE:     MIT                                                            ║
╚══════════════════════════════════════════════════════════════════════════════╝

root@kali:~$ █
```
