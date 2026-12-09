import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { DMark } from '../components/Logo.jsx';
import Icon from '../components/Icon.jsx';
import SubjectPicker, { ClassSelect, GradeSelect, choicesProblem } from '../components/SubjectPicker.jsx';

// The subjects, drawn as stations on the brand panel's metro line (colour = the subject's line).
const ROUTE = [
  ['9618', 'A Level Computer Science', '#7fa6ff'],
  ['9701', 'A Level Chemistry', '#4cc487'],
  ['9700', 'A Level Biology', '#ff6b66'],
  ['9609', 'A Level Business', '#ffa35c'],
  ['0478', 'IGCSE Computer Science', '#7fa6ff'],
  ['0620', 'IGCSE Chemistry', '#4cc487'],
];

// Split layout: brand panel with the subject route on one side, form card on the other.
// /login and /signup share this page; ?next=… is kept when switching so the visitor ends up where they wanted.
export default function Login({ mode = 'login' }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const go = (path) => navigate(path + search);
  return (
    <div className="auth-page">
      <section className="auth-brand" aria-hidden="true">
        <div className="auth-brand-top">
          <span className="auth-plate"><DMark size={30} /></span>
          <span>
            <b>Next Level</b>
            <small>Dombit International School</small>
          </span>
        </div>
        <div className="auth-brand-copy">
          <h2>Next Level for IGCSE and A&nbsp;Level</h2>
          <p>Cambridge past papers, marked against the real mark schemes, with your teacher by your side.</p>
        </div>
        <ol className="auth-route">
          {ROUTE.map(([code, name, line]) => (
            <li key={code} style={{ '--c': line }}>
              <b>{code}</b> {name}
            </li>
          ))}
        </ol>
      </section>
      <section className="auth-form-side">
        <div className="auth-topbar">
          <Link to="/" className="auth-home"><Icon name="home" size={16} /> Back to home</Link>
        </div>
        <div className="auth-form-center">
          <AuthForms mode={mode} go={go} />
        </div>
      </section>
    </div>
  );
}

// Shows the first-run setup form while the site has no admin yet; otherwise the login or sign-up form.
function AuthForms({ mode, go }) {
  const [setup, setSetup] = useState(null); // null = checking, true = no admin yet, false = normal
  const [problem, setProblem] = useState('');

  const check = () => {
    setProblem('');
    api('/auth/setup')
      .then((d) => setSetup(d.needsSetup))
      // An answer we cannot use just means "no first-run setup": show the normal form without alarming anyone.
      .catch((e) => { setSetup(false); if (e.status === 0 || e.status >= 500) setProblem(e.message); });
  };
  useEffect(check, []);

  if (setup === null) return <p className="muted">Loading…</p>;
  return (
    <>
      {problem && (
        <div className="auth-box notice-box" role="status">
          <p className="notice">{problem} <button type="button" className="link" onClick={check}>Try again</button></p>
        </div>
      )}
      {setup ? <SetupForm />
        : mode === 'login' ? <LoginForm onSwitch={() => go('/signup')} />
          : <RegisterForm onSwitch={() => go('/login')} />}
    </>
  );
}

// First run: nobody can log in yet, so the person installing the site creates the first super admin here.
function SetupForm() {
  const { signIn } = useAuth();
  const [f, setF] = useState({ name: '', username: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setError('The two passwords do not match.');
    setBusy(true);
    setError('');
    try {
      await signIn('setup', { name: f.name, username: f.username, email: f.email, password: f.password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-box">
      <h1 className="auth-title">Set up Next Level</h1>
      <p className="muted auth-sub">There are no accounts yet. Create the super admin account: it can add admins, teachers and students.</p>
      <form className="auth-card" onSubmit={submit}>
        <label>Full name<input value={f.name} onChange={set('name')} autoComplete="name" autoFocus required /></label>
        <label>
          Login name
          <input value={f.username} onChange={set('username')} placeholder="e.g. admin" autoComplete="username" pattern="[A-Za-z0-9._\-]{3,30}" title="3–30 letters, numbers, dots, dashes or underscores" required />
        </label>
        <label><span>Email <span className="label-note">(optional)</span></span><input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
        <label>Password<PasswordInput value={f.password} onChange={set('password')} placeholder="At least 8 characters" autoComplete="new-password" /></label>
        <label>Confirm password<PasswordInput value={f.confirm} onChange={set('confirm')} placeholder="Type it again" autoComplete="new-password" /></label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Creating…' : 'Create super admin and log in'}</button>
      </form>
    </div>
  );
}

function PasswordInput({ value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <span className="input-wrap">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} required />
      <button type="button" className="input-icon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        <Icon name={show ? 'eyeOff' : 'eye'} />
      </button>
    </span>
  );
}

function LoginForm({ onSwitch }) {
  const { signIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn('login', { username, password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">Welcome back!</h1>
      <p className="muted auth-sub">Log in to continue your practice.</p>
      <form className="auth-card" onSubmit={submit}>
        <label>
          Student ID or login name
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. 482917" autoComplete="username" autoFocus required />
        </label>
        <label>
          Password
          <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="auth-switch">
        No student ID yet? Ask your teacher, or <button type="button" className="link" onClick={onSwitch}>request an account</button>
      </p>
    </div>
  );
}

function RegisterForm({ onSwitch }) {
  const { signIn } = useAuth();
  const [options, setOptions] = useState({ subjects: [], teachers: [] });
  const [f, setF] = useState({ name: '', username: '', email: '', password: '', confirm: '', grade: '', class_name: '' });
  const [choices, setChoices] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/auth/options').then(setOptions).catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.confirm) return setError('The two passwords do not match.');
    const problem = choicesProblem(f.grade, choices);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      await signIn('register', {
        name: f.name, username: f.username, email: f.email, password: f.password,
        grade: Number(f.grade), class_name: f.class_name, subjects: choices,
        // Older API versions take a single subject and teacher; newer ones use "subjects" and ignore these.
        subject_id: choices[0]?.subject_id, teacher_id: choices[0]?.teacher_id,
      });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-box wide">
      <h1 className="auth-title">Request an account</h1>
      <p className="muted auth-sub">Your teacher checks your request. Once approved you get a student ID and can start; you can log in with it or with your login name.</p>
      <form className="auth-card grid-form" onSubmit={submit}>
        <label className="span2">Full name<input value={f.name} onChange={set('name')} placeholder="Your first and last name" autoComplete="name" required /></label>
        <label>
          Login name
          <input value={f.username} onChange={set('username')} placeholder="e.g. aziz.k" autoComplete="username" pattern="[A-Za-z0-9._\-]{3,30}" title="3–30 letters, numbers, dots, dashes or underscores" required />
        </label>
        <label><span>Email <span className="label-note">(optional)</span></span><input type="email" value={f.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></label>
        <label>Password<PasswordInput value={f.password} onChange={set('password')} placeholder="At least 8 characters" autoComplete="new-password" /></label>
        <label>Confirm password<PasswordInput value={f.confirm} onChange={set('confirm')} placeholder="Type it again" autoComplete="new-password" /></label>

        <p className="span2 form-section"><Icon name="school" /> Your class</p>
        <GradeSelect value={f.grade} onChange={(grade) => setF({ ...f, grade })} subjects={options.subjects} choices={choices} onChoices={setChoices} />
        <ClassSelect classes={options.classes} grade={f.grade} value={f.class_name} onChange={(class_name) => setF({ ...f, class_name })} />
        <div className="span2">
          <SubjectPicker grade={f.grade} subjects={options.subjects} teachers={options.teachers} value={choices} onChange={setChoices} />
        </div>

        {error && <p className="error span2">{error}</p>}
        <button className="btn primary block span2" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
      </form>
      <p className="auth-switch">
        Already have an account? <button type="button" className="link" onClick={onSwitch}>Log in</button>
      </p>
    </div>
  );
}
