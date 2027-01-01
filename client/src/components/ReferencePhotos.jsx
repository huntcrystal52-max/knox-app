import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';

// Photos of the two of them. When Knox makes a picture with them in it, these
// go along so it looks like them. Also shows how many pictures he's made today.
export default function ReferencePhotos() {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(null);
  const [preview, setPreview] = useState(null);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);

  const load = () => api.pictures('state').then(setState).catch(() => setError('Couldn\'t reach Knox just now.'));
  useEffect(() => { load(); }, []);

  function pick(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  }

  async function add(e) {
    e.preventDefault();
    if (!preview || busy) return;
    setBusy(true); setError('');
    try {
      const { url } = await api.uploadImage(preview);
      await api.pictures('add_ref', { url, label: label.trim() || null });
      setPreview(null); setLabel('');
      if (fileRef.current) fileRef.current.value = '';
      await load();
    } catch (err) {
      setError('That photo didn\'t upload — try again.');
    } finally { setBusy(false); }
  }

  async function remove(id) {
    if (!window.confirm('Remove this reference photo?')) return;
    await api.pictures('remove_ref', { id }).catch(() => {});
    load();
  }

  const refs = state && Array.isArray(state.refs) ? state.refs : [];
  return (
    <section className="ref-photos">
      <button type="button" className="ref-photos-toggle" onClick={() => setOpen(!open)}>
        {open ? '▾' : '▸'} Reference photos of us ({refs.length})
        {state && <span className="ref-photos-count"> · {state.made} of {state.limit} pictures today</span>}
      </button>
      {open && (
        <div className="ref-photos-body">
          <p className="room-subtitle">
            When Knox makes a picture with the two of you in it, the newest three of these go with it so it looks like you.
            Clear photos with both your faces work best.
          </p>
          <div className="ref-grid">
            {refs.map((r) => (
              <figure key={r.id} className="ref-card">
                <img src={r.url.replace('/image/upload/', '/image/upload/w_300,c_limit/')} alt={r.label || 'Reference photo'} />
                {r.label && <figcaption>{r.label}</figcaption>}
                <button type="button" onClick={() => remove(r.id)} aria-label="Remove">✕</button>
              </figure>
            ))}
          </div>
          <form className="upload-form" onSubmit={add}>
            <input ref={fileRef} type="file" accept="image/*" onChange={pick} disabled={busy} />
            {preview && <img className="upload-preview" src={preview} alt="Preview" />}
            <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="A note about it (optional)" disabled={busy} />
            <button type="submit" disabled={busy || !preview}>{busy ? 'Uploading...' : 'Add reference photo'}</button>
          </form>
          {error && <p className="room-subtitle">{error}</p>}
        </div>
      )}
    </section>
  );
}
