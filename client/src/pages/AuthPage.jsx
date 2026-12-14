import { useState } from 'react';
import { login, register } from '../api.js';

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const isRegister = mode === 'register';
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError('');
    setFieldErrors({});
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setBusy(true);
    try {
      const session = isRegister
        ? await register(form)
        : await login({ email: form.email, password: form.password });
      onAuthenticated(session);
    } catch (err) {
      setError(err.message);
      setFieldErrors(err.fields || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <h1 className="brand brand-large">Sweety</h1>
        <p className="muted">Record up to four blood glucose readings a day and see how the month is going.</p>

        <form onSubmit={handleSubmit} noValidate>
          <h2>{isRegister ? 'Create your account' : 'Log in'}</h2>

          {isRegister && (
            <label className="field">
              <span>Name</span>
              <input value={form.name} onChange={update('name')} autoComplete="name" />
              {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
            </label>
          )}

          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={update('email')} autoComplete="email" />
            {fieldErrors.email && <small className="field-error">{fieldErrors.email}</small>}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update('password')}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
            />
            {isRegister && !fieldErrors.password && <small className="hint">At least 8 characters.</small>}
            {fieldErrors.password && <small className="field-error">{fieldErrors.password}</small>}
          </label>

          {error && !Object.keys(fieldErrors).length && (
            <p className="banner banner-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="switch">
          {isRegister ? 'Already have an account?' : 'New to Sweety?'}{' '}
          <button type="button" className="link-button" onClick={switchMode}>
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </div>
    </div>
  );
}
