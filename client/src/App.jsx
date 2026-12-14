import { useEffect, useState } from 'react';
import { clearSession, getSavedUser, saveSession, setUnauthorizedHandler } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import ReadingsPage from './pages/ReadingsPage.jsx';
import ReportsPage from './pages/ReportsPage.jsx';

const TABS = [
  { id: 'readings', label: 'Readings' },
  { id: 'reports', label: 'Reports' },
];

export default function App() {
  const [user, setUser] = useState(getSavedUser);
  const [tab, setTab] = useState('readings');

  const logout = () => {
    clearSession();
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, []);

  const handleAuthenticated = (session) => {
    saveSession(session);
    setUser(session.user);
    setTab('readings');
  };

  if (!user) return <AuthPage onAuthenticated={handleAuthenticated} />;

  return (
    <div className="shell">
      <header className="topbar">
        <h1 className="brand">Sweety</h1>
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'tab active' : 'tab'}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="account">
          <span>{user.name}</span>
          <button type="button" className="link-button" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">{tab === 'readings' ? <ReadingsPage /> : <ReportsPage />}</main>
    </div>
  );
}
