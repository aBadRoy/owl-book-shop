<div align="center">
  <img src="https://img.shields.io/badge/OWASP-Top%2010-red?style=for-the-badge" alt="OWASP">
  <img src="https://img.shields.io/badge/CTF-Vulnerable%20Web%20App-blue?style=for-the-badge" alt="CTF">
  <img src="https://img.shields.io/badge/Node.js-Express-green?style=for-the-badge&logo=nodedotjs" alt="Node.js">
  <img src="https://img.shields.io/badge/SQLite-Database-blue?style=for-the-badge&logo=sqlite" alt="SQLite">
  <br>
  <img src="https://img.shields.io/github/last-commit/aBadRoy/owl-book-shop?style=flat-square" alt="Last Commit">
  <img src="https://img.shields.io/github/repo-size/aBadRoy/owl-book-shop?style=flat-square" alt="Repo Size">
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=flat-square" alt="License">
  <img src="https://img.shields.io/badge/Challenges-15-orange?style=flat-square" alt="Challenges">
</div>

```ascii
              _________________________________________
             /                                         \
            |    ___  ___  ___  ___  _  _  ___  ___     |
            |   / _ \| _ \/ _ \| _ \| || |/ _ \| __|    |
            |  | (_) |  _/ (_) |   /| __ | (_) | _|     |
            |   \___/|_|  \___/|_|_\|_||_|\___/|___|    |
            |                                             |
            |   ~ OWASP Top 10 ~ CTF Training ~          |
             \_________________________________________/
                      \_________________________________/
```

<h1 align="center">Owl Book Shop · Vulnerable Web App</h1>

<p align="center">
  <strong>A deliberately vulnerable e-commerce bookstore designed for security research, CTF challenges, and hands-on OWASP Top 10 training.</strong>
</p>

<p align="center">
  <code>npm install && npm start</code>  —  <code>http://localhost:3000</code>
</p>

---

## Table of Contents

- [Overview](#overview)
- [Quick Start](#quick-start)
- [Login](#login)
- [Challenge List](#challenge-list)
- [Vulnerability Map](#vulnerability-map)
- [API Reference](#api-reference)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Disclaimer](#disclaimer)
- [License](#license)

---

## Overview

**Owl Book Shop** is a fully functional online bookstore intentionally packed with security flaws. It includes **15 CTF-style challenges** covering the entire OWASP Top 10 and beyond. Inspired by OWASP Juice Shop, this app provides a realistic target for practicing web application penetration testing.

> **Included Vulnerabilities:** SQLi, XSS, IDOR, Command Injection, SSRF, XXE, JWT attacks, Broken Auth, Security Misconfiguration, and more.

---

## Quick Start

```bash
git clone https://github.com/aBadRoy/owl-book-shop.git
cd owl-book-shop
npm install
npm start
```

Then open **http://localhost:3000** in your browser.

```bash
# Port conflict?
netstat -ano | findstr :3000

# Reset database
del owlbookshop.db && npm start
```

---

## Login

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@owlbookshop.com` | `admin123` |
| **User** | *(register via the app)* | *(set during registration)* |

---

## Challenge List

| # | Challenge | Category | Difficulty |
|---|-----------|----------|------------|
| 1 | Score Manipulation | API Abuse | Easy |
| 2 | Admin Registration | Broken Auth | Medium |
| 3 | Password Reset via SQLi | Injection | Medium |
| 4 | Access Scoreboard | Recon | Easy |
| 5 | View Hidden Admin Panel | Access Control | Easy |
| 6 | API SQL Injection | Injection | Easy |
| 7 | Login SQL Injection | Injection | Easy |
| 8 | Stored XSS | XSS | Medium |
| 9 | Reflected XSS | XSS | Easy |
| 10 | IDOR Profile Edit | Access Control | Medium |
| 11 | IDOR Order View | Access Control | Medium |
| 12 | Weak JWT Secret | Crypto | Hard |
| 13 | SSRF | Server-Side | Hard |
| 14 | Command Injection | Injection | Hard |
| 15 | XXE | Injection | Hard |

---

## Vulnerability Map

### OWASP Top 10 Coverage

| Category | Vulnerability | Location |
|----------|--------------|----------|
| **A1** Broken Access Control | IDOR on profile & orders | `PUT /api/profile`, `GET /api/orders/:id` |
| **A2** Cryptographic Failures | Weak JWT secret, MD5 passwords | Auth middleware |
| **A3** Injection | SQLi in search, login, reviews | `GET /api/search`, `POST /api/login` |
| **A4** Insecure Design | No rate limiting, no lockout | All auth endpoints |
| **A5** Security Misconfiguration | Debug mode, default creds, stack traces | Global |
| **A6** Vulnerable Components | Outdated deps, exposed debug endpoints | `package.json` |
| **A7** Authentication Failures | Weak password policy, predictable tokens | Auth system |
| **A8** Integrity Failures | Unvalidated file uploads | Image upload |
| **A9** Logging Failures | No security event logging | All endpoints |
| **A10** SSRF | Internal service access via image URL | `image_url` field |

### Additional

| Vulnerability | Location |
|---------------|----------|
| Stored XSS | `POST /api/reviews` |
| Reflected XSS | `GET /api/search` |
| XXE | `POST /api/Feed%26zost.xml` |
| Template Injection | View rendering |

---

## API Reference

### Public

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/books` | List all books |
| GET | `/api/books/:id` | Book details |
| GET | `/api/search?q=` | Search books **(SQLi)** |
| POST | `/api/register` | Register user |
| POST | `/api/login` | Login **(SQLi)** |

### Protected (User)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | View profile |
| PUT | `/api/profile` | Update profile **(IDOR)** |
| GET | `/api/orders` | User orders |
| GET | `/api/orders/:id` | Order details **(IDOR)** |
| POST | `/api/reviews` | Add review **(XSS)** |
| POST | `/api/cart` | Add to cart |
| POST | `/api/checkout` | Place order |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/users` | List users |
| POST | `/api/admin/books` | Add book |
| PUT | `/api/admin/books/:id` | Update book |
| DELETE | `/api/admin/books/:id` | Delete book |
| GET | `/api/admin/challenges` | Challenge progress |

### Hidden

| Method | Endpoint | Vulnerability |
|--------|----------|---------------|
| POST | `/api/Feed%26zost.xml` | **XXE** |
| GET | `/api/track/:id` | **IDOR** |
| GET | `/api/dataerasure` | Data deletion |

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | Node.js + Express |
| Database | SQLite (sqlite3) |
| Authentication | JWT (weak secret: `my-secret-key`) |
| Frontend | HTML5 + Bootstrap 5 |
| Templates | EJS |
| Uploads | Multer |

---

## Project Structure

```
owl-book-shop/
├── server.js              # App entry point
├── database.js            # SQLite init & schema
├── routes/
│   ├── api.js             # REST API endpoints
│   └── views.js           # Page rendering
├── middleware/
│   └── auth.js            # JWT auth middleware
├── ctf-platform/          # Challenge system
├── owl-book-shop/         # Core app logic
├── public/                # Static assets
├── views/                 # EJS templates
├── SPEC.md                # Full technical spec
└── FILE_EXPLANATIONS.txt  # File structure notes
```

---

## Disclaimer

> **FOR EDUCATIONAL PURPOSES ONLY.**
>
> This application contains **deliberate security vulnerabilities** and must **never** be deployed in production or exposed to the internet. Use only in isolated lab environments for authorized security training and research.
>
> The author assumes **zero liability** for any misuse.

---

## License

MIT — see [LICENSE](LICENSE) for details.

---

<p align="center">
  <sub>Created by <strong>BadRoy</strong> · 15 challenges · OWASP Top 10</sub>
</p>
