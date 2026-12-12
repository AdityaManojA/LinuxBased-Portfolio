import { useState, useEffect } from 'react';
import LandingScreen from './components/LandingScreen';
import TerminalMode from './components/TerminalMode';
import ExplorerMode from './components/ExplorerMode';
import { fetchPortfolio } from './utils/portfolioParser';
import { markInteracted } from './utils/soundEngine';
import './index.css';

/** @typedef {'landing' | 'terminal' | 'explorer'} AppState */

const STORAGE_KEY_MODE = 'portfolio_last_mode';

export default function App() {
  /** @type {[AppState, Function]} */
  const [appState, setAppState] = useState('landing');
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch portfolio data once on mount
  useEffect(() => {
    fetchPortfolio()
      .then(data => {
        setPortfolio(data);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load portfolio:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // Track first interaction globally
  useEffect(() => {
    const handler = () => markInteracted();
    window.addEventListener('click', handler, { once: true });
    window.addEventListener('keydown', handler, { once: true });
    return () => {
      window.removeEventListener('click', handler);
      window.removeEventListener('keydown', handler);
    };
  }, []);

  function handleEnter(mode) {
    localStorage.setItem(STORAGE_KEY_MODE, mode);
    setAppState(mode);
  }

  function handleSwitchMode() {
    const next = appState === 'terminal' ? 'explorer' : 'terminal';
    localStorage.setItem(STORAGE_KEY_MODE, next);
    setAppState(next);
  }

  function handleExit() {
    setAppState('landing');
  }

  if (loading) {
    return <BootLoader />;
  }

  if (error) {
    return <ErrorScreen error={error} />;
  }

  if (appState === 'landing') {
    return <LandingScreen onEnter={handleEnter} meta={portfolio?.meta} />;
  }

  if (appState === 'terminal') {
    return (
      <TerminalMode
        portfolio={portfolio}
        onSwitchMode={handleSwitchMode}
        onExit={handleExit}
      />
    );
  }

  if (appState === 'explorer') {
    return (
      <ExplorerMode
        portfolio={portfolio}
        onSwitchMode={handleSwitchMode}
        onExit={handleExit}
      />
    );
  }

  return null;
}

/** Boot loader screen shown while portfolio.md is being fetched */
function BootLoader() {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const t = setInterval(() => {
      setDots(d => d.length >= 3 ? '' : d + '.');
    }, 400);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#07100b',
      fontFamily: "'JetBrains Mono', monospace",
      gap: '16px',
    }}>
      <div style={{ color: '#45f58a', fontSize: '2rem', fontFamily: "'VT323', monospace" }}>
        PORTFOLIO OS
      </div>
      <div style={{ color: '#248f52', fontSize: '0.78rem', letterSpacing: '0.1em' }}>
        Loading portfolio{dots}
      </div>
      <div style={{
        width: '200px',
        height: '2px',
        background: '#1e3328',
        borderRadius: '1px',
        overflow: 'hidden',
      }}>
        <div style={{
          height: '100%',
          background: '#45f58a',
          animation: 'bootProgress 2s ease-in-out infinite',
          boxShadow: '0 0 8px rgba(69, 245, 138, 0.4)',
        }} />
      </div>
      <style>{`
        @keyframes bootProgress {
          0% { width: 0; margin-left: 0; }
          50% { width: 100%; margin-left: 0; }
          100% { width: 0; margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}

/** Error screen when portfolio.md fails to load */
function ErrorScreen({ error }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#07100b',
      fontFamily: "'JetBrains Mono', monospace",
      gap: '12px',
      padding: '24px',
      textAlign: 'center',
    }}>
      <div style={{ color: '#ff7272', fontSize: '1.8rem', fontFamily: "'VT323', monospace" }}>
        SYSTEM ERROR
      </div>
      <div style={{ color: '#ff7272', fontSize: '0.78rem' }}>
        Failed to load portfolio content
      </div>
      <div style={{
        color: '#4a6655',
        fontSize: '0.68rem',
        padding: '10px 16px',
        border: '1px solid #3a1e1e',
        borderRadius: '4px',
        maxWidth: '500px',
        background: 'rgba(255, 114, 114, 0.05)',
      }}>
        {error}
      </div>
      <div style={{ color: '#78a487', fontSize: '0.7rem', marginTop: '8px' }}>
        Ensure <code style={{ color: '#45f58a' }}>/public/content/portfolio.md</code> exists and the dev server is running.
      </div>
      <button
        style={{
          marginTop: '16px',
          padding: '8px 20px',
          background: 'transparent',
          border: '1px solid #248f52',
          color: '#45f58a',
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.72rem',
          cursor: 'pointer',
          borderRadius: '2px',
          letterSpacing: '0.1em',
        }}
        onClick={() => window.location.reload()}
      >
        ↺ RETRY
      </button>
    </div>
  );
}
