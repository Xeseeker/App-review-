const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { appRouter, adminRouter } = require('./routes/appRoutes');
const { categoryRouter, adminCategoryRouter } = require('./routes/categoryRoutes');
const { contentRouter, adminContentRouter } = require('./routes/contentRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const allowedOrigins = (process.env.ADMIN_ORIGIN || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5173')).split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(helmet());
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); callback(new Error('Origin is not allowed by CORS.')); }, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '200kb' }));
app.use((request, response, next) => {
  const startedAt = Date.now();
  response.on('finish', () => console.info(JSON.stringify({ level: 'info', message: 'http_request', method: request.method, path: request.path, statusCode: response.statusCode, durationMs: Date.now() - startedAt })));
  next();
});
app.use(rateLimit({ windowMs: 15 * 60_000, limit: 500, standardHeaders: true, legacyHeaders: false }));
app.get('/api/health', (request, response) => response.json({ status: 'ok', app: 'Appora API', timestamp: new Date().toISOString() }));
app.use('/api/apps', appRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/content', contentRouter);
app.use('/api/admin/content', adminContentRouter);
app.use('/api/admin/categories', adminCategoryRouter);
app.use('/api/admin', adminRouter);
app.use((request, response) => response.status(404).json({ error: { message: 'Route not found.' } }));
app.use(errorHandler);

module.exports = app;
