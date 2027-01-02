import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import GoogleButton from '../../components/GoogleButton.jsx';
import { useAuth } from '../../lib/auth.jsx';
import { DMark } from '../../components/Logo.jsx';
import Icon from '../../components/Icon.jsx';
import SubjectPicker, { ClassSelect, GradeSelect, choicesProblem, usesSubjectClass } from '../../components/SubjectPicker.jsx';

// The subjects shown as chips on the brand panel.
const ROUTE = [
  ['9618', 'A Level Computer Science', '#7fa6ff'],
  ['9701', 'A Level Chemistry', '#4cc487'],
  ['9700', 'A Level Biology', '#ff6b66'],
  ['9609', 'A Level Business', '#ffa35c'],
  ['9702', 'A Level Physics', '#e0b23f'],
  ['0478', 'IGCSE Computer Science', '#7fa6ff'],
  ['0610', 'IGCSE Biology', '#ff6b66'],
  ['0620', 'IGCSE Chemistry', '#4cc487'],
  ['0625', 'IGCSE Physics', '#e0b23f'],
];

// Split layout: brand panel with the subject route on one side, form card on the other.
// /login and /signup share this page; ?next=… is kept when switching so the visitor ends up where they wanted.
export default function Login({ mode = 'login' }) {
  const navigate = useNavigate();
  const { search } = useLocation();
  const go = (path) => navigate(path + search);
  return <AuthPage><AuthForms mode={mode} go={go} /></AuthPage>;
}

export function AuthPage({ children }) {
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
          {children}
        </div>
      </section>
    </div>
  );
}

// Shows the first-run setup form while the site has no admin yet; otherwise the login or sign-up form.
function AuthForms({ mode, go }) {
  const [setup, setSetup] = useState(null); // null = checking, true = no admin yet, false = normal
  const [problem, setProblem] = useState('');
  const [googleId, setGoogleId] = useState(null);

  const check = () => {
    setProblem('');
    api('/auth/setup')
      .then((d) => { setSetup(d.needsSetup); setGoogleId(d.googleClientId || null); })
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
        : mode === 'login' ? <LoginForm googleId={googleId} onSwitch={() => go('/signup')} />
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

export function PasswordInput({ value, onChange, autoComplete, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <span className="input-wrap">
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} placeholder={placeholder} autoCapitalize="none" spellCheck={false} required />
      <button type="button" className="input-icon" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        <Icon name={show ? 'eyeOff' : 'eye'} />
      </button>
    </span>
  );
}

// 6 digits, hidden like a password; phones show the number keys. PINs from before had 4, and still work to log in.
export function PinInput({ value, onChange, isNew = false, ...props }) {
  return (
    <input type="password" inputMode="numeric" pattern={isNew ? '[0-9]{6}' : '[0-9]{4}|[0-9]{6}'} maxLength={6} title={isNew ? '6 digits' : 'The digits of your PIN'}
      autoComplete="off" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} required {...props} />
  );
}

// The second step for a student on the school list: type the PIN, or choose one at the first login.
function PinForm({ isNew, name, studentId, shared, onNext, onBack }) {
  const { signIn } = useAuth();
  const [pin, setPin] = useState('');
  const [again, setAgain] = useState('');
  const [startCode, setStartCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (isNew && pin !== again) return setError('The two PINs are not the same.');
    setBusy(true);
    setError('');
    try {
      const next = await signIn('student', { name, student_id: studentId, shared, [isNew ? 'new_pin' : 'pin']: pin, ...(isNew && { start_code: startCode }) });
      if (next) onNext(next);
    } catch (err) {
      setError(err.message);
      if (!isNew) setPin('');
      setBusy(false);
    }
  };
  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">{isNew ? 'Choose your PIN' : 'Type your PIN'}</h1>
      <p className="muted auth-sub">{isNew ? 'Type the start code from the slip of paper your teacher gave you. Then choose 6 digits, not a birthday. You need them every time you log in. Do not tell your classmates.' : name.trim()}</p>
      <form className="auth-card" onSubmit={submit}>
        {isNew && <label>Start code<input value={startCode} onChange={(e) => setStartCode(e.target.value.toUpperCase())} placeholder="e.g. ABC-DEF" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={9} autoFocus required /></label>}
        <label>{isNew ? 'New PIN' : 'PIN'}<PinInput isNew={isNew} value={pin} onChange={setPin} placeholder={isNew ? '6 digits' : ''} autoFocus={!isNew} /></label>
        {isNew && <label>Type it again<PinInput isNew value={again} onChange={setAgain} placeholder="6 digits" /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : isNew ? 'Save PIN and log in' : 'Log in'}</button>
        <button type="button" className="btn block" onClick={onBack} disabled={busy}>Back</button>
      </form>
      <p className="auth-switch small">{isNew ? 'No start code? Ask your teacher to make one for you.' : 'Forgot your PIN? Ask any of your teachers to reset it.'}</p>
    </div>
  );
}

// Two-step login: the code from the app, sent together with what was typed before.
function CodeForm({ mode, fields, onBack }) {
  const { signIn } = useAuth();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(mode, { ...fields, code });
    } catch (err) {
      setError(err.message);
      setCode('');
      setBusy(false);
    }
  };
  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">Type the code</h1>
      <p className="muted auth-sub">Open the authenticator app on your phone and type the 6 digits for Next Level.</p>
      <form className="auth-card" onSubmit={submit}>
        <label>Code<input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6 digits, or a backup code" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false} maxLength={12} autoFocus required /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        <button type="button" className="btn block" onClick={onBack} disabled={busy}>Back</button>
      </form>
      <p className="auth-switch small">Lost your phone? Use a backup code, or ask an admin for a new password.</p>
    </div>
  );
}

function LoginForm({ onSwitch, googleId }) {
  const { signIn, notice } = useAuth();
  const [params, setParams] = useSearchParams();
  const teacher = params.get('role') === 'teacher';
  const pickRole = (role) => {
    const next = new URLSearchParams(params);
    next.set('role', role);
    setParams(next, { replace: true });
    setError('');
  };
  // Students on the school list write their name and DIS number; those who signed up themselves use a password.
  const [withPassword, setWithPassword] = useState(false);
  const byId = !teacher && !withPassword;
  const [pinStep, setPinStep] = useState(null); // 'pin' or 'new_pin' once the name and DIS number match
  const [codeStep, setCodeStep] = useState(null); // { mode, fields } once the password was right and a code is needed
  const [shared, setShared] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (byId) {
        const next = await signIn('student', { name, student_id: username, shared });
        if (next) {
          setPinStep(next);
          setBusy(false);
        }
      }
      else {
        const fields = { username, password, as: teacher ? 'teacher' : 'student', shared };
        if (await signIn('login', fields)) {
          setCodeStep({ mode: 'login', fields });
          setPassword('');
          setBusy(false);
        }
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const google = async (credential) => {
    setError('');
    try {
      const fields = { credential, as: teacher ? 'teacher' : 'student', shared };
      if (await signIn('google', fields)) setCodeStep({ mode: 'google', fields });
    } catch (err) {
      setError(err.message);
    }
  };

  if (codeStep) return <CodeForm {...codeStep} onBack={() => setCodeStep(null)} />;
  if (byId && pinStep) {
    return <PinForm key={pinStep} isNew={pinStep === 'new_pin'} name={name} studentId={username} shared={shared} onNext={setPinStep} onBack={() => setPinStep(null)} />;
  }
  return (
    <div className="auth-box">
      <DMark size={44} className="auth-mark-small" />
      <h1 className="auth-title">{teacher ? 'Teacher login' : 'Welcome back!'}</h1>
      <p className="muted auth-sub">{teacher ? 'Log in to see your classes.' : byId ? 'Write your name and your DIS number.' : 'Log in to continue your practice.'}</p>
      <div className="role-pick" role="group" aria-label="I am signing in as">
        {[['student', 'Student', 'users'], ['teacher', 'Teacher', 'school']].map(([role, label, icon]) => (
          <button key={role} type="button" className={`btn${(role === 'teacher') === teacher ? ' primary' : ''}`} aria-pressed={(role === 'teacher') === teacher} onClick={() => pickRole(role)}>
            <Icon name={icon} size={18} /> {label}
          </button>
        ))}
      </div>
      {notice && <p className="notice notice-box" role="status">{notice}</p>}
      {teacher && (
        <div className="first-time">
          <h2>Logging in for the first time?</h2>
          <ol>
            <li>Open the link the school admin sent you.</li>
            <li>Choose your own password.</li>
            <li>You see your classes. That is all.</li>
          </ol>
          <Link to="/first" className="btn block">I have a code</Link>
        </div>
      )}
      {teacher && <h2 className="auth-or">Already have a password?</h2>}
      <form className="auth-card" onSubmit={submit}>
        {byId && (
          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Surname and first name" autoComplete="name" spellCheck={false} autoFocus required />
          </label>
        )}
        <label>
          {byId ? 'DIS number' : teacher ? 'Login name or email' : 'Student ID or login name'}
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder={byId ? 'e.g. DIS260000' : teacher ? 'Your login name' : 'e.g. 482917'} autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus={!byId && !teacher} required />
        </label>
        {!byId && (
          <label>
            Password
            <PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" />
          </label>
        )}
        <label className="check-row">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
          <span>This is a shared computer <small className="label-note">(logs you out after an hour of no use, and leaves nothing behind)</small></span>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary block" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      {googleId && !byId && <GoogleButton clientId={googleId} onCredential={google} />}
      {teacher ? (
        <p className="auth-switch small">No link yet, or forgot your password? Ask the school admin: they send you a link.</p>
      ) : (
        <>
          <p className="auth-switch">
            Not on the school list? <button type="button" className="link" onClick={onSwitch}>Create an account</button>
          </p>
          <p className="auth-switch small">
            <button type="button" className="link" onClick={() => { setWithPassword(byId); setError(''); }}>{byId ? 'Log in with a password' : 'Log in with your DIS number'}</button>
          </p>
        </>
      )}
    </div>
  );
}

// "Aziza Karimova" → "aziza.karimova": a login name to start from, which the student can change.
const suggestUsername = (name) => name.normalize('NFD').toLowerCase().replace(/[^a-z\s-]/g, '').trim().split(/[\s-]+/).join('.').slice(0, 30);

// Two short steps: who you are, then your class. The API checks everything again and names the field it refused.
function RegisterForm({ onSwitch }) {
  const { signIn } = useAuth();
  const [options, setOptions] = useState({ subjects: [], teachers: [] });
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ name: '', username: '', password: '', grade: '', class_name: '' });
  const [ownUsername, setOwnUsername] = useState(false); // true once the student typed a login name themselves
  const [choices, setChoices] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/auth/options').then(setOptions).catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setName = (e) => {
    const name = e.target.value;
    setF({ ...f, name, username: ownUsername ? f.username : suggestUsername(name) });
  };
  const setUsername = (e) => {
    setOwnUsername(e.target.value !== '');
    set('username')(e);
  };
  const goTo = (n) => {
    setError('');
    setStep(n);
  };

  const next = (e) => {
    e.preventDefault();
    if (f.password.length < 8) return setError('Password must be at least 8 characters.');
    if (/^\d+$/.test(f.password)) return setError('Add some letters to your password: only numbers is too easy to guess.');
    goTo(2);
  };

  const submit = async (e) => {
    e.preventDefault();
    const problem = choicesProblem(f.grade, choices);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      await signIn('register', {
        name: f.name, username: f.username, password: f.password,
        grade: Number(f.grade), class_name: f.class_name, subjects: choices,
        // Older API versions take a single subject and teacher; newer ones use "subjects" and ignore these.
        subject_id: choices[0]?.subject_id, teacher_id: choices[0]?.teacher_id,
      });
    } catch (err) {
      if (['name', 'username', 'password'].includes(err.field)) setStep(1);
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth-box">
      <h1 className="auth-title">Create your account</h1>
      <p className="muted auth-sub">
        Step {step} of 2 · {step === 1 ? 'About you' : 'Your class. Your teacher checks it, then you can start.'}
      </p>
      {step === 1 ? (
        <form key="you" className="auth-card" onSubmit={next}>
          <label>Full name<input value={f.name} onChange={setName} placeholder="Your first and last name" autoComplete="name" autoFocus required /></label>
          <label>
            Login name
            <input value={f.username} onChange={setUsername} placeholder="e.g. aziz.k" autoComplete="username" autoCapitalize="none" spellCheck={false} pattern="[A-Za-z0-9._\-]{3,30}" title="3–30 letters, numbers, dots, dashes or underscores" required />
            <span className="label-note small">You log in with this. You can change it.</span>
          </label>
          <label>
            Password
            <PasswordInput value={f.password} onChange={set('password')} placeholder="At least 8 characters" autoComplete="new-password" />
            <span className="label-note small">Letters and numbers, not your name. Press the eye to check it.</span>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary block">Next</button>
        </form>
      ) : (
        <form key="class" className="auth-card" onSubmit={submit}>
          <GradeSelect value={f.grade} onChange={(grade) => setF({ ...f, grade, class_name: '' })} subjects={options.subjects} choices={choices} onChoices={setChoices} />
          <SubjectPicker grade={f.grade} subjects={options.subjects} teachers={options.teachers} classes={options.classes} value={choices} onChange={setChoices} />
          {choices.length > 0 && !usesSubjectClass(choices) && <ClassSelect classes={options.classes?.filter((c) => !c.subject_id)} grade={f.grade} value={f.class_name} onChange={(class_name) => setF({ ...f, class_name })} />}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary block" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
          <button type="button" className="btn block" onClick={() => goTo(1)} disabled={busy}>Back</button>
        </form>
      )}
      <p className="auth-switch">
        Already have an account? <button type="button" className="link" onClick={onSwitch}>Log in</button>
      </p>
    </div>
  );
}
