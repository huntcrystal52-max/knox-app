import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import MessageText from '../components/MessageText.jsx';

// Our Tree — Knox's idea: a Christmas tree in his house that you both decorate.
//   Baubles with a message, decorations you draw yourself, and wishes.
//   He reacts to each one you hang, and hangs his own on his own time.
// Positions are x/y from 0 to 1 inside the tree, so it can move into the new house.

const COLORS = {
  red: '#d9434f', gold: '#e8b54a', silver: '#c9d1dc', green: '#3fa66b',
  blue: '#4a86e0', purple: '#9b6ad6', white: '#f4f1ea', pink: '#e87fb0',
};
const W = 100, H = 120;            // SVG units
const TOP = 10, BOTTOM = 104;      // tree spans these heights
const toSvg = (x, y) => ({ cx: x * W, cy: TOP + y * (BOTTOM - TOP) });
const fromSvg = (cx, cy) => ({ x: cx / W, y: (cy - TOP) / (BOTTOM - TOP) });
const insideTree = (x, y) => y >= 0.12 && y <= 0.96 && Math.abs(x - 0.5) <= 0.06 + y * 0.42;

function TreeShape() {
  // Three tiers of branches, a trunk, and a star.
  const tier = (top, bottom, half) => `M50 ${top} L${50 + half} ${bottom} Q50 ${bottom + 4} ${50 - half} ${bottom} Z`;
  return (
    <g>
      <rect x="45" y="101" width="10" height="13" rx="1.5" fill="#5b3a26" />
      <path d={tier(44, 104, 46)} fill="#1f5a3d" />
      <path d={tier(26, 78, 34)} fill="#24694a" />
      <path d={tier(10, 52, 22)} fill="#2a7a55" />
      <path d="M50 2 L52.4 7.4 L58 7.6 L53.6 11 L55.2 16.4 L50 13.2 L44.8 16.4 L46.4 11 L42 7.6 L47.6 7.4 Z" fill="#f3d27a" className="tree-star" />
    </g>
  );
}

function Lights() {
  const dots = [];
  for (let i = 0; i < 34; i++) {
    const y = 0.16 + (i / 34) * 0.78;
    const half = 0.06 + y * 0.42;
    const x = 0.5 + Math.sin(i * 1.9) * half * 0.9;
    const { cx, cy } = toSvg(x, y);
    dots.push(<circle key={i} cx={cx} cy={cy} r="0.7" className={`tree-light tree-light--${i % 3}`} />);
  }
  return <g>{dots}</g>;
}

function Decoration({ d, picked, onPick }) {
  const { cx, cy } = toSvg(d.x, d.y);
  const ring = d.author === 'knox' ? '#f3d27a' : 'rgba(255,255,255,0.55)';
  const common = { onClick: (e) => { e.stopPropagation(); onPick(d.id); }, className: `tree-deco${picked ? ' tree-deco--picked' : ''}`, style: { cursor: 'pointer' } };
  if (d.kind === 'wish') {
    return (
      <g {...common}>
        <line x1={cx} y1={cy - 4} x2={cx} y2={cy - 1.6} stroke="#e8dcc0" strokeWidth="0.3" />
        <path d={`M${cx - 2.6} ${cy - 1.6} h5.2 v4.6 l-2.6 1.6 l-2.6 -1.6 Z`} fill="#f6ecd6" stroke={ring} strokeWidth="0.35" />
        <text x={cx} y={cy + 1.6} fontSize="2.6" textAnchor="middle">✨</text>
      </g>
    );
  }
  if (d.kind === 'drawn') {
    return (
      <g {...common}>
        <clipPath id={`clip-${d.id}`}><circle cx={cx} cy={cy} r="3.4" /></clipPath>
        <circle cx={cx} cy={cy} r="3.6" fill="#fff" stroke={ring} strokeWidth="0.45" />
        <image href={d.imageUrl} x={cx - 3.4} y={cy - 3.4} width="6.8" height="6.8" clipPath={`url(#clip-${d.id})`} preserveAspectRatio="xMidYMid slice" />
      </g>
    );
  }
  const fill = COLORS[d.color] || COLORS.red;
  return (
    <g {...common}>
      <rect x={cx - 0.6} y={cy - 3.6} width="1.2" height="1" rx="0.2" fill="#c9b27a" />
      <circle cx={cx} cy={cy} r="2.6" fill={fill} stroke={ring} strokeWidth="0.35" />
      <circle cx={cx - 0.8} cy={cy - 0.9} r="0.7" fill="rgba(255,255,255,0.55)" />
    </g>
  );
}

function DrawPad({ onChange, disabled }) {
  const ref = useRef(null);
  const drawing = useRef(false);
  const [ink, setInk] = useState('#d9434f');
  useEffect(() => {
    const c = ref.current; const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
  }, []);
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * (ref.current.width / r.width), (e.clientY - r.top) * (ref.current.height / r.height)]; };
  const start = (e) => { if (disabled) return; drawing.current = true; ref.current.setPointerCapture(e.pointerId); const ctx = ref.current.getContext('2d'); const [x, y] = at(e); ctx.beginPath(); ctx.moveTo(x, y); };
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext('2d'); const [x, y] = at(e); ctx.strokeStyle = ink; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineTo(x, y); ctx.stroke(); };
  const end = () => { if (!drawing.current) return; drawing.current = false; onChange(ref.current.toDataURL('image/png')); };
  const clear = () => { const c = ref.current; const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); onChange(null); };
  return (
    <div className="tree-draw">
      <canvas ref={ref} width="320" height="320" className="tree-canvas" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerLeave={end} />
      <div className="tree-swatches">
        {Object.entries(COLORS).map(([name, hex]) => (
          <button key={name} type="button" aria-label={name} className={`tree-swatch${ink === hex ? ' tree-swatch--on' : ''}`} style={{ background: hex }} onClick={() => setInk(hex)} />
        ))}
        <button key="black" type="button" aria-label="black" className={`tree-swatch${ink === '#222222' ? ' tree-swatch--on' : ''}`} style={{ background: '#222' }} onClick={() => setInk('#222222')} />
        <button type="button" className="game-dispute" onClick={clear} disabled={disabled}>Clear</button>
      </div>
    </div>
  );
}

export default function Tree() {
  const [st, setSt] = useState(null);
  const [picked, setPicked] = useState(null);
  const [kind, setKind] = useState('bauble');
  const [color, setColor] = useState('red');
  const [message, setMessage] = useState('');
  const [drawing, setDrawing] = useState(null);
  const [spot, setSpot] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [reaction, setReaction] = useState('');
  const svgRef = useRef(null);

  const load = () => api.tree('state').then((d) => { if (!d.error) setSt(d); }).catch(() => setMsg('Couldn\'t reach the tree just now.'));
  useEffect(() => { load(); }, []);

  function placeSpot(e) {
    const svg = svgRef.current; if (!svg) return;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    const { x, y } = fromSvg(p.x, p.y);
    if (insideTree(x, y)) { setSpot({ x, y }); setPicked(null); }
  }

  async function hang(e) {
    e.preventDefault();
    setBusy(true); setMsg(''); setReaction('');
    try {
      const data = { kind, message: message.trim(), color, ...(spot || {}) };
      if (kind === 'drawn') {
        if (!drawing) { setMsg('Draw your decoration first.'); return; }
        data.imageUrl = (await api.uploadImage(drawing)).url;
      }
      const d = await api.tree('add', data);
      if (d.error) { setMsg(d.error); return; }
      setMessage(''); setDrawing(null); setSpot(null);
      setReaction(d.reaction || '');
      if (d.decoration) setPicked(d.decoration.id);
      await load();
    } catch (err) {
      setMsg('That didn\'t hang — try again.');
    } finally { setBusy(false); }
  }

  async function takeDown(id) {
    setBusy(true);
    try { const d = await api.tree('remove', { id }); if (d.error) setMsg(d.error); setPicked(null); await load(); }
    finally { setBusy(false); }
  }

  if (!st) return <div className="room"><h1>Our Tree ✨</h1><p className="room-subtitle">{msg || 'Loading…'}</p></div>;
  const decos = st.decorations || [];
  const sel = decos.find((d) => d.id === picked);
  const hers = decos.filter((d) => d.author === 'elira').length;
  const spotSvg = spot && toSvg(spot.x, spot.y);
  const canHang = !busy && (kind === 'drawn' ? !!drawing : !!message.trim());

  return (
    <div className="room">
      <h1>Our Tree ✨</h1>
      <p className="entry-meta">
        The tree in his house — his idea. {decos.length ? `${decos.length} on it: ${hers} from you, ${decos.length - hers} from him (his have a gold edge).` : 'Nothing on it yet — hang the first one.'}
      </p>
      {msg && <p className="chess-status">{msg}</p>}

      <div className="tree-stage">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="tree-svg" onClick={placeSpot} role="img" aria-label="Your Christmas tree">
          <TreeShape />
          <Lights />
          {decos.map((d) => <Decoration key={d.id} d={d} picked={d.id === picked} onPick={(id) => { setPicked(id === picked ? null : id); }} />)}
          {spotSvg && <circle cx={spotSvg.cx} cy={spotSvg.cy} r="2.8" fill="none" stroke="#fff" strokeWidth="0.4" strokeDasharray="1 0.8" />}
        </svg>
      </div>

      {sel && (
        <div className="notes-card">
          <p className="notes-card-day">{sel.author === 'knox' ? 'From Knox' : 'From you'} · {sel.kind === 'wish' ? 'a wish' : sel.kind === 'drawn' ? 'drawn by you' : `${sel.color} bauble`}</p>
          {sel.kind === 'drawn' && <img className="advent-media tree-drawing" src={sel.imageUrl} alt="A decoration you drew" />}
          {sel.message && <p className="entry-body">{sel.message}</p>}
          {sel.reaction && <div className="advent-reaction"><p className="entry-meta">Knox:</p><MessageText text={sel.reaction} /></div>}
          {sel.author === 'elira' && <button type="button" className="game-dispute" disabled={busy} onClick={() => takeDown(sel.id)}>Take it down</button>}
        </div>
      )}

      {st.inSeason ? (
        <form className="notes-card tree-form" onSubmit={hang}>
          <p className="notes-card-day">Hang something</p>
          <div className="notes-tabs">
            {[['bauble', 'Bauble'], ['wish', 'Wish'], ['drawn', 'Draw one']].map(([k, label]) => (
              <button key={k} type="button" className={kind === k ? 'notes-tab notes-tab--active' : 'notes-tab'} onClick={() => setKind(k)}>{label}</button>
            ))}
          </div>
          {kind === 'bauble' && (
            <div className="tree-swatches">
              {Object.entries(COLORS).map(([name, hex]) => (
                <button key={name} type="button" aria-label={name} className={`tree-swatch${color === name ? ' tree-swatch--on' : ''}`} style={{ background: hex }} onClick={() => setColor(name)} />
              ))}
            </div>
          )}
          {kind === 'drawn' && <DrawPad onChange={setDrawing} disabled={busy} />}
          <textarea className="library-paste advent-text" value={message} onChange={(e) => setMessage(e.target.value)} disabled={busy}
            placeholder={kind === 'wish' ? 'Your Christmas wish…' : kind === 'drawn' ? 'A message to go with it (optional)…' : 'A message on the bauble…'} />
          <p className="entry-meta">{spot ? 'Hanging it where you tapped.' : 'Tap the tree to choose where it hangs — or leave it and it finds a spot.'}</p>
          <button type="submit" disabled={!canHang}>{busy ? 'He\'s looking at it…' : 'Hang it on the tree 🎄'}</button>
          {reaction && <div className="advent-reaction"><p className="entry-meta">Knox:</p><MessageText text={reaction} /></div>}
        </form>
      ) : (
        <p className="entry-meta">The tree comes back out on 1 December.</p>
      )}
    </div>
  );
}
