const express = require('express');
const router = express.Router();
const path = require('path');

router.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

router.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/login.html'));
});

router.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/register.html'));
});

router.get('/books', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/books.html'));
});

router.get('/book/:id', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/book-detail.html'));
});

router.get('/cart', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/cart.html'));
});

router.get('/checkout', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/checkout.html'));
});

router.get('/orders', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/orders.html'));
});

router.get('/profile', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/profile.html'));
});

router.get('/scoreboard', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/scoreboard.html'));
});

router.get('/challenges', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/challenges.html'));
});

router.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

module.exports = router;
