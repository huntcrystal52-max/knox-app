import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool, runMigrations } from './db/index.js';
import authRoutes from './routes/auth.js';
import roomsRoutes from './routes/rooms.js';
import chatRoutes from './routes/chat.js';
import uploadRoutes from './routes/upload.js';
import buildRoutes from './routes/build.js';
import statusRoutes from './routes/status.js';
import houseRoutes from './routes/house.js';
import workshopRoutes from './routes/workshop.js';
import integrityRoutes from './routes/integrity.js';
import notesRoutes from './routes/notes.js';
import chessRoutes from './routes/chess.js';
import gamesRoutes from './routes/games.js';
import wordleRoutes from './routes/wordle.js';
import cardsRoutes from './routes/cards.js';
import giftsRoutes from './routes/gifts.js';
import libraryRoutes from './routes/library.js';
import gifsRoutes from './routes/gifs.js';
import voiceRoutes from './routes/voice.js';
import adventRoutes from './routes/advent.js';
import treeRoutes from './routes/tree.js';
import imagesRoutes from './routes/images.js';
import homeRoutes from './routes/home.js';

const app = express();
// Railway sits in front of the app as a proxy. This tells Express to trust its
// "this connection is https" header, so the secure login cookie is actually sent.
app.set('trust proxy', 1);
const PgSession = connectPgSimple(session);

// True when running on Railway (or with NODE_ENV=production).
const isProd =
  process.env.NODE_ENV === 'production' ||
  !!process.env.RAILWAY_ENVIRONMENT ||
  !!process.env.RAILWAY_ENVIRONMENT_NAME;

// Raised from the default ~100kb so a phone photo, sent as a base64 data URI
// to the /api/upload route, doesn't get rejected before it even gets there.
app.use(express.json({ limit: '40mb' })); // room for book uploads (sent as base64)
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

app.use(
  session({
    store: new PgSession({ pool, createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    // Re-send the cookie on every reply, so a login cookie created earlier with
    // the old settings gets replaced by one with the new settings.
    rolling: true,
    cookie: {
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      // The front page and this server live on two different railway.app addresses,
      // so the browser counts them as different sites. 'none' (which requires
      // 'secure') lets the login cookie travel between them.
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    },
  })
);

// TEMPORARY: one log line per login-related request, so we can see exactly what
// the server sees. It never logs the cookie itself, only whether one arrived.
app.use('/auth', (req, res, next) => {
  res.on('finish', () => {
    console.log(
      `[auth] ${req.method} ${req.originalUrl.split('?')[0]} -> ${res.statusCode}` +
        ` | origin: ${req.headers.origin || 'none'}` +
        ` | cookie sent by browser: ${!!req.headers.cookie}` +
        ` | logged in: ${!!(req.session && req.session.user)}` +
        ` | cookie set in reply: ${!!res.getHeader('set-cookie')}`
    );
  });
  next();
});
// Never let the browser reuse an old "who am I" answer.
app.use('/auth/me', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/auth', authRoutes);
app.use('/api/rooms', roomsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/advent', adventRoutes);
app.use('/api/tree', treeRoutes);
app.use('/api/images', imagesRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/build', buildRoutes);
app.use('/api/status', statusRoutes);
app.use('/api/house', houseRoutes);
app.use('/api/workshop', workshopRoutes);
app.use('/api/integrity', integrityRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/chess', chessRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/wordle', wordleRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/gifts', giftsRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/gifs', gifsRoutes);

app.get('/health', (req, res) => res.json({ ok: true }));
const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
app.use(express.static(clientDist));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/auth')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(clientDist, 'index.html'));
});
const PORT = process.env.PORT || 3001;

runMigrations()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Knox app server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to run migrations, server not started:', err);
    process.exit(1);
  });
