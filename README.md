# owl-book-shop

```
  / _ \_ __ ___  ___ _ __  ___  ___ 
 | | | | '_ ` _ \/ __| '_ \/ __|/ _ \
 | |_| | | | | | | (__| | | \__ \  __/
  \___/|_| |_| |_|\___|_| |_|___/\___|
```

A vulnerable web app for security research & training.

---

## Setup

```bash
npm install
npm start
```

Access: `http://localhost:3000`

---

## Login

```
Email:    admin@owlbookshop.com
Password: admin123
```

---

## What's Inside

- SQL Injection
- XSS (Stored & Reflected)
- IDOR
- Command Injection
- Broken Auth
- Security Misconfig

13 challenges to find & exploit.

---

## Stack

| Component | Tech |
|-----------|------|
| Backend | Node.js + Express |
| Database | SQLite |
| Auth | JWT |
| Frontend | HTML + Bootstrap |

---

## Run

```
# port in use?
netstat -ano | findstr :3000

# reset db
del owlbookshop.db && npm start
```

---

## Credit

Created by BadRoy

```
