import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import resumeRoutes from './routes/resumes.js';
import analyzeRoutes from './routes/analyze.js';
import jobsRoutes from './routes/jobs.js';
import careerRoutes from './routes/career.js';

let dbConnectPromise: Promise<typeof mongoose> | null = null;

/**
 * Connects to MongoDB and caches the connection promise across serverless invocations.
 */
export async function connectDatabase(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    const err: any = new Error('Server database configuration is missing.');
    err.status = 500;
    console.error('MONGODB_URI environment variable is not configured.');
    throw err;
  }
  if (!dbConnectPromise) {
    dbConnectPromise = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 10000 })
      .catch((err) => {
        dbConnectPromise = null;
        throw err;
      });
  }
  return dbConnectPromise;
}

const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
]
  .filter(Boolean)
  .map((host) => `https://${host}`);

const allowedOrigins = new Set([
  ...configuredOrigins,
  ...vercelOrigins,
  'http://localhost:5173'
]);

const app = express();

// Trust Vercel's reverse proxy so express-rate-limit reads client IPs accurately
app.set('trust proxy', 1);

// Security headers with Helmet
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration: allow same-origin requests, configured origins, Vercel URLs, and local dev
app.use((req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const isSameOrigin = Boolean(
    origin && host && (origin === `https://${host}` || origin === `http://${host}`)
  );

  cors({
    origin: (reqOrigin, callback) => {
      if (!reqOrigin || isSameOrigin || allowedOrigins.has(reqOrigin)) {
        return callback(null, true);
      }
      if (process.env.NODE_ENV !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(reqOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${reqOrigin} not allowed by CORS`));
    },
    credentials: true
  })(req, res, next);
});

app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Ensure MongoDB connection is ready in serverless environments before handling API routes
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  if (mongoose.connection.readyState === 1) return next();
  if (!process.env.MONGODB_URI) {
    return res.status(500).json({ error: 'Server database configuration is missing.' });
  }
  try {
    await connectDatabase();
    next();
  } catch (err) {
    next(err);
  }
});

// 1. General API Rate Limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again later.' }
});
app.use('/api/', generalLimiter);

// 2. Strict Auth Rate Limiter (Brute force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login or registration attempts. Please try again in 15 minutes.' }
});
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/google', authLimiter);

// 3. AI & Upload Rate Limiter (Resource exhaustion protection)
const uploadAiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many upload or AI requests. Please wait a few moments before trying again.' }
});
app.use('/api/analyze/upload', uploadAiLimiter);
app.use('/api/analyze/ai-suggestions', uploadAiLimiter);
app.use('/api/analyze/ai-rewrite', uploadAiLimiter);

// Health check
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'resumeiq-api', timestamp: new Date() }));

// Mount feature routers
app.use('/api/auth', authRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/analyze', analyzeRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/career', careerRoutes);

// Centralized error handling
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Handle Multer file upload errors gracefully
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: `File too large. Maximum allowed size is ${process.env.MAX_UPLOAD_MB || 5}MB.` });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // Handle custom file filter or validation errors
  if (err?.message?.includes('Only PDF') || err?.message?.includes('supported.')) {
    return res.status(400).json({ error: err.message });
  }

  // Handle malformed JSON request bodies
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }

  // Handle CORS rejections
  if (typeof err?.message === 'string' && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ error: 'Cross-origin request blocked.' });
  }

  // Handle MongoDB duplicate key errors
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }

  // Handle Mongoose validation / cast errors
  if (err?.name === 'ValidationError' || err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid request data.' });
  }

  // Handle database connectivity / timeout failures without leaking connection strings
  if (
    err?.name === 'MongooseServerSelectionError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongoTimeoutError'
  ) {
    console.error('Database connection error:', err?.message || err);
    return res.status(503).json({ error: 'Database service unavailable. Please try again later.' });
  }

  const status = err?.status || 500;
  const message = status === 500 ? 'Internal server error' : err.message;
  if (status >= 500) {
    console.error('Unhandled request error:', err);
  }
  res.status(status).json({ error: message });
});

export default app;
