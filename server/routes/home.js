import { Router } from 'express';

const router = Router();

function requireLogin(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Not logged in.' });
  }
  next();
}

// The illustrated house. Knox-bot keeps the hallway notes, his studio writing and his journal,
// so this just passes requests through.
async function toKnox(body) {
  const r = await fetch(`${process.env.KNOX_BOT_URL}/internal/home`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-secret': process.env.INTERNAL_API_SECRET },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({ error: 'Knox couldn\'t answer just now.' }));
  return { status: r.ok ? 200 : r.status, data };
}

const ACTIONS = ['state', 'add_note', 'remove_note', 'writings', 'toggle', 'presence', 'works', 'music', 'her_writings', 'add_writing', 'remove_writing', 'garden', 'plant', 'tend', 'grimoire', 'add_grimoire', 'remove_grimoire', 'star_count', 'add_star', 'pull_star', 'make_together'];

// POST /api/home { action, ... }
router.post('/', requireLogin, async (req, res) => {
  const body = { ...(req.body || {}) };
  if (!ACTIONS.includes(body.action)) return res.status(400).json({ error: 'Unknown house action.' });
  // The app's own address, so Knox can look at the room pictures it serves.
  const host = req.get('x-forwarded-host') || req.get('host');
  if (body.action === 'state' && host) body.origin = `https://${host}`;
  try {
    const { status, data } = await toKnox(body);
    res.status(status).json(data);
  } catch (err) {
    console.error('Error reaching the house:', err);
    res.status(502).json({ error: 'Knox couldn\'t be reached just now — try again.' });
  }
});

export default router;
