const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const { initializeDatabase } = require('./database');
const apiRoutes = require('./routes/api');
const viewRoutes = require('./routes/views');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

app.use(cors({
    origin: true,
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', apiRoutes);
app.use('/', viewRoutes);

app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({
        error: 'Internal Server Error',
        message: err.message,
        stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined
    });
});

initializeDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`
        ╔═══════════════════════════════════════════════════════════╗
        ║                                                           ║
        ║   🦉  OWASP Owl Book Shop - Vulnerable Application  🦉    ║
        ║                                                           ║
        ║   Server running on: http://localhost:${PORT}               ║
        ║                                                           ║
        ║   ⚠️  FOR EDUCATIONAL PURPOSES ONLY  ⚠️                  ║
        ║   Do not deploy this application to production!          ║
        ║                                                           ║
        ╚═══════════════════════════════════════════════════════════╝
        `);
    });
}).catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});

module.exports = app;
