import { useState, useEffect, useRef, useCallback } from 'react';
import TopBar from './TopBar';
import SafeMarkdown from './SafeMarkdown';
import { buildFileSystem, resolvePath } from '../utils/portfolioParser';
import { playClick, playSuccess, playError, playOpen, markInteracted } from '../utils/soundEngine';
import styles from './TerminalMode.module.css';

const WELCOME_MESSAGE = [
  { type: 'system', text: '╔══════════════════════════════════════════════════════╗' },
  { type: 'system', text: '║        PORTFOLIO OS v8.0 — ADITYA MANOJ A            ║' },
  { type: 'system', text: '║        Full-Stack Developer & Systems Engineer        ║' },
  { type: 'system', text: '╚══════════════════════════════════════════════════════╝' },
  { type: 'blank', text: '' },
  { type: 'info', text: 'Welcome! Type `help` to see all available commands.' },
  { type: 'info', text: 'Suggested route:' },
  { type: 'cmd-hint', text: '  cd ~/portfolio && ls' },
  { type: 'cmd-hint', text: '  cat README.md' },
  { type: 'cmd-hint', text: '  ls projects/' },
  { type: 'blank', text: '' },
  { type: 'info', text: '[ Use ↑/↓ for history | Tab for autocomplete ]' },
  { type: 'blank', text: '' },
];

const HELP_TEXT = `
AVAILABLE COMMANDS
──────────────────────────────────────────────────────
NAVIGATION:
  help              — Show this help message
  pwd               — Print current directory
  ls [path]         — List files in directory
  tree [path]       — Display directory tree
  cd <dir>          — Change directory (cd ~, cd .., cd ~/portfolio)

FILE ACCESS:
  cat <file>        — Display file contents
  less <file>       — Open file in readable preview panel

SEARCH:
  find <keyword>    — Search files and content by keyword

SYSTEM:
  whoami            — Show current user info
  date              — Show current date and time
  history           — Show command history
  clear             — Clear terminal output
  man <command>     — Show manual for a command
  exit              — Return to landing screen

EXAMPLES:
  cd ~/portfolio
  ls
  cat README.md
  cat about.md
  ls projects/
  cat projects/alfred-mark-viii.md
  find react
  man cat
──────────────────────────────────────────────────────
`.trim();

const MAN_PAGES = {
  ls: 'ls [path]\n  List directory contents. Without path, lists current directory.\n  Example: ls projects/',
  cat: 'cat <file>\n  Display file contents in the terminal.\n  Example: cat about.md',
  cd: 'cd <directory>\n  Change the current directory.\n  Use: cd ~, cd .., cd ~/portfolio\n  Example: cd ~/portfolio/projects',
  pwd: 'pwd\n  Print current working directory path.',
  tree: 'tree [path]\n  Display directory structure as a tree.\n  Example: tree ~/portfolio',
  find: 'find <keyword>\n  Search for files and content matching keyword.\n  Example: find react',
  less: 'less <file>\n  Open a file in a scrollable preview panel.\n  Press Q or Esc to close.\n  Example: less skills.md',
  man: 'man <command>\n  Show the manual page for a command.\n  Example: man cat',
  whoami: 'whoami\n  Display current user and portfolio owner information.',
  history: 'history\n  Show list of previously entered commands.',
  clear: 'clear\n  Clear all terminal output.',
  exit: 'exit\n  Return to the mode selection / landing screen.',
  help: 'help\n  Show all available commands and usage examples.',
  date: 'date\n  Display the current date and time.',
};

const ACHIEVEMENTS = {
  'README.md': { id: 'readme', label: 'Read README.md' },
  'about.md': { id: 'about', label: 'Learned About Me' },
  'skills.md': { id: 'skills', label: 'Viewed Skills' },
  'experience.md': { id: 'experience', label: 'Explored Experience' },
  'contact.md': { id: 'contact', label: 'Located Contact Info' },
  'projects': { id: 'projects', label: 'Explored Projects' },
};

/**
 * TerminalMode — fully interactive terminal portfolio
 * @param {{ portfolio: Object, onSwitchMode: () => void, onExit: () => void }} props
 */
export default function TerminalMode({ portfolio, onSwitchMode, onExit }) {
  const { meta, projects } = portfolio;
  const fs = buildFileSystem(portfolio);

  const [lines, setLines] = useState(WELCOME_MESSAGE);
  const [input, setInput] = useState('');
  const [cwd, setCwd] = useState('~/portfolio');
  const [history, setHistory] = useState([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [lessContent, setLessContent] = useState(null);
  const [achievements, setAchievements] = useState({});
  const [showCheatsheet, setShowCheatsheet] = useState(false);

  const outputRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll on new lines
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const appendLines = useCallback((newLines) => {
    setLines(prev => [...prev, ...newLines]);
  }, []);

  const unlockAchievement = useCallback((key) => {
    const ach = ACHIEVEMENTS[key];
    if (!ach) return;
    setAchievements(prev => {
      if (prev[ach.id]) return prev;
      setTimeout(() => {
        appendLines([{ type: 'achievement', text: `[✓] ${ach.label}` }]);
      }, 200);
      return { ...prev, [ach.id]: true };
    });
  }, [appendLines]);

  /** Resolve path relative to cwd */
  function resolveRelative(path) {
    if (!path || path === '~') return '~';
    if (path.startsWith('~/')) return path;
    if (path.startsWith('/')) return '~' + path;

    if (path === '..') {
      const parts = cwd.split('/');
      if (parts.length <= 1) return '~';
      parts.pop();
      return parts.join('/') || '~';
    }

    if (path === '.') return cwd;

    return cwd.replace(/\/$/, '') + '/' + path;
  }

  /** Get fs node at virtual path */
  function getNode(path) {
    const normalized = path.replace(/^~\//, '').replace(/^~$/, '');
    if (!normalized) return fs['~'];

    const parts = normalized.split('/').filter(Boolean);
    let node = fs['~'];
    for (const part of parts) {
      if (!node?.children) return null;
      node = node.children[part] || null;
    }
    return node;
  }

  /** Build tree string */
  function buildTree(node, name = '', prefix = '', isLast = true) {
    if (!node) return [];
    const lines = [];
    const connector = isLast ? '└── ' : '├── ';
    const icon = node.type === 'dir' ? '📁 ' : '📄 ';
    if (name) lines.push(prefix + connector + icon + name);

    if (node.type === 'dir' && node.children) {
      const entries = Object.entries(node.children);
      const childPrefix = prefix + (isLast ? '    ' : '│   ');
      entries.forEach(([childName, childNode], i) => {
        const childLines = buildTree(childNode, childName, childPrefix, i === entries.length - 1);
        lines.push(...childLines);
      });
    }
    return lines;
  }

  /** Execute a terminal command */
  function executeCommand(rawCmd) {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    markInteracted();
    const parts = cmd.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    // Add to history
    setHistory(prev => [cmd, ...prev.slice(0, 49)]);
    setHistIdx(-1);

    // Echo the command
    const prompt = `${meta?.username || 'aditya'}@portfolio:${cwd}$`;
    appendLines([{ type: 'prompt-line', text: `${prompt} ${cmd}` }]);

    switch (command) {
      case 'help':
        playSuccess();
        appendLines(HELP_TEXT.split('\n').map(t => ({ type: t.startsWith('  ') ? 'cmd-hint' : 'info', text: t })));
        break;

      case 'clear':
        playClick();
        setLines([]);
        break;

      case 'pwd':
        playSuccess();
        appendLines([{ type: 'output', text: cwd.replace('~', '/home/aditya') }]);
        break;

      case 'whoami':
        playSuccess();
        appendLines([
          { type: 'output', text: `User: ${meta?.guestUsername || 'guest_viewer'}` },
          { type: 'output', text: `Portfolio: ${meta?.name || 'Aditya Manoj A'}` },
          { type: 'output', text: `Title: ${meta?.title || 'Full-Stack Developer'}` },
          { type: 'output', text: `Location: ${meta?.location || 'Bengaluru, India'}` },
          { type: 'output', text: `GitHub: ${meta?.github || 'github.com/AdityaManoja'}` },
        ]);
        break;

      case 'date':
        playSuccess();
        appendLines([{ type: 'output', text: new Date().toString() }]);
        break;

      case 'history':
        playSuccess();
        appendLines(
          history.length === 0
            ? [{ type: 'muted', text: '(no history yet)' }]
            : history.map((h, i) => ({ type: 'output', text: `  ${history.length - i}  ${h}` }))
        );
        break;

      case 'exit':
        playClick();
        appendLines([{ type: 'system', text: 'Exiting portfolio terminal...' }]);
        setTimeout(onExit, 600);
        break;

      case 'ls': {
        const targetPath = args[0] ? resolveRelative(args[0]) : cwd;
        const node = getNode(targetPath);
        if (!node) {
          playError();
          appendLines([{ type: 'error', text: `ls: cannot access '${args[0] || cwd}': No such file or directory` }]);
          break;
        }
        if (node.type === 'file') {
          playSuccess();
          appendLines([{ type: 'output', text: node.name || args[0] }]);
          break;
        }
        playSuccess();
        const entries = Object.entries(node.children || {});
        if (entries.length === 0) {
          appendLines([{ type: 'muted', text: '(empty directory)' }]);
        } else {
          const formatted = entries.map(([name, n]) =>
            n.type === 'dir'
              ? { type: 'dir-entry', text: name + '/' }
              : { type: 'file-entry', text: name }
          );
          appendLines(formatted);
          // Achievement for projects
          if (targetPath.includes('projects')) unlockAchievement('projects');
        }
        break;
      }

      case 'cd': {
        const target = args[0] || '~';
        const newPath = resolveRelative(target);
        const node = getNode(newPath);
        if (!node) {
          playError();
          appendLines([{ type: 'error', text: `cd: ${target}: No such file or directory` }]);
        } else if (node.type === 'file') {
          playError();
          appendLines([{ type: 'error', text: `cd: ${target}: Not a directory` }]);
        } else {
          playSuccess();
          setCwd(newPath);
          appendLines([{ type: 'muted', text: `Changed to: ${newPath}` }]);
        }
        break;
      }

      case 'tree': {
        const targetPath = args[0] ? resolveRelative(args[0]) : cwd;
        const node = getNode(targetPath);
        if (!node) {
          playError();
          appendLines([{ type: 'error', text: `tree: ${args[0] || cwd}: No such file or directory` }]);
          break;
        }
        playSuccess();
        const treeLines = [];
        treeLines.push(targetPath);
        if (node.type === 'dir' && node.children) {
          const entries = Object.entries(node.children);
          entries.forEach(([name, child], i) => {
            const sub = buildTree(child, name, '', i === entries.length - 1);
            treeLines.push(...sub);
          });
        }
        appendLines(treeLines.map(t => ({ type: 'tree', text: t })));
        break;
      }

      case 'cat': {
        if (!args[0]) {
          playError();
          appendLines([{ type: 'error', text: 'cat: missing file operand. Try: cat README.md' }]);
          break;
        }
        const filePath = resolveRelative(args[0]);
        const node = getNode(filePath);
        if (!node) {
          playError();
          appendLines([{ type: 'error', text: `cat: ${args[0]}: No such file or directory` }]);
          break;
        }
        if (node.type === 'dir') {
          playError();
          appendLines([{ type: 'error', text: `cat: ${args[0]}: Is a directory` }]);
          break;
        }
        if (node.name === 'resume.pdf') {
          playSuccess();
          appendLines([{ type: 'info', text: 'Opening resume PDF for download...' }]);
          window.open(meta?.resume || '/cv.pdf', '_blank');
          break;
        }
        playSuccess();
        const content = node.content || '(empty file)';
        appendLines([
          { type: 'file-header', text: `━━━ ${node.name || args[0]} ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━` },
          { type: 'file-content', text: content, isMarkdown: true },
          { type: 'file-header', text: `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━` },
        ]);
        // Achievements
        const basename = args[0].split('/').pop();
        unlockAchievement(basename);
        break;
      }

      case 'less': {
        if (!args[0]) {
          playError();
          appendLines([{ type: 'error', text: 'less: missing file operand' }]);
          break;
        }
        const filePath = resolveRelative(args[0]);
        const node = getNode(filePath);
        if (!node || node.type === 'dir') {
          playError();
          appendLines([{ type: 'error', text: `less: ${args[0]}: No such file or directory` }]);
          break;
        }
        playOpen();
        setLessContent({ title: node.name || args[0], content: node.content || '' });
        const basename = args[0].split('/').pop();
        unlockAchievement(basename);
        break;
      }

      case 'find': {
        if (!args[0]) {
          playError();
          appendLines([{ type: 'error', text: 'find: missing search keyword. Try: find react' }]);
          break;
        }
        const keyword = args.join(' ').toLowerCase();
        const results = [];

        function searchNode(node, path) {
          if (!node) return;
          if (node.type === 'dir' && node.children) {
            for (const [name, child] of Object.entries(node.children)) {
              searchNode(child, `${path}/${name}`);
            }
          } else if (node.type === 'file') {
            const nameMatch = path.toLowerCase().includes(keyword);
            const contentMatch = (node.content || '').toLowerCase().includes(keyword);
            if (nameMatch || contentMatch) {
              results.push({ path, contentMatch });
            }
          }
        }
        searchNode(fs['~'], '~');

        if (results.length === 0) {
          playError();
          appendLines([{ type: 'muted', text: `No results found for "${args[0]}"` }]);
        } else {
          playSuccess();
          appendLines([
            { type: 'info', text: `Found ${results.length} result(s) for "${keyword}":` },
            ...results.map(r => ({ type: r.contentMatch ? 'find-content' : 'find-name', text: `  ${r.path}${r.contentMatch ? ' (content match)' : ''}` })),
          ]);
        }
        break;
      }

      case 'man': {
        if (!args[0]) {
          playError();
          appendLines([{ type: 'error', text: 'man: missing command. Try: man cat' }]);
          break;
        }
        const manPage = MAN_PAGES[args[0].toLowerCase()];
        if (!manPage) {
          playError();
          appendLines([{ type: 'error', text: `man: no manual entry for ${args[0]}` }]);
        } else {
          playSuccess();
          appendLines([
            { type: 'file-header', text: `MANUAL: ${args[0].toUpperCase()}` },
            ...manPage.split('\n').map(t => ({ type: 'output', text: t })),
          ]);
        }
        break;
      }

      default:
        playError();
        appendLines([
          { type: 'error', text: `${command}: command not found — type "help" to see available commands` },
        ]);
    }

    appendLines([{ type: 'blank', text: '' }]);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      executeCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const newIdx = Math.min(histIdx + 1, history.length - 1);
      setHistIdx(newIdx);
      setInput(history[newIdx] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const newIdx = Math.max(histIdx - 1, -1);
      setHistIdx(newIdx);
      setInput(newIdx === -1 ? '' : history[newIdx] || '');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      handleTabComplete();
    }
  }

  function handleTabComplete() {
    const parts = input.trim().split(/\s+/);
    if (parts.length < 2) return;

    const lastPart = parts[parts.length - 1];
    const targetDir = lastPart.includes('/') ? resolveRelative(lastPart.substring(0, lastPart.lastIndexOf('/') + 1)) : cwd;
    const prefix = lastPart.includes('/') ? lastPart.substring(lastPart.lastIndexOf('/') + 1) : lastPart;

    const node = getNode(targetDir);
    if (!node?.children) return;

    const matches = Object.keys(node.children).filter(k => k.startsWith(prefix));
    if (matches.length === 1) {
      const dirPrefix = lastPart.includes('/') ? lastPart.substring(0, lastPart.lastIndexOf('/') + 1) : '';
      const completed = dirPrefix + matches[0];
      parts[parts.length - 1] = completed;
      setInput(parts.join(' '));
    } else if (matches.length > 1) {
      appendLines([
        { type: 'muted', text: matches.join('  ') },
        { type: 'blank', text: '' },
      ]);
    }
  }

  function handleClickHint(cmd) {
    setInput(cmd);
    inputRef.current?.focus();
  }

  const prompt = `${meta?.username || 'aditya'}@portfolio:${cwd}$`;

  const achievementCount = Object.keys(achievements).length;
  const totalAchievements = Object.keys(ACHIEVEMENTS).length;

  return (
    <div className={styles.root}>
      <a href="#terminal-input" className="skip-to-content">Skip to terminal</a>

      <TopBar mode="terminal" meta={meta} onSwitchMode={onSwitchMode} onExit={onExit} />

      <div className={styles.workspace}>
        {/* Left: File Tree */}
        <aside className={styles.fileTree} aria-label="Virtual filesystem tree (read-only)">
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>📁 FILESYSTEM</span>
          </div>
          <div className={styles.treeContent} aria-hidden="true">
            <FileTreeView fs={fs} cwd={cwd} />
          </div>
          <div className={styles.treeNote}>
            Use terminal commands to navigate
          </div>
        </aside>

        {/* Main: Terminal */}
        <main className={styles.terminalMain} id="main-content">
          {/* Terminal window */}
          <div className={styles.terminalWindow}>
            <div className={styles.terminalHeader}>
              <div className={styles.termDots}>
                <span style={{ background: '#ff5f57' }} />
                <span style={{ background: '#ffbd2e' }} />
                <span style={{ background: '#28c840' }} />
              </div>
              <span className={styles.termTitle}>aditya@portfolio-os — terminal</span>
              <button
                className={styles.cheatsheetBtn}
                onClick={() => setShowCheatsheet(v => !v)}
                aria-expanded={showCheatsheet}
                aria-label="Toggle command cheatsheet"
              >
                {showCheatsheet ? '▼' : '▶'} CHEATSHEET
              </button>
            </div>

            {/* Cheatsheet panel */}
            {showCheatsheet && (
              <div className={styles.cheatsheet} role="complementary" aria-label="Command cheatsheet">
                <div className={styles.cheatsheetGrid}>
                  {[
                    ['help', 'Show all commands'],
                    ['pwd', 'Current directory'],
                    ['ls', 'List files'],
                    ['ls projects/', 'List projects'],
                    ['cd ~/portfolio', 'Go to portfolio'],
                    ['cd ..', 'Go up'],
                    ['cat README.md', 'Read README'],
                    ['cat about.md', 'About me'],
                    ['cat skills.md', 'View skills'],
                    ['cat experience.md', 'Experience'],
                    ['cat contact.md', 'Contact info'],
                    ['tree', 'File tree'],
                    ['find react', 'Search content'],
                    ['less skills.md', 'Preview file'],
                    ['history', 'Command history'],
                    ['clear', 'Clear screen'],
                  ].map(([cmd, desc]) => (
                    <button
                      key={cmd}
                      className={styles.cheatsheetItem}
                      onClick={() => handleClickHint(cmd)}
                      title={`Click to paste: ${cmd}`}
                    >
                      <span className={styles.cheatCmd}>{cmd}</span>
                      <span className={styles.cheatDesc}>{desc}</span>
                    </button>
                  ))}
                </div>
                <p className={styles.cheatNote}>Click a command to paste it into the terminal</p>
              </div>
            )}

            {/* Output */}
            <div className={styles.terminalOutput} ref={outputRef} role="log" aria-live="polite" aria-label="Terminal output">
              {lines.map((line, i) => (
                <TerminalLine key={i} line={line} />
              ))}
            </div>

            {/* Input */}
            <div className={styles.terminalInput}>
              <span className={styles.promptText} aria-hidden="true">{prompt}</span>
              <input
                id="terminal-input"
                ref={inputRef}
                type="text"
                className={styles.inputField}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onClick={() => markInteracted()}
                aria-label="Terminal command input"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder=""
              />
              <span className={styles.cursorBlink} aria-hidden="true" />
            </div>
          </div>
        </main>

        {/* Right: System Status */}
        <aside className={styles.statusPanel} aria-label="System status panel">
          <div className={styles.panelHeader}>
            <span className={styles.panelTitle}>⚡ SYSTEM STATUS</span>
          </div>

          <div className={styles.statusContent}>
            <StatusItem label="PROJECTS" value={projects?.length || 0} color="green" />
            <StatusItem label="SKILLS" value="14 categories" color="amber" />
            <StatusItem label="EXPERIENCE" value="8+ roles" color="cyan" />
            <StatusItem label="REPOS" value={meta?.repositories || '48+'} color="green" />
            <StatusItem label="MODE" value="TERMINAL" color="amber" />
            <StatusItem label="CWD" value={cwd.replace('~/portfolio', '~/...')} color="muted" />

            <div className={styles.statusDivider} />

            {/* Session uptime */}
            <div className={styles.uptimeSection}>
              <div className={styles.uptimeLabel}>SESSION UPTIME</div>
              <SessionUptime />
            </div>

            <div className={styles.statusDivider} />

            {/* Achievements */}
            <div className={styles.achievementsSection}>
              <div className={styles.achievementsLabel}>
                PROGRESS [{achievementCount}/{totalAchievements}]
              </div>
              <div className={styles.achievementBar}>
                <div
                  className={styles.achievementFill}
                  style={{ width: `${(achievementCount / totalAchievements) * 100}%` }}
                />
              </div>
              {Object.entries(ACHIEVEMENTS).map(([, ach]) => (
                <div key={ach.id} className={`${styles.achievement} ${achievements[ach.id] ? styles.achievementDone : ''}`}>
                  {achievements[ach.id] ? '[✓]' : '[ ]'} {ach.label}
                </div>
              ))}
            </div>

            <div className={styles.statusDivider} />

            {/* Quick links */}
            <div className={styles.quickLinksLabel}>QUICK LINKS</div>
            {meta?.github && (
              <a href={meta.github} target="_blank" rel="noopener noreferrer" className={styles.quickLink}>
                ⬡ GitHub
              </a>
            )}
            {meta?.linkedin && (
              <a href={meta.linkedin} target="_blank" rel="noopener noreferrer" className={styles.quickLink}>
                ⬡ LinkedIn
              </a>
            )}
            {meta?.resume && (
              <a href={meta.resume} target="_blank" rel="noopener noreferrer" className={styles.quickLink}>
                ⬡ Resume PDF
              </a>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom process bar */}
      <div className={styles.bottomBar} role="status" aria-label="Process activity">
        <span className={styles.processItem}>
          <span className={styles.processDot} />
          portfolio-os [running]
        </span>
        <span className={styles.processItem}>
          <span className={styles.processDotAmber} />
          terminal [interactive]
        </span>
        <span className={styles.processMuted}>
          PID 1337 · {new Date().toLocaleTimeString('en-IN', { hour12: false })}
        </span>
      </div>

      {/* Less preview modal */}
      {lessContent && (
        <LessModal content={lessContent} onClose={() => { playClick(); setLessContent(null); }} />
      )}
    </div>
  );
}

/** Renders a single terminal line with appropriate styling */
function TerminalLine({ line }) {
  if (line.isMarkdown && line.type === 'file-content') {
    return (
      <div className={styles.fileContent}>
        <SafeMarkdown>{line.text}</SafeMarkdown>
      </div>
    );
  }

  const cls = {
    'system': styles.lineSystem,
    'info': styles.lineInfo,
    'error': styles.lineError,
    'output': styles.lineOutput,
    'muted': styles.lineMuted,
    'prompt-line': styles.linePrompt,
    'cmd-hint': styles.lineCmdHint,
    'dir-entry': styles.lineDirEntry,
    'file-entry': styles.lineFileEntry,
    'file-header': styles.lineFileHeader,
    'tree': styles.lineTree,
    'find-name': styles.lineFindName,
    'find-content': styles.lineFindContent,
    'achievement': styles.lineAchievement,
    'blank': styles.lineBlank,
  }[line.type] || styles.lineOutput;

  return <div className={cls}>{line.text}</div>;
}

/** System status item */
function StatusItem({ label, value, color }) {
  const colorCls = { green: styles.valGreen, amber: styles.valAmber, cyan: styles.valCyan, muted: styles.valMuted }[color] || '';
  return (
    <div className={styles.statusItem}>
      <span className={styles.statusLabel}>{label}</span>
      <span className={`${styles.statusValue} ${colorCls}`}>{value}</span>
    </div>
  );
}

/** Session uptime counter */
function SessionUptime() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setS(n => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (
    <div className={styles.uptimeValue}>
      {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(sec).padStart(2, '0')}
    </div>
  );
}

/** File tree sidebar view */
function FileTreeView({ fs, cwd }) {
  function renderNode(node, name, depth = 0) {
    const isDir = node.type === 'dir';
    const indent = '  '.repeat(depth);
    const icon = isDir ? '📁' : '📄';
    const isCurrent = cwd.endsWith(name) || cwd.endsWith('/' + name);

    return (
      <div key={name}>
        <div className={`${styles.treeItem} ${isCurrent ? styles.treeItemCurrent : ''}`}>
          {indent}{icon} {name}{isDir ? '/' : ''}
        </div>
        {isDir && node.children && Object.entries(node.children).map(([childName, childNode]) =>
          renderNode(childNode, childName, depth + 1)
        )}
      </div>
    );
  }

  return (
    <div className={styles.treeNodes}>
      {Object.entries(fs['~'].children).map(([name, node]) => renderNode(node, name))}
    </div>
  );
}

/** Less preview modal */
function LessModal({ content, onClose }) {
  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className={styles.lessOverlay} role="dialog" aria-modal="true" aria-label={`File preview: ${content.title}`}>
      <div className={styles.lessModal}>
        <div className={styles.lessHeader}>
          <span>📄 {content.title}</span>
          <button className={styles.lessClose} onClick={onClose} aria-label="Close preview (Q or Esc)">
            [Q] CLOSE
          </button>
        </div>
        <div className={styles.lessBody}>
          <SafeMarkdown>{content.content}</SafeMarkdown>
        </div>
        <div className={styles.lessFooter}>Press Q or Esc to close</div>
      </div>
    </div>
  );
}
