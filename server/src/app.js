import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import applicationRoutes from './routes/applications.js';
import authRoutes from './routes/auth.js';

// The app is built here and started in index.js, so tests can use it without opening a port.
const app = express();

// Only the HireLane front end (CLIENT_URL) may call this API from a browser.
app.use(cors({ origin: env.clientUrl.split(',').map((url) => url.trim()) }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
