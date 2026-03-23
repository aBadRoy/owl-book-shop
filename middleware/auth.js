const jwt = require('jsonwebtoken');

const JWT_SECRET = 'my-secret-key';

function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (req.cookies && req.cookies.token) {
        req.user = jwt.verify(req.cookies.token, JWT_SECRET);
        return next();
    }

    if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
            return next();
        } catch (err) {
            return res.status(401).json({ error: 'Invalid token' });
        }
    }

    return res.status(401).json({ error: 'Authentication required' });
}

function optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (req.cookies && req.cookies.token) {
        try {
            req.user = jwt.verify(req.cookies.token, JWT_SECRET);
        } catch (err) {
        }
    } else if (token) {
        try {
            req.user = jwt.verify(token, JWT_SECRET);
        } catch (err) {
        }
    }

    next();
}

function requireAdmin(req, res, next) {
    authenticateToken(req, res, () => {
        if (req.user && req.user.role === 'admin') {
            return next();
        }
        res.status(403).json({ error: 'Admin access required' });
    });
}

module.exports = { JWT_SECRET, authenticateToken, optionalAuth, requireAdmin };
