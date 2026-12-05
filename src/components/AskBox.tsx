import { useEffect, useState } from 'react';
import { Sparkle } from '@phosphor-icons/react';

export interface AskResult { want: string[]; source: 'all' | 'collab' | 'original'; types: string[]; note: string }

/** "Describe what you want" box. Only appears when the server says the AI helper is switched on. */
export function AskBox({ onResult }: { onResult: (r: AskResult) => void }) {
  const [enabled, setEnabled] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/ask').then(r => (r.ok ? r.json() : null)).then(d => { if (alive && d?.enabled === true) setEnabled(true); }).catch(() => { /* no server here: stay hidden */ });
    return () => { alive = false; };
  }, []);
  if (!enabled) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setNote(null);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
      const d = await r.json();
      if (!r.ok) { setNote({ ok: false, text: d.error ?? 'That did not work. Use the buttons above.' }); return; }
      onResult(d as AskResult);
      setNote({ ok: true, text: d.note || 'Done. The plan below is updated.' });
    } catch { setNote({ ok: false, text: 'Could not reach the AI helper. Use the buttons above.' }); }
    finally { setBusy(false); }
  }

  return (
    <form className="ask" onSubmit={submit}>
      <label htmlFor="ask" className="cap"><Sparkle weight="fill" aria-hidden="true" /> Or say it in your own words</label>
      <div className="ask-row">
        <input id="ask" type="text" maxLength={240} autoComplete="off" placeholder="e.g. anime collabs and anything spooky, outfits only" value={text} onChange={e => setText(e.target.value)} />
        <button type="submit" className="btn ghost" disabled={busy || text.trim().length < 3}>{busy ? 'Thinking' : 'Set it up'}</button>
      </div>
      {note && <p className={note.ok ? 'ask-note' : 'field-error'} role="status">{note.text}</p>}
    </form>
  );
}
