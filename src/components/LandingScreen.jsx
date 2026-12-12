import { useState, useEffect, useRef } from 'react';
import { playClick, playLogin, playSelect, markInteracted } from '../utils/soundEngine';
import styles from './LandingScreen.module.css';

const BOOT_LINES = [
  { text: '[ OK ] Initializing kernel modules...', delay: 300 },
  { text: '[ OK ] Loading portfolio environment...', delay: 600 },
  { text: '[ OK ] Mounting /home/aditya/portfolio...', delay: 900 },
  { text: '[ OK ] Credentials preloaded...', delay: 1200 },
  { text: '[ OK ] Access granted. Ready.', delay: 1500 },
  { text: '', delay: 1800 },
  { text: 'guest@portfolio:~$ whoami', delay: 2100 },
  { text: 'aditya_manoj — Full-Stack Developer & Systems Engineer', delay: 2400 },
  { text: '', delay: 2700 },
  { text: 'guest@portfolio:~$ _', delay: 2700, isCursor: true },
];

const ASCII_ART = `
  ██████╗  ██████╗ ██████╗ ████████╗
  ██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝
  ██████╔╝██║   ██║██████╔╝   ██║   
  ██╔═══╝ ██║   ██║██╔══██╗   ██║   
  ██║     ╚██████╔╝██║  ██║   ██║   
  ╚═╝      ╚═════╝ ╚═╝  ╚═╝   ╚═╝   
`.trim();

/**
 * LandingScreen — CRT-style terminal login screen
 * @param {{ onEnter: (mode: 'terminal'|'explorer') => void, meta: Object }} props
 */
export default function LandingScreen({ onEnter, meta }) {
  const [bootLines, setBootLines] = useState([]);
  const [selectedMode, setSelectedMode] = useState(null);
  const [isEntering, setIsEntering] = useState(false);
  const bootRef = useRef(null);

  const name = meta?.name || 'Aditya Manoj A';
  const title = meta?.title || 'Full-Stack Developer & Systems Engineer';

  // Boot animation
  useEffect(() => {
    const timers = BOOT_LINES.map((line, i) =>
      setTimeout(() => {
        setBootLines(prev => [...prev, line]);
        if (bootRef.current) {
          bootRef.current.scrollTop = bootRef.current.scrollHeight;
        }
      }, line.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  function handleModeSelect(mode) {
    markInteracted();
    playSelect();
    setSelectedMode(mode);
  }

  function handleEnter() {
    if (!selectedMode) return;
    markInteracted();
    playLogin();
    setIsEntering(true);
    setTimeout(() => onEnter(selectedMode), 1200);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && selectedMode) handleEnter();
  }

  const btnLabel = selectedMode === 'terminal'
    ? '⬛ ENTER TERMINAL MODE'
    : selectedMode === 'explorer'
    ? '📁 ENTER EXPLORER MODE'
    : '⬛ ENTER SYSTEM';

  return (
    <div
      className={`${styles.root} ${isEntering ? styles.exiting : ''}`}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
      role="main"
    >
      {/* CRT overlay */}
      <div className={styles.crtOverlay} aria-hidden="true" />
      <div className={styles.scanlineStrip} aria-hidden="true" />

      {/* Noise texture */}
      <div className={styles.noise} aria-hidden="true" />

      <div className={styles.layout}>
        {/* ---- LEFT: Boot Terminal ---- */}
        <div className={styles.leftPanel}>
          {/* ASCII logo */}
          <div className={styles.asciiArt} aria-label="ADITY OS logo">
            <pre>{ASCII_ART}</pre>
            <div className={styles.systemLabel}>
              <span className={styles.greenDim}>▶</span> PORTFOLIO OS v8.0 LTS
            </div>
          </div>

          {/* Boot log */}
          <div className={styles.bootLog} ref={bootRef} aria-label="System boot log" role="log" aria-live="polite">
            <div className={styles.bootHeader}>
              <span className={styles.amber}>ADITYA@PORTFOLIO</span>
              <span className={styles.muted}> — SYSTEM BOOT LOG</span>
            </div>
            {bootLines.map((line, i) => (
              <div key={i} className={styles.bootLine} style={{ animationDelay: `${i * 0.02}s` }}>
                {line.isCursor ? (
                  <>
                    <span className={styles.prompt}>guest@portfolio:~$</span>
                    <span className={styles.cursorBlink} aria-hidden="true" />
                  </>
                ) : (
                  <span className={line.text.startsWith('[ OK ]') ? styles.okLine : ''}>{line.text}</span>
                )}
              </div>
            ))}
          </div>

          {/* Stats */}
          <div className={styles.systemStats} aria-label="System statistics">
            <div className={styles.statRow}>
              <span className={styles.statKey}>KERNEL</span>
              <span className={styles.statVal}>portfolio-os 8.0.1-aditya</span>
            </div>
            <div className={styles.statRow}>
              <span className={styles.statKey}>UPTIME</span>
              <span className={styles.statVal}><LiveUptime /></span>
            </div>
            <div className={styles.statRow}>
              <span className={styles.statKey}>REPOS</span>
              <span className={styles.statVal}>{meta?.repositories || '48+'}</span>
            </div>
            <div className={styles.statRow}>
              <span className={styles.statKey}>STATUS</span>
              <span className={`${styles.statVal} ${styles.statusOk}`}>● ONLINE</span>
            </div>
          </div>
        </div>

        {/* ---- RIGHT: Login Panel ---- */}
        <div className={styles.rightPanel}>
          {/* Header */}
          <div className={styles.panelHeader}>
            <div className={styles.termDots} aria-hidden="true">
              <span style={{ background: '#ff5f57' }} />
              <span style={{ background: '#ffbd2e' }} />
              <span style={{ background: '#28c840' }} />
            </div>
            <span className={styles.panelTitle}>PORTFOLIO ACCESS TERMINAL</span>
          </div>

          <div className={styles.panelBody}>
            {/* Identity */}
            <div className={styles.identity}>
              <div className={styles.identityName}>{name}</div>
              <div className={styles.identityTitle}>{title}</div>
              <div className={styles.identityLocation}>
                <span className={styles.greenDim}>📍</span> {meta?.location || 'Bengaluru / Kerala, India'}
              </div>
            </div>

            {/* Login form */}
            <div className={styles.loginForm} role="form" aria-label="Portfolio access form">
              <div className={styles.formField}>
                <label className={styles.fieldLabel} htmlFor="field-user">OPERATOR</label>
                <div className={styles.fieldInput} id="field-user" aria-readonly="true">
                  <span className={styles.fieldPrompt}>$</span>
                  <span>{meta?.guestUsername || 'guest_viewer'}</span>
                </div>
              </div>
              <div className={styles.formField}>
                <label className={styles.fieldLabel} htmlFor="field-key">ACCESS KEY</label>
                <div className={styles.fieldInput} id="field-key" aria-readonly="true">
                  <span className={styles.fieldPrompt}>$</span>
                  <span>••••••••••••</span>
                </div>
              </div>
              <div className={styles.formField}>
                <label className={styles.fieldLabel} htmlFor="field-session">SESSION TYPE</label>
                <div className={styles.fieldInput} id="field-session" aria-readonly="true">
                  <span className={styles.fieldPrompt}>$</span>
                  <span>Portfolio Visitor</span>
                </div>
              </div>
              <p className={styles.demoNote} role="note">
                🔒 Demo session only. No credentials are collected.
              </p>
            </div>

            {/* Mode selector */}
            <div className={styles.modeSection}>
              <div className={styles.modeSectionLabel}>
                <span className={styles.amber}>SELECT YOUR INTERFACE</span>
                <span className={styles.muted}> — choose how to explore</span>
              </div>

              <div className={styles.modeCards}>
                {/* Techie Mode */}
                <button
                  id="mode-terminal"
                  className={`${styles.modeCard} ${selectedMode === 'terminal' ? styles.modeCardSelected : ''}`}
                  onClick={() => handleModeSelect('terminal')}
                  aria-pressed={selectedMode === 'terminal'}
                  aria-label="Select Terminal Mode"
                >
                  <div className={styles.modeIcon} aria-hidden="true">⬛</div>
                  <div className={styles.modeCardContent}>
                    <div className={styles.modeCardTitle}>TECHIE MODE</div>
                    <div className={styles.modeCardLabel}>Terminal Access</div>
                    <div className={styles.modeCardDesc}>Navigate my portfolio using Linux-style commands.</div>
                    <div className={styles.modeCardSub}>Commands are provided. No guessing required.</div>
                  </div>
                  {selectedMode === 'terminal' && (
                    <div className={styles.selectedBadge} aria-hidden="true">✓ SELECTED</div>
                  )}
                </button>

                {/* Explorer Mode */}
                <button
                  id="mode-explorer"
                  className={`${styles.modeCard} ${selectedMode === 'explorer' ? styles.modeCardSelected : ''}`}
                  onClick={() => handleModeSelect('explorer')}
                  aria-pressed={selectedMode === 'explorer'}
                  aria-label="Select Explorer Mode"
                >
                  <div className={styles.modeIcon} aria-hidden="true">📁</div>
                  <div className={styles.modeCardContent}>
                    <div className={styles.modeCardTitle}>NON-TECHIE MODE</div>
                    <div className={styles.modeCardLabel}>File Explorer</div>
                    <div className={styles.modeCardDesc}>Open files, folders, projects, and contact details visually.</div>
                    <div className={styles.modeCardSub}>Simple click-to-browse experience.</div>
                  </div>
                  {selectedMode === 'explorer' && (
                    <div className={styles.selectedBadge} aria-hidden="true">✓ SELECTED</div>
                  )}
                </button>
              </div>
            </div>

            {/* Enter button */}
            <button
              id="btn-enter-system"
              className={`${styles.enterBtn} ${selectedMode ? styles.enterBtnActive : ''}`}
              onClick={handleEnter}
              disabled={!selectedMode || isEntering}
              aria-label={selectedMode ? `Enter ${selectedMode} mode` : 'Select a mode first'}
            >
              {isEntering ? (
                <span className={styles.bootingText}>
                  <span className={styles.spinner} aria-hidden="true" /> BOOTING SYSTEM...
                </span>
              ) : (
                btnLabel
              )}
            </button>

            {!selectedMode && (
              <p className={styles.selectHint}>↑ Select a mode above to continue</p>
            )}

            {/* Social links */}
            <div className={styles.socialLinks}>
              {meta?.github && (
                <a href={meta.github} target="_blank" rel="noopener noreferrer" className={styles.socialLink} aria-label="GitHub profile">
                  <GithubIcon /> gh
                </a>
              )}
              {meta?.linkedin && (
                <a href={meta.linkedin} target="_blank" rel="noopener noreferrer" className={styles.socialLink} aria-label="LinkedIn profile">
                  <LinkedInIcon /> in
                </a>
              )}
              {meta?.email && (
                <a href={`mailto:${meta.email}`} className={styles.socialLink} aria-label="Send email">
                  ✉ email
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveUptime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return <>{String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</>;
}

function GithubIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
}
