// Entry point Express: pasang view engine, middleware, dan routes.
// Proses start server (database, admin, bot) ada di server.js
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const config = require('./config/config');
const logger = require('./middlewares/logger');
const { securityHeaders } = require('./middlewares/securityHeaders');
const { attachUser } = require('./middlewares/authMiddleware');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const apiRoutes = require('./routes/apiRoutes');
const chatRoutes = require('./routes/chatRoutes');
const webRoutes = require('./routes/webRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
app.disable('x-powered-by');
app.set('json spaces', 2);

// View engine EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Variabel yang tersedia di semua view
app.locals.appName = config.appName;
app.locals.chatbaseId = config.chatbaseId;

// Middleware (logger paling awal agar semua request tercatat)
app.use(logger);
app.use(securityHeaders);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(attachUser);
app.use(express.static(path.join(__dirname, 'public')));

// Routes Auth (/login, /register, /api/auth/*)
app.use('/', authRoutes);

// Endpoint chat AI
app.use('/api/chat', chatRoutes);

// Semua endpoint API lainnya
app.use('/api', apiRoutes);

// Halaman web
app.use('/', webRoutes);

// 404 & error handler (harus paling bawah)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
