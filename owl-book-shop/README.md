# 🦉 OWL-SEC | Cyberpunk Bookshop

> **⚠️ FOR EDUCATIONAL PURPOSES ONLY ⚠️**

## Overview

A vulnerable web application for penetration testing training. Contains **19 vulnerabilities** across **4 difficulty levels**.

## Test Accounts

```
admin / admin123
superadmin / super123  
john_doe / user123
```

## Quick Start

```bash
cd owl-book-shop
npm install
npm start
```

Visit **http://localhost:3000**

## Levels

| Level | Vulnerabilities |
|-------|-----------------|
| 🟢 EASY | SQLi, XSS basics |
| 🟡 MEDIUM | IDOR, Path Traversal, SSRF, LFI, RFI, Rate Limit |
| 🔴 HARD | Command Injection, RBAC Bypass, DOM XSS |
| 💀 IMPOSSIBLE | Cloud ACL, Host Header, NoSQLi, Excessive Privileges |

## Vulnerability Categories

### Injection
- SQL Injection (GET/POST)
- Command Injection
- NoSQL Injection

### Access Control
- IDOR
- RBAC Bypass
- Missing Authorization
- Excessive Privileges

### Server-Side
- SSRF
- Path Traversal
- LFI/RFI

### Client-Side
- Reflected XSS
- Stored XSS
- DOM-based XSS

### Other
- Rate Limit Bypass
- Cloud ACL Misconfiguration
- Host Header Attack
- Referrer Injection

## Endpoints

Explore `/level/easy`, `/level/medium`, `/level/hard`, `/level/impossible` for targets.

## Tools

- Burp Suite
- SQLMap
- curl
- OWASP ZAP

## Disclaimer

For authorized testing and education only.
