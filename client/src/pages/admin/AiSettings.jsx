import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import PageBar from '../../components/PageBar.jsx';
import { askYes } from '../../components/Ask.jsx';

const ABOUT = {
  claude: {
    name: 'Claude', job: 'Marks the longer written answers, and everything with a picture, table or code. It also marks a short answer when Groq is not sure or has reached its limit. This one costs money: about 1 to 2 cents for each answer, and less when a class answers the same question together.',
    link: 'https://platform.claude.com/settings/keys', where: 'the Claude Console', first: 'Add some credit under Billing first, and leave automatic top-up off, so it can never cost more than you paid in.',
  },
  groq: { name: 'Groq', job: 'Marks short, simple answers (1 or 2 marks) and explains multiple-choice questions. Free, with a limit of about 100 requests a day for the whole school. Marking works only while Claude is connected too.', link: 'https://console.groq.com/keys', where: 'the Groq Console' },
  openrouter: { name: 'OpenRouter', job: 'Explains multiple-choice questions when Groq has reached its limit. Free, with a daily limit.', link: 'https://openrouter.ai/settings/keys', where: 'OpenRouter' },
};

// The keys of the AI services. Super admins only. A saved key is never shown again.
export default function AiSettings() {
  const [services, setServices] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => api('/admin/ai').then((d) => setServices(d.services)).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  if (!services) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  return (
    <div className="board ai-settings">
      <PageBar title="AI settings" />
      <section className="panel stack">
        <p>Each AI service gives you a key. Paste it here once. It works like a password, so do not send it to anyone. The account must belong to an adult.</p>
        <p className="muted small">Claude and Groq get the question, the mark scheme and the student's answer, but not the student's name. OpenRouter only gets the question.</p>
      </section>
      {services.map((s) => <Service key={s.name} s={s} reload={load} />)}
    </div>
  );
}

function Service({ s, reload }) {
  const about = ABOUT[s.name];
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState('');
  const send = async (method, body) => {
    setBusy(true);
    setError('');
    try {
      await api(`/admin/ai/${s.name}`, { method, body });
      setKey('');
      setChanging(false);
      await reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const used = `Used ${s.calls} ${s.calls === 1 ? 'time' : 'times'} this month${s.cost === null ? '' : `, about $${s.cost.toFixed(2)}`}.`;
  return (
    <section className="panel stack" aria-labelledby={`ai-${s.name}`}>
      <div className="row spread">
        <h2 id={`ai-${s.name}`}>{about.name}</h2>
        <b className={s.connected && !s.problem ? 'ok-text' : 'muted'}>{s.problem ? 'Not working' : s.connected ? 'Connected' : 'Not connected'}</b>
      </div>
      <p>{about.job}</p>
      {s.problem && <p className="error">{s.problem}</p>}
      {s.connected && <p className="muted small">{used} Model: {s.model}.</p>}
      {(!s.connected || s.problem || changing) ? (
        <>
          <p className="muted small">Make a key in <a href={about.link} target="_blank" rel="noopener noreferrer">{about.where}</a>. {about.first}</p>
          <form className="row" onSubmit={(e) => { e.preventDefault(); send('PUT', { key }); }}>
            <label className="grow">{about.name} key<input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} required /></label>
            <button className="btn primary" disabled={busy || !key.trim()}>{busy ? 'Checking…' : 'Save'}</button>
          </form>
        </>
      ) : (
        <div className="row">
          <button type="button" className="btn sm" onClick={() => setChanging(true)}>Change the key</button>
          {!s.from_host && <button type="button" className="btn sm" disabled={busy} onClick={async () => { if (await askYes(`Remove the ${about.name} key? ${s.name === 'claude' ? 'Students will mark their written answers themselves.' : s.name === 'groq' ? 'Claude will mark the short answers too. Saved explanations stay.' : 'Saved explanations stay.'}`)) send('DELETE'); }}>Remove</button>}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}
