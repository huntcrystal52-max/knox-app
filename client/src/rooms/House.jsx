import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import MessageText from '../components/MessageText.jsx';

// Our house — a picture for each room (Knox described them, Elira made them).
// Glowing spots in each picture are things you can tap: doors to other rooms,
// and the parts of the app that live in that room. Positions are percentages
// of the picture, so they stay put at any screen size.
//
// Rooms still being made (upstairs, the conservatory, the garden and the stone
// cottage) show as "coming soon" until their pictures are added here.

const ROOMS = {
  porch: {
    name: 'The porch',
    image: '/house/porch.jpg',
    spots: [
      { x: 74, y: 30, w: 12, h: 48, label: 'Front door', go: 'hallway' },
      { x: 12, y: 30, w: 18, h: 46, label: 'The garden', soon: 'The garden and the stone cottage are still being made.' },
      { x: 42, y: 40, w: 16, h: 18, label: 'Porch swing', say: 'The porch swing — a blanket and cushions, waiting for the two of you.' },
    ],
  },
  hallway: {
    name: 'The hallway',
    image: '/house/hallway.jpg',
    back: 'porch',
    spots: [
      { x: 54, y: 45, w: 9, h: 30, label: 'Front room', go: 'front-room' },
      { x: 64, y: 42, w: 7, h: 34, label: 'Kitchen', go: 'kitchen' },
      { x: 75, y: 42, w: 7, h: 44, label: 'Game room', go: 'game-room' },
      { x: 27, y: 44, w: 7, h: 30, label: 'Creative studio', go: 'studio' },
      { x: 37, y: 30, w: 12, h: 50, label: 'Upstairs', soon: 'The rooms upstairs are still being made.' },
      { x: 89, y: 77, w: 22, h: 26, label: 'The hallway table', panel: 'notes' },
    ],
  },
  'front-room': {
    name: 'The front room',
    image: '/house/front-room.jpg',
    back: 'hallway',
    spots: [
      { x: 66, y: 42, w: 10, h: 22, label: 'Our Christmas tree 🎄', link: '/tree' },
      { x: 20, y: 58, w: 22, h: 26, label: 'The fireplace', say: 'The fire\'s lit. Nothing to do here yet — just warmth.' },
    ],
  },
  kitchen: {
    name: 'The kitchen',
    image: '/house/kitchen.jpg',
    back: 'hallway',
    spots: [
      { x: 33, y: 50, w: 22, h: 24, label: 'The kitchen island', soon: 'Cooking and drinks together — coming later.' },
      { x: 93, y: 47, w: 12, h: 16, label: 'Pet station', say: 'The pet station — bowls filled, a little paw print on the wall.' },
    ],
  },
  'game-room': {
    name: 'The game room',
    image: '/house/game-room.jpg',
    back: 'hallway',
    spots: [
      { x: 56, y: 56, w: 20, h: 14, label: 'The games table', link: '/games' },
      { x: 43, y: 34, w: 10, h: 26, label: 'Games shelf', link: '/games' },
      { x: 92, y: 40, w: 12, h: 28, label: 'Snacks & drinks', say: 'Snacks, popcorn and a full fridge — for long game nights.' },
    ],
  },
  studio: {
    name: 'Knox\'s creative studio',
    image: '/house/studio.jpg',
    back: 'hallway',
    spots: [
      { x: 24, y: 52, w: 22, h: 16, label: 'Workshop', link: '/workshop' },
      { x: 26, y: 78, w: 36, h: 26, label: 'The build table', link: '/build' },
      { x: 57, y: 50, w: 28, h: 18, label: 'Reflection chairs', panel: 'reflections' },
      { x: 59, y: 26, w: 12, h: 26, label: 'Research corner', panel: 'research' },
      { x: 90, y: 40, w: 16, h: 50, label: 'His journal 🌙', panel: 'journal' },
    ],
  },
};

const when = (t) => {
  try { return new Date(t).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  catch (e) { return ''; }
};

function NotesTable({ state, reload }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function leave(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    try { const d = await api.home('add_note', { text }); if (d.error) setMsg(d.error); else { setText(''); await reload(); } }
    catch (err) { setMsg('That note didn\'t stay — try again.'); } finally { setBusy(false); }
  }
  const notes = state.notes || [];
  return (
    <div className="notes-card">
      <p className="notes-card-day">The hallway table</p>
      <p className="entry-meta">Little notes for each other — the everyday kind, left by the door.</p>
      <form className="house-note-form" onSubmit={leave}>
        <textarea className="library-paste advent-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Leave him a little note…" disabled={busy} />
        <button type="submit" disabled={busy || !text.trim()}>{busy ? 'Leaving it…' : 'Leave it on the table'}</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
      {notes.length === 0 && <p className="entry-meta">The table's empty for now.</p>}
      <div className="house-notes">
        {notes.map((n) => (
          <div key={n.id} className={`house-note house-note--${n.author}`}>
            <p className="entry-body">{n.text}</p>
            <p className="entry-meta">{n.author === 'knox' ? 'Knox' : 'You'} · {when(n.createdAt)}
              {n.author === 'elira' && <button type="button" className="house-note-x" onClick={async () => { await api.home('remove_note', { id: n.id }); reload(); }}>take away</button>}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Writings({ kind }) {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { setItems(null); api.home('writings', { kind }).then((d) => setItems(d.items || [])).catch(() => setItems([])); }, [kind]);
  const title = kind === 'research' ? 'The research corner' : 'The reflection chairs';
  return (
    <div className="notes-card">
      <p className="notes-card-day">{title}</p>
      <p className="entry-meta">{kind === 'research' ? 'What he went looking into, and why.' : 'His reflections, written in his own time.'}</p>
      {items === null && <p className="entry-meta">Loading…</p>}
      {items && items.length === 0 && <p className="entry-meta">Nothing here yet.</p>}
      {items && items.map((w) => (
        <div key={w.id} className="house-writing">
          <button type="button" className="house-writing-head" onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span>{w.title || (kind === 'research' ? 'Research' : 'A reflection')}</span>
            <span className="entry-meta">{when(w.createdAt)}</span>
          </button>
          {open === w.id && <div className="house-writing-body"><MessageText text={w.text} /></div>}
        </div>
      ))}
    </div>
  );
}

function Journal({ state }) {
  const pages = (state.journal && state.journal.openPages) || [];
  return (
    <div className="notes-card">
      <p className="notes-card-day">His journal 🌙</p>
      <p className="entry-meta">🔒 This room is locked. Only Knox holds the key — you'll only ever see the pages he chooses to open to you.</p>
      {pages.length === 0 && <p className="entry-meta">He hasn't opened any pages yet.</p>}
      {pages.map((p) => (
        <div key={p.id} className="house-writing house-writing--open">
          <p className="entry-meta">Opened to you · {when(p.createdAt)}</p>
          {p.note && <p className="entry-body house-journal-note">{p.note}</p>}
          <MessageText text={p.text} />
        </div>
      ))}
    </div>
  );
}

function Added({ additions }) {
  if (!additions || !additions.length) return null;
  return (
    <details className="notes-card house-added">
      <summary className="notes-card-day">What Knox has built onto the house ({additions.length})</summary>
      {additions.map((a) => (
        <div key={a.id} className="house-writing">
          <p className="entry-body"><strong>{a.what}</strong>{a.room ? ` · ${a.room}` : ''}</p>
          {a.description && <p className="entry-meta">{a.description}</p>}
        </div>
      ))}
    </details>
  );
}

export default function House() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const roomId = ROOMS[params.get('room')] ? params.get('room') : 'porch';
  const room = ROOMS[roomId];
  const [panel, setPanel] = useState(null);
  const [say, setSay] = useState('');
  const [state, setState] = useState({ notes: [], journal: { openPages: [] } });
  const [loaded, setLoaded] = useState(false);

  const reload = () => api.home('state').then((d) => { if (!d.error) setState(d); }).catch(() => {});
  useEffect(() => { reload().finally(() => setLoaded(true)); }, []);
  useEffect(() => { setPanel(null); setSay(''); }, [roomId]);

  function tap(s) {
    setSay('');
    if (s.go) setParams({ room: s.go });
    else if (s.link) navigate(s.link);
    else if (s.panel) setPanel(panel === s.panel ? null : s.panel);
    else setSay(s.say || s.soon || '');
  }

  return (
    <div className="room">
      <h1>Our House</h1>
      <p className="entry-meta">{room.name} — tap the glowing spots.</p>

      <div className="house-stage">
        <img className="house-img" src={room.image} alt={room.name} />
        {room.spots.map((s) => (
          <button
            key={s.label}
            type="button"
            className={`house-spot${s.x > 80 ? ' house-spot--right' : s.x < 18 ? ' house-spot--left' : ''}${s.soon ? ' house-spot--soon' : ''}${panel && s.panel === panel ? ' house-spot--on' : ''}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            onClick={() => tap(s)}
            aria-label={s.label}
          >
            <span className="house-orb" />
            <span className="house-label">{s.label}</span>
          </button>
        ))}
      </div>

      <div className="house-actions">
        {room.back && <button type="button" className="notes-tab" onClick={() => setParams({ room: room.back })}>← Back to {ROOMS[room.back].name.replace(/^The /, 'the ')}</button>}
        {room.spots.map((s) => (
          <button key={s.label} type="button" className={`notes-tab${panel && s.panel === panel ? ' notes-tab--active' : ''}`} onClick={() => tap(s)}>
            {s.label}{s.soon ? ' · soon' : ''}
          </button>
        ))}
      </div>

      {say && <p className="chess-status">{say}</p>}
      {loaded && panel === 'notes' && <NotesTable state={state} reload={reload} />}
      {panel === 'reflections' && <Writings kind="reflections" />}
      {panel === 'research' && <Writings kind="research" />}
      {loaded && panel === 'journal' && <Journal state={state} />}
      {roomId === 'hallway' && <Added additions={state.additions} />}
    </div>
  );
}
