import { useState, useEffect } from 'react';
import { isSoundEnabled, toggleSound, markInteracted, playClick } from '../utils/soundEngine';
import styles from './TopBar.module.css';

/**
 * Linux-style top bar shared between Terminal and Explorer modes
 * @param {{ mode: 'terminal'|'explorer', meta: Object, onSwitchMode: () => void, onExit: () => void }} props
 */
export default function TopBar({ mode, meta, onSwitchMode, onExit }) {
  const [time, setTime] = useState(new Date());
  const [soundOn, setSoundOn] = useState(isSoundEnabled());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  function handleSoundToggle() {
    markInteracted();
    const next = toggleSound();
    setSoundOn(next);
    if (next) playClick();
  }

  function handleSwitch() {
    markInteracted();
    playClick();
    onSwitchMode();
  }

  function handleExit() {
    markInteracted();
    playClick();
    onExit();
  }

  const timeStr = time.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const dateStr = time.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <header className={styles.topBar} role="banner">
      {/* Left: identity */}
      <div className={styles.left}>
        <div className={styles.logo} aria-label="Portfolio OS logo">
          <span className={styles.logoSquare} aria-hidden="true">⬛</span>
          <span className={styles.logoText}>
            {meta?.username || 'aditya_manoj'}@portfolio-os
          </span>
        </div>
        <div className={styles.separator} aria-hidden="true">│</div>
        <div className={styles.modeTag} aria-label={`Current mode: ${mode}`}>
          {mode === 'terminal' ? (
            <><span className={styles.termIcon} aria-hidden="true">$</span> TERMINAL</>
          ) : (
            <><span className={styles.folderIcon} aria-hidden="true">📁</span> EXPLORER</>
          )}
        </div>
      </div>

      {/* Center: decorative widgets */}
      <div className={styles.center} aria-hidden="true">
        <div className={styles.widget}>
          <span className={styles.widgetLabel}>CPU</span>
          <CPUBars />
        </div>
        <div className={styles.widget}>
          <span className={styles.widgetLabel}>MEM</span>
          <span className={styles.widgetVal}>2.1G</span>
        </div>
        <div className={styles.widget}>
          <span className={styles.widgetLabel}>NET</span>
          <span className={styles.widgetValGreen}>↓ ONLINE</span>
        </div>
      </div>

      {/* Right: controls */}
      <div className={styles.right}>
        <button
          className={styles.soundBtn}
          onClick={handleSoundToggle}
          aria-label={soundOn ? 'Disable sound' : 'Enable sound'}
          title={soundOn ? 'Sound: ON (click to mute)' : 'Sound: OFF (click to enable)'}
        >
          {soundOn ? '🔊 SOUND: ON' : '🔇 SOUND: OFF'}
        </button>

        <div className={styles.separator} aria-hidden="true">│</div>

        <button
          className={styles.switchBtn}
          onClick={handleSwitch}
          aria-label={mode === 'terminal' ? 'Switch to Explorer Mode' : 'Switch to Terminal Mode'}
        >
          {mode === 'terminal' ? '📁 EXPLORER' : '⬛ TERMINAL'}
        </button>

        <button
          className={styles.exitBtn}
          onClick={handleExit}
          aria-label="Exit to landing screen"
          title="Return to login screen"
        >
          ✕ EXIT
        </button>

        <div className={styles.separator} aria-hidden="true">│</div>

        <div className={styles.clock} aria-label={`Current time: ${timeStr}, ${dateStr}`}>
          <div className={styles.clockTime}>{timeStr}</div>
          <div className={styles.clockDate}>{dateStr}</div>
        </div>
      </div>
    </header>
  );
}

/** Animated CPU bar decoration */
function CPUBars() {
  const [vals, setVals] = useState([30, 55, 40, 70, 35]);
  useEffect(() => {
    const t = setInterval(() => {
      setVals(prev => prev.map(() => Math.floor(Math.random() * 80) + 10));
    }, 1500);
    return () => clearInterval(t);
  }, []);

  return (
    <div className={styles.cpuBars} aria-hidden="true">
      {vals.map((v, i) => (
        <div key={i} className={styles.cpuBar} style={{ height: `${v * 0.14}px` }} />
      ))}
    </div>
  );
}
