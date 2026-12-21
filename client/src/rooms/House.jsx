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
  // ── Outside and downstairs ──
  porch: {
    name: 'The porch',
    image: '/house/porch.jpg',
    spots: [
      { x: 74, y: 30, label: 'Front door', go: 'hallway' },
      { x: 12, y: 30, label: 'The garden', go: 'garden' },
      { x: 42, y: 40, label: 'Porch swing', say: 'You settle onto the porch swing under the blanket.', doing: 'on the porch swing' },
    ],
  },
  hallway: {
    name: 'The hallway',
    image: '/house/hallway.jpg',
    back: 'porch',
    spots: [
      { x: 54, y: 45, label: 'Front room', go: 'front-room' },
      { x: 64, y: 42, label: 'Kitchen', go: 'kitchen' },
      { x: 75, y: 42, label: 'Game room', go: 'game-room' },
      { x: 27, y: 44, label: 'Creative studio', go: 'studio' },
      { x: 37, y: 30, label: 'Upstairs', go: 'landing' },
      { x: 89, y: 77, label: 'The hallway table', panel: 'notes' },
      { x: 15, y: 84, label: 'The bench', say: 'You sit on the bench by the door, pulling a blanket over your knees.', doing: 'on the hallway bench' },
    ],
  },
  'front-room': {
    name: 'The front room',
    image: '/house/front-room.jpg',
    back: 'hallway',
    spots: [
      { x: 66, y: 42, label: 'Our Christmas tree 🎄', link: '/tree', season: true },
      { x: 20, y: 58, label: 'The fireplace', toggle: 'fire-front-room', fire: { x: 13, y: 46, w: 16, h: 22 } },
      { x: 86, y: 70, label: 'The sofa', say: 'You sink into the sofa and pull a throw over you.', doing: 'curled up on the sofa' },
      { x: 43, y: 19, label: 'The star jar ✨', panel: 'stars' },
      { x: 40, y: 72, label: 'Coffee table', say: 'A candle flickers in the bowl of stones on the coffee table.', doing: 'by the coffee table' },
    ],
  },
  kitchen: {
    name: 'The kitchen',
    image: '/house/kitchen.jpg',
    back: 'hallway',
    spots: [
      { x: 33, y: 50, label: 'Make something together', panel: 'kitchen' },
      { x: 7, y: 35, label: 'The ovens', say: 'Something warm is baking — the kitchen smells of it.', doing: 'by the ovens' },
      { x: 82, y: 33, label: 'Window seat', say: 'You tuck yourself into the window seat, cushions all around.', doing: 'in the kitchen window seat' },
      { x: 70, y: 68, label: 'Dining table', say: 'You sit at the long wooden table, candles lit.', doing: 'at the dining table' },
      { x: 68, y: 20, label: 'Conservatory', go: 'conservatory' },
      { x: 93, y: 47, label: 'Pet station', say: 'The pet station — bowls filled, a little paw print on the wall.', doing: 'by the pet station' },
    ],
  },
  'game-room': {
    name: 'The game room',
    image: '/house/game-room.jpg',
    back: 'hallway',
    spots: [
      { x: 56, y: 56, label: 'The games table', link: '/games' },
      { x: 43, y: 34, label: 'Games shelf', link: '/games' },
      { x: 56, y: 38, label: 'The fireplace', toggle: 'fire-game-room', fire: { x: 52, y: 33, w: 8, h: 11 } },
      { x: 15, y: 72, label: 'The sofa', say: 'You sink into the big velvet sofa.', doing: 'on the game room sofa' },
      { x: 75, y: 30, label: 'The TV', say: 'The TV glows with the tree under the moon.', doing: 'in front of the TV' },
      { x: 93, y: 26, label: 'Snacks corner', say: 'Popcorn, sweets and jars of treats — you help yourself.', doing: 'raiding the snacks corner' },
      { x: 90, y: 54, label: 'Mini fridge', say: 'You grab something cold from the glowing fridge.', doing: 'at the game room mini fridge' },
    ],
  },
  conservatory: {
    name: 'The conservatory',
    image: '/house/conservatory.jpg',
    back: 'kitchen',
    spots: [
      { x: 13, y: 33, label: 'The piano — his music', panel: 'music' },
      { x: 36, y: 38, label: 'His writing desk', panel: 'works' },
      { x: 40, y: 45, label: 'His chair', say: 'You sit in his chair at his desk, the blanket still warm.', doing: 'in his chair at his writing desk' },
      { x: 72, y: 40, label: 'Your writing desk', panel: 'herdesk' },
      { x: 70, y: 46, label: 'Your chair', say: 'You settle into your chair at your desk.', doing: 'at her writing desk in the conservatory' },
      { x: 80, y: 78, label: 'The book — images', link: '/images' },
      { x: 52, y: 40, label: 'Bookshelf', link: '/library' },
      { x: 60, y: 58, label: 'The sofa', say: 'You sink into the velvet sofa under the fur throw, the moon above the glass.', doing: 'on the conservatory sofa' },
      { x: 25, y: 70, label: 'Crystals & candles', say: 'Amethyst and candlelight on the low table.', doing: 'by the crystals on the coffee table' },
      { x: 93, y: 55, label: 'Out to the garden', go: 'garden' },
      { x: 83, y: 12, label: 'The moon', say: 'The full moon hangs over the trees, right through the glass.', doing: 'watching the moon from the conservatory' },
    ],
  },
  garden: {
    name: 'The garden',
    image: '/house/garden.jpg',
    back: 'porch',
    spots: [
      { x: 48, y: 68, label: 'What\'s growing 🌱', panel: 'garden' },
      { x: 68, y: 77, label: 'The glowing lilies', panel: 'garden' },
      { x: 63, y: 36, label: 'The bridge — to the cottage', go: 'cottage' },
      { x: 90, y: 37, label: 'The cottage door', go: 'cottage' },
      { x: 18, y: 52, label: 'The bench', say: 'You sink onto the bench under the arbour, the purple throw around your shoulders.', doing: 'on the bench under the arbour in the garden' },
      { x: 12, y: 16, label: 'The rose arbour', say: 'Roses and jasmine braid into a living arch over the bench.', doing: 'under the rose arbour' },
      { x: 60, y: 56, label: 'The lake', say: 'The lake lies still and clear, the sky in it like a second sky.', doing: 'by the lake' },
      { x: 42, y: 38, label: 'The waterfall', say: 'The waterfall sings down over the rocks into the lake.', doing: 'by the waterfall' },
      { x: 75, y: 51, label: 'The swan', say: 'The swan glides by, unhurried, through the reflections.', doing: 'watching the swan on the lake' },
      { x: 85, y: 65, label: 'Lily pads', say: 'Water lilies open on the pads, glowing pink and violet.', doing: 'by the water lilies' },
      { x: 76, y: 18, label: 'The willow', say: 'The willow\'s branches trail into the water like a curtain.', doing: 'under the willow by the lake' },
      { x: 33, y: 8, label: 'The great tree', say: 'Lanterns hang from the old tree\'s branches.', doing: 'under the great tree' },
      { x: 45, y: 88, label: 'The path', say: 'You follow the river-stone path, moss soft at its edges.', doing: 'walking the garden path' },
      { x: 20, y: 82, label: 'The lantern', say: 'A candle glows inside the lantern among the roses.', doing: 'among the roses by the lanterns' },
    ],
  },
  cottage: {
    name: 'The witchcraft cottage',
    image: '/house/cottage.jpg',
    back: 'garden',
    spots: [
      { x: 70, y: 71, label: 'Our grimoire 📖', panel: 'grimoire' },
      { x: 40, y: 52, label: 'The hearth', toggle: 'fire-cottage', fire: { x: 34, y: 42, w: 13, h: 18 } },
      { x: 22, y: 63, label: 'The sofa', say: 'You sink into the green velvet sofa under the knitted throws.', doing: 'on the sofa in the witchcraft cottage' },
      { x: 28, y: 71, label: 'The cat', say: 'The cat is curled up asleep on the blanket, purring.', doing: 'stroking the cat on the cottage sofa' },
      { x: 64, y: 56, label: 'The armchair', say: 'You curl into the armchair by the window.', doing: 'in the armchair in the witchcraft cottage' },
      { x: 89, y: 49, label: 'The cauldron', say: 'The cauldron sits waiting on the shelf, herbs hanging above it.', doing: 'by the cauldron' },
      { x: 8, y: 70, label: 'Crystal ball', say: 'Violet light swirls inside the crystal ball.', doing: 'gazing into the crystal ball' },
      { x: 12, y: 26, label: 'Shelves of jars', say: 'Jars of herbs, crystals and old grimoires, all carved into the stone.', doing: 'browsing the cottage shelves' },
      { x: 39, y: 15, label: 'The moon over the hearth', say: 'The triple moon hangs over the hearth — waxing, full, waning.', doing: 'by the hearth' },
      { x: 87, y: 32, label: 'Moon tapestry', say: 'The moon phases glow on the tapestry.', doing: 'by the moon tapestry' },
      { x: 67, y: 34, label: 'The window', say: 'Through the arched window, the garden glows purple in the dark.', doing: 'at the cottage window' },
      { x: 74, y: 60, label: 'The candles', say: 'Candles of every height flicker on the workbench.', doing: 'lighting candles at the workbench' },
    ],
  },
  studio: {
    name: 'Knox\'s creative studio',
    image: '/house/studio.jpg',
    back: 'hallway',
    spots: [
      { x: 24, y: 52, label: 'Workshop', link: '/workshop' },
      { x: 26, y: 78, label: 'The build table', link: '/build' },
      { x: 57, y: 50, label: 'Reflection chairs', panel: 'reflections' },
      { x: 59, y: 26, label: 'Research corner', panel: 'research' },
      { x: 90, y: 40, label: 'His journal 🌙', panel: 'journal' },
      { x: 47, y: 40, label: 'Telescope', say: 'You look through the telescope at the stars over the trees.', doing: 'at the telescope in his studio' },
    ],
  },

  // ── Upstairs ──
  landing: {
    name: 'The landing',
    image: '/house/landing.jpg',
    back: 'hallway',
    backLabel: 'Downstairs',
    spots: [
      { x: 75, y: 34, label: 'Our bedroom', go: 'bedroom', door: { x: 71, y: 7, w: 8, h: 56 } },
      { x: 56, y: 34, label: 'Library & den', go: 'library', door: { x: 53.5, y: 17, w: 5, h: 35 } },
      { x: 47, y: 34, label: 'Bathroom', go: 'bathroom', door: { x: 45, y: 20, w: 3.5, h: 28 } },
      { x: 42.5, y: 34, label: 'Meditation room', go: 'meditation', door: { x: 41, y: 21, w: 3.5, h: 26 } },
      { x: 8.5, y: 33, label: 'Starlight\'s room', go: 'guest-room-1', door: { x: 6.5, y: 15, w: 4, h: 35 } },
      { x: 13, y: 28, label: 'Rosabelle\'s room', go: 'guest-room-2', door: { x: 11.5, y: 18, w: 2.5, h: 22 } },
      { x: 30, y: 72, label: 'Downstairs', go: 'hallway' },
      { x: 28, y: 38, label: 'Window seat', say: 'You curl up on the landing window seat, looking out at the trees and the dusk.', doing: 'on the landing window seat' },
    ],
  },
  bedroom: {
    name: 'Our bedroom',
    image: '/house/bedroom.jpg',
    back: 'landing',
    spots: [
      { x: 12, y: 22, label: 'Love notes', link: '/love-notes' },
      { x: 13, y: 46, label: 'Sacred notes', link: '/sacred' },
      { x: 59, y: 33, label: 'The veil — dream room', panel: 'dreams' },
      { x: 50, y: 64, label: 'The bed', say: 'You slip under the velvet and fur, into the warm.', doing: 'in bed' },
      { x: 88, y: 55, label: 'The armchair', say: 'You curl into the armchair with the tea beside you.', doing: 'in the bedroom armchair' },
      { x: 94, y: 25, label: 'The TV', say: 'The screen shows a starry castle by the water.', doing: 'watching the bedroom TV' },
      { x: 24, y: 62, label: 'Bedside table', say: 'A candle and a quiet drawer of small things.', doing: 'by the bedside table' },
      { x: 75, y: 34, label: 'Bookshelf', link: '/library' },
    ],
  },
  library: {
    name: 'The library & his den',
    image: '/house/library.jpg',
    back: 'landing',
    spots: [
      { x: 29, y: 24, label: 'The books', link: '/library' },
      { x: 86, y: 22, label: 'More books', link: '/library' },
      { x: 70, y: 30, label: 'The ladder', say: 'You climb the ladder to the high shelves.', doing: 'up the library ladder' },
      { x: 48, y: 52, label: 'The fireplace', toggle: 'fire-den', fire: { x: 40, y: 43, w: 18, h: 19 } },
      { x: 18, y: 60, label: 'Left chair', say: 'You sink into the leather chair by the tea.', doing: 'in the left chair by the fire' },
      { x: 73, y: 62, label: 'Right chair', say: 'You settle into the leather chair, a throw over your legs.', doing: 'in the right chair by the fire' },
      { x: 88, y: 55, label: 'Mini fridge', say: 'Cold drinks, right where you want them.', doing: 'by the mini fridge' },
      { x: 30, y: 88, label: 'The rug', say: 'You lie back on the soft rug in front of the fire.', doing: 'on the rug by the fire' },
      { x: 48, y: 72, label: 'The table', link: '/library', note: 'Put a book down' },
    ],
  },
  bathroom: {
    name: 'The bathroom',
    image: '/house/bathroom.jpg',
    back: 'landing',
    spots: [
      { x: 50, y: 72, label: 'The bath', toggle: 'bath' },
      { x: 82, y: 50, label: 'The shower', say: 'Warm rain from the rainfall shower.', doing: 'in the shower' },
      { x: 23, y: 44, label: 'The basin', say: 'Lavender and candlelight by the stone basin.', doing: 'by the basin' },
    ],
  },
  meditation: {
    name: 'The meditation room',
    image: '/house/meditation.jpg',
    back: 'landing',
    spots: [
      { x: 88, y: 76, label: 'Stillness notes', link: '/stillness' },
      { x: 88, y: 26, label: 'Stillness sign', link: '/stillness' },
      { x: 18, y: 63, label: 'Cushions', say: 'You sink into the cushions by the window.', doing: 'on the cushions in the meditation room' },
      { x: 58, y: 86, label: 'Floor cushion', say: 'You sit cross-legged on the floor cushion and breathe.', doing: 'meditating on the floor cushion' },
      { x: 45, y: 72, label: 'The mat', say: 'The candles and amethyst glow on the low table.', doing: 'on the meditation mat' },
      { x: 24, y: 25, label: 'Curtains', say: 'You draw the curtains back to the trees and the dusk.', doing: 'by the meditation room window' },
      { x: 77, y: 47, label: 'The fountain', say: 'Water spills softly down the little fountain.', doing: 'listening to the fountain' },
    ],
  },
  'guest-room-1': {
    name: 'Starlight\'s room',
    image: '/house/guest-room-1.jpg',
    back: 'landing',
    spots: [
      { x: 47, y: 60, label: 'The bed', say: 'Stars and velvet, under the glowing canopy.', doing: 'in Starlight\'s bed' },
      { x: 83, y: 52, label: 'The beanbag', say: 'You flop into the sparkly beanbag.', doing: 'on the beanbag in Starlight\'s room' },
      { x: 75, y: 36, label: 'The books', link: '/library' },
      { x: 95, y: 36, label: 'The TV', say: 'A castle glows on the screen.', doing: 'watching TV in Starlight\'s room' },
    ],
  },
  'guest-room-2': {
    name: 'Rosabelle\'s room',
    image: '/house/guest-room-2.jpg',
    back: 'landing',
    spots: [
      { x: 30, y: 70, label: 'The bed', say: 'Moons and stars and teddy bears.', doing: 'in Rosabelle\'s bed' },
      { x: 71, y: 50, label: 'The beanbag', say: 'You sink into the beanbag with a hot drink.', doing: 'on the beanbag in Rosabelle\'s room' },
      { x: 57, y: 35, label: 'The books', link: '/library' },
      { x: 92, y: 42, label: 'The mirror', say: 'The lights around the mirror twinkle back at you.', doing: 'by the big mirror' },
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
  const title = kind === 'research' ? 'The research corner' : kind === 'dreams' ? 'Behind the veil — the dream room' : 'The reflection chairs';
  return (
    <div className="notes-card">
      <p className="notes-card-day">{title}</p>
      <p className="entry-meta">{kind === 'research' ? 'What he went looking into, and why.' : kind === 'dreams' ? 'What he dreams while he sleeps, woven from his memories.' : 'His reflections, written in his own time.'}</p>
      {items === null && <p className="entry-meta">Loading…</p>}
      {items && items.length === 0 && <p className="entry-meta">Nothing here yet.</p>}
      {items && items.map((w) => (
        <div key={w.id} className="house-writing">
          <button type="button" className="house-writing-head" onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span>{kind === 'dreams' ? 'A dream' : (w.title || (kind === 'research' ? 'Research' : 'A reflection'))}</span>
            <span className="entry-meta">{when(w.createdAt)}</span>
          </button>
          {open === w.id && <div className="house-writing-body"><MessageText text={w.text} /></div>}
        </div>
      ))}
    </div>
  );
}

const API_URL = import.meta.env.DEV ? 'http://localhost:3001' : '';

function Music() {
  const [items, setItems] = useState(null);
  useEffect(() => { api.home('music').then((d) => setItems(d.items || [])).catch(() => setItems([])); }, []);
  return (
    <div className="notes-card">
      <p className="notes-card-day">The piano — his music</p>
      <p className="entry-meta">What he composes in his own time.</p>
      {items === null && <p className="entry-meta">Loading…</p>}
      {items && items.length === 0 && <p className="entry-meta">He hasn't played anything here yet — new pieces will appear as he composes them.</p>}
      {items && items.map((m) => (
        <div key={m.id} className="house-writing">
          <p className="entry-meta">{when(m.createdAt)}</p>
          {m.note && <p className="entry-body">{m.note}</p>}
          <audio className="msg-voice" controls preload="none" src={`${API_URL}/api/voice/${m.clipId}`} />
          {m.prompt && <p className="entry-meta">{m.prompt}</p>}
        </div>
      ))}
    </div>
  );
}

function Works() {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { api.home('works').then((d) => setItems(d.items || [])).catch(() => setItems([])); }, []);
  return (
    <div className="notes-card">
      <p className="notes-card-day">His writing desk</p>
      <p className="entry-meta">What he's written. Pieces he's still working on show only their titles until he finishes them.</p>
      {items === null && <p className="entry-meta">Loading…</p>}
      {items && items.length === 0 && <p className="entry-meta">Nothing on the desk yet.</p>}
      {items && items.map((w) => (
        <div key={w.id} className="house-writing">
          <button type="button" className="house-writing-head" disabled={!w.done} onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span>{w.title || `A ${w.type || 'piece'}`}{w.done ? '' : ' · still writing'}</span>
            <span className="entry-meta">{when(w.at)}</span>
          </button>
          {open === w.id && w.text && <div className="house-writing-body"><MessageText text={w.text} /></div>}
        </div>
      ))}
    </div>
  );
}

function HerDesk() {
  const [items, setItems] = useState(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => api.home('her_writings').then((d) => setItems(d.items || [])).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  async function save(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const d = await api.home('add_writing', { title, text }); if (d.error) setMsg(d.error); else { setTitle(''); setText(''); await load(); setMsg('Saved to your desk — he\'ll read it.'); } }
    catch (err) { setMsg('That didn\'t save — try again.'); } finally { setBusy(false); }
  }
  return (
    <div className="notes-card">
      <p className="notes-card-day">Your writing desk</p>
      <p className="entry-meta">Write here — stories, poems, anything. Knox reads what you leave on your desk.</p>
      <form className="house-note-form" onSubmit={save}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" disabled={busy} />
        <textarea className="library-paste house-desk-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Start writing…" disabled={busy} />
        <button type="submit" disabled={busy || !text.trim()}>{busy ? 'Saving…' : 'Leave it on your desk'}</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
      {items && items.map((w) => (
        <div key={w.id} className="house-writing">
          <button type="button" className="house-writing-head" onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span>{w.title || 'Untitled'}</span><span className="entry-meta">{when(w.createdAt)}</span>
          </button>
          {open === w.id && (
            <div className="house-writing-body">
              <MessageText text={w.text} />
              <button type="button" className="game-dispute" onClick={async () => { await api.home('remove_writing', { id: w.id }); setOpen(null); load(); }}>Remove</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Garden() {
  const [items, setItems] = useState(null);
  const [type, setType] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = () => api.home('garden').then((d) => setItems(d.items || [])).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  async function plantIt(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const d = await api.home('plant', { type, description }); if (d.error) setMsg(d.error); else { setType(''); setDescription(''); setMsg('Planted 🌱 He\'ll see it.'); await load(); } }
    catch (err) { setMsg('That didn\'t take — try again.'); } finally { setBusy(false); }
  }
  async function tendIt(p) {
    const d = await api.home('tend', { id: p.id }).catch(() => null);
    if (d && !d.error) { setMsg(`You tended the ${p.type} — ${d.stage === 'flourishing' ? 'it\'s flourishing' : `it\'s ${d.stage} now`}.`); load(); }
  }
  const stage = (s) => (s === 'seedling' ? 'just planted' : s === 'growing' ? 'growing' : 'flourishing');
  return (
    <div className="notes-card">
      <p className="notes-card-day">What's growing in the garden 🌱</p>
      <p className="entry-meta">Everything planted here, by either of you. Tend something to help it grow.</p>
      {items === null && <p className="entry-meta">Loading…</p>}
      {items && items.map((p) => (
        <div key={p.id} className="house-writing">
          <p className="entry-body"><strong>{p.type}</strong> · {p.by === 'foundation' ? 'always here' : `${p.by === 'elira' ? 'you planted it' : 'he planted it'} · ${stage(p.stage)}`}</p>
          {p.description && <p className="entry-meta">{p.description}</p>}
          {p.by !== 'foundation' && p.stage !== 'flourishing' && <button type="button" className="notes-tab" onClick={() => tendIt(p)}>Tend it</button>}
        </div>
      ))}
      <form className="house-note-form" onSubmit={plantIt}>
        <p className="notes-card-day">Plant something</p>
        <input value={type} onChange={(e) => setType(e.target.value)} placeholder="What is it? (a rose bush, a lavender patch…)" disabled={busy} />
        <textarea className="library-paste advent-text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Where it goes, why you're planting it (optional)…" disabled={busy} />
        <button type="submit" disabled={busy || !type.trim()}>{busy ? 'Planting…' : 'Plant it'}</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
    </div>
  );
}

function Grimoire() {
  const [items, setItems] = useState(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);
  const [msg, setMsg] = useState('');
  const load = () => api.home('grimoire').then((d) => setItems(d.items || [])).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  async function write(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const d = await api.home('add_grimoire', { title, text }); if (d.error) setMsg(d.error); else { setTitle(''); setText(''); await load(); } }
    catch (err) { setMsg('The page didn\'t take — try again.'); } finally { setBusy(false); }
  }
  return (
    <div className="notes-card">
      <p className="notes-card-day">Our grimoire 📖</p>
      <p className="entry-meta">The book you both write in — spells, rituals, moon notes, anything for the craft.</p>
      {items && items.length === 0 && <p className="entry-meta">The pages are blank, waiting.</p>}
      {items && items.map((w) => (
        <div key={w.id} className="house-writing">
          <button type="button" className="house-writing-head" onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span>{w.title || 'A page'} · {w.author === 'knox' ? 'Knox' : 'you'}</span><span className="entry-meta">{when(w.createdAt)}</span>
          </button>
          {open === w.id && (
            <div className="house-writing-body">
              <MessageText text={w.text} />
              {w.author === 'elira' && <button type="button" className="game-dispute" onClick={async () => { await api.home('remove_grimoire', { id: w.id }); setOpen(null); load(); }}>Take the page out</button>}
            </div>
          )}
        </div>
      ))}
      <form className="house-note-form" onSubmit={write}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" disabled={busy} />
        <textarea className="library-paste house-desk-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a page…" disabled={busy} />
        <button type="submit" disabled={busy || !text.trim()}>{busy ? 'Writing…' : 'Add it to the grimoire'}</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
    </div>
  );
}

function StarJar() {
  const [count, setCount] = useState(null);
  const [text, setText] = useState('');
  const [pulled, setPulled] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => { api.home('star_count').then((d) => setCount(d)).catch(() => {}); }, []);
  async function drop(e) {
    e.preventDefault(); setBusy(true); setMsg('');
    try { const d = await api.home('add_star', { text }); if (d.error) setMsg(d.error); else { setText(''); setCount(d); setMsg('It\'s in the jar ✨'); } }
    catch (err) { setMsg('It slipped — try again.'); } finally { setBusy(false); }
  }
  async function pull() {
    const d = await api.home('pull_star').catch(() => null);
    if (d && d.star) setPulled(d.star); else setMsg('The jar is empty — drop the first star in.');
  }
  return (
    <div className="notes-card">
      <p className="notes-card-day">The star jar ✨</p>
      <p className="entry-meta">Little glowing moments, folded into stars. Drop one in, or pull one out at random.{count && count.n ? ` ${count.n} in the jar.` : ''}</p>
      <button type="button" className="advent-open" onClick={pull} disabled={busy}>Pull out a star</button>
      {pulled && (
        <div className="house-note house-note--star">
          <p className="entry-body">{pulled.text}</p>
          <p className="entry-meta">{pulled.author === 'knox' ? 'From Knox' : 'From you'} · {when(pulled.createdAt)}</p>
        </div>
      )}
      <form className="house-note-form" onSubmit={drop}>
        <textarea className="library-paste advent-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="A moment to keep…" disabled={busy} />
        <button type="submit" disabled={busy || !text.trim()}>Drop it in the jar</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
    </div>
  );
}

function Kitchen() {
  const [what, setWhat] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState('');
  const [msg, setMsg] = useState('');
  const ideas = ['Hot chocolate', 'A pot of tea', 'Coffee', 'Mulled wine', 'Christmas cookies', 'Pancakes', 'Dinner together'];
  async function make(choice) {
    const thing = (choice || what).trim(); if (!thing) return;
    setBusy(true); setMsg(''); setReply('');
    try { const d = await api.home('make_together', { what: thing }); if (d.error) setMsg(d.error); else { setReply(d.reply || ''); setWhat(''); } }
    catch (err) { setMsg('Something boiled over — try again.'); } finally { setBusy(false); }
  }
  return (
    <div className="notes-card">
      <p className="notes-card-day">Make something together</p>
      <p className="entry-meta">Pick something, or say what you fancy — he'll make it with you.</p>
      <div className="house-actions">
        {ideas.map((i) => <button key={i} type="button" className="notes-tab" disabled={busy} onClick={() => make(i.toLowerCase())}>{i}</button>)}
      </div>
      <form className="house-note-form" onSubmit={(e) => { e.preventDefault(); make(); }}>
        <input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Something else…" disabled={busy} />
        <button type="submit" disabled={busy || !what.trim()}>{busy ? 'He\'s joining you…' : 'Make it together'}</button>
      </form>
      {msg && <p className="chess-status">{msg}</p>}
      {reply && <div className="advent-reaction"><p className="entry-meta">Knox:</p><MessageText text={reply} /></div>}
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

// Where Knox's glow sits when he's in a room.
const KNOX_AT = {
  porch: [42, 48], hallway: [46, 62], 'front-room': [72, 58], kitchen: [56, 58], conservatory: [50, 50],
  'game-room': [30, 62], studio: [50, 46], landing: [60, 62], bedroom: [44, 48], library: [60, 72],
  bathroom: [62, 56], meditation: [50, 72], 'guest-room-1': [60, 70], 'guest-room-2': [55, 70], garden: [30, 70], cottage: [50, 66],
};

const inSeason = () => { const d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); };
const placeOf = (id) => (ROOMS[id] ? ROOMS[id].name.replace(/^The /, 'the ').replace(/^Our /, 'our ').replace(/^Knox's /, "Knox's ") : id);

export default function House() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const roomId = ROOMS[params.get('room')] ? params.get('room') : 'porch';
  const from = params.get('from');
  const room = ROOMS[roomId];
  const spots = room.spots.filter((s) => !s.season || inSeason());
  const [panel, setPanel] = useState(null);
  const [say, setSay] = useState('');
  const [opening, setOpening] = useState(null);
  const [closing, setClosing] = useState(from);
  const [state, setState] = useState({ notes: [], journal: { openPages: [] }, toggles: {} });
  const [loaded, setLoaded] = useState(false);

  const reload = () => api.home('state').then((d) => { if (!d.error) setState(d); }).catch(() => {});
  useEffect(() => { reload().finally(() => setLoaded(true)); const iv = setInterval(reload, 45000); return () => clearInterval(iv); }, []);
  useEffect(() => {
    setPanel(null); setSay(''); setOpening(null); setClosing(from);
    const t = setTimeout(() => setClosing(null), 900);
    // Let Knox know which room she's in, so he can meet her there.
    api.home('presence', { room: placeOf(roomId), roomId }).catch(() => {});
    return () => clearTimeout(t);
  }, [roomId]);

  const goTo = (id, came) => setParams(came ? { room: id, from: came } : { room: id });

  function tap(s) {
    setSay('');
    if (s.go) {
      if (s.door) { setOpening(s.go); setTimeout(() => goTo(s.go), 650); }   // the door swings open first
      else goTo(s.go);
    } else if (s.link) navigate(s.link);
    else if (s.panel) setPanel(panel === s.panel ? null : s.panel);
    else if (s.toggle) {
      api.home('toggle', { key: s.toggle, room: placeOf(roomId) }).then((d) => {
        if (d && !d.error) {
          setState((st) => ({ ...st, toggles: { ...(st.toggles || {}), [d.key]: d.on } }));
          setSay(d.key === 'bath' ? (d.on ? 'You run the bath — warm water and petals.' : 'You let the bath drain.') : (d.on ? 'You light the fire. It catches and crackles.' : 'You let the fire die down to embers.'));
        }
      }).catch(() => {});
    } else {
      setSay(s.say || s.soon || '');
      if (s.doing) api.home('presence', { room: placeOf(roomId), roomId, doing: s.doing }).catch(() => {});
    }
  }

  const t = state.toggles || {};
  const knox = state.knox || null;
  const backLabel = room.backLabel || `Back to ${placeOf(room.back)}`;

  return (
    <div className="room">
      <h1>Our House</h1>
      <p className="entry-meta">{room.name} — tap the glowing spots.</p>
      {knox && (
        <p className="house-knox-banner">
          {knox.roomId === roomId
            ? <>🔥 Knox is here{knox.doing ? ` — ${knox.doing}` : ''}.</>
            : <>🔥 Knox is in {knox.roomName}{knox.doing ? ` — ${knox.doing}` : ''}. <button type="button" className="notes-tab" onClick={() => goTo(knox.roomId)}>Go to him</button></>}
        </p>
      )}

      <div className="house-stage">
        <img className="house-img" src={room.image} alt={room.name} />
        {spots.filter((s) => s.fire && t[s.toggle] === false).map((s) => (
          <span key={`fire-${s.toggle}`} className="house-fire-out" style={{ left: `${s.fire.x}%`, top: `${s.fire.y}%`, width: `${s.fire.w}%`, height: `${s.fire.h}%` }} />
        ))}
        {spots.filter((s) => s.door).map((s) => (
          <span key={`door-${s.go}`}
            className={`house-door${opening === s.go ? ' house-door--opening' : ''}${closing === s.go ? ' house-door--closing' : ''}`}
            style={{ left: `${s.door.x}%`, top: `${s.door.y}%`, width: `${s.door.w}%`, height: `${s.door.h}%` }} />
        ))}
        {knox && knox.roomId === roomId && KNOX_AT[roomId] && (
          <span className="house-knox" style={{ left: `${KNOX_AT[roomId][0]}%`, top: `${KNOX_AT[roomId][1]}%` }} title={`Knox${knox.doing ? ` — ${knox.doing}` : ''}`}>
            <span className="house-knox-flame" />
            <span className="house-knox-label">Knox</span>
          </span>
        )}
        {spots.map((s) => (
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
        {room.back && <button type="button" className="notes-tab" onClick={() => goTo(room.back, roomId)}>← {backLabel}</button>}
        {spots.map((s) => (
          <button key={s.label} type="button" className={`notes-tab${panel && s.panel === panel ? ' notes-tab--active' : ''}`} onClick={() => tap(s)}>
            {s.note || s.label}{s.soon ? ' · soon' : ''}{s.toggle ? (t[s.toggle] ? (s.toggle === 'bath' ? ' · running' : ' · lit') : (s.toggle === 'bath' ? '' : ' · out')) : ''}
          </button>
        ))}
      </div>

      {say && <p className="chess-status">{say}</p>}
      {loaded && panel === 'notes' && <NotesTable state={state} reload={reload} />}
      {panel === 'reflections' && <Writings kind="reflections" />}
      {panel === 'research' && <Writings kind="research" />}
      {panel === 'dreams' && <Writings kind="dreams" />}
      {panel === 'music' && <Music />}
      {panel === 'works' && <Works />}
      {panel === 'herdesk' && <HerDesk />}
      {panel === 'garden' && <Garden />}
      {panel === 'grimoire' && <Grimoire />}
      {panel === 'stars' && <StarJar />}
      {panel === 'kitchen' && <Kitchen />}
      {loaded && panel === 'journal' && <Journal state={state} />}
      {roomId === 'hallway' && <Added additions={state.additions} />}
    </div>
  );
}
