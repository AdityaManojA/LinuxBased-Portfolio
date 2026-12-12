import { useState, useMemo } from 'react';
import TopBar from './TopBar';
import SafeMarkdown from './SafeMarkdown';
import { playClick, playOpen, markInteracted } from '../utils/soundEngine';
import styles from './ExplorerMode.module.css';

const NAV_SECTIONS = [
  { id: 'home',       label: 'Home',       icon: '🏠' },
  { id: 'about',      label: 'About Me',   icon: '👤' },
  { id: 'skills',     label: 'Skills',     icon: '⚡' },
  { id: 'experience', label: 'Experience', icon: '📋' },
  { id: 'projects',   label: 'Projects',   icon: '📁' },
  { id: 'contact',    label: 'Contact',    icon: '✉'  },
  { id: 'resume',     label: 'Resume',     icon: '📄' },
];

/**
 * ExplorerMode — visual file-explorer-style portfolio
 * @param {{ portfolio: Object, onSwitchMode: () => void, onExit: () => void }} props
 */
export default function ExplorerMode({ portfolio, onSwitchMode, onExit }) {
  const meta       = portfolio?.meta       || {};
  const projects   = portfolio?.projects   || [];
  const about      = portfolio?.about      || '';
  const skills     = portfolio?.skills     || '';
  const experience = portfolio?.experience || '';
  const contact    = portfolio?.contact    || '';
  const readme     = portfolio?.readme     || '';

  const [activeSection,   setActiveSection]   = useState('home');
  const [selectedProject, setSelectedProject] = useState(null);
  const [searchQuery,     setSearchQuery]     = useState('');
  const [breadcrumb,      setBreadcrumb]      = useState(['Home']);
  const [historyStack,    setHistoryStack]    = useState([]);
  const [forwardStack,    setForwardStack]    = useState([]);
  const [viewMode,        setViewMode]        = useState('grid');
  const [previewFile,     setPreviewFile]     = useState(null);

  function navigate(section, label, project = null) {
    markInteracted();
    playOpen();
    setHistoryStack(prev => [...prev, {
      section: activeSection,
      label: breadcrumb[breadcrumb.length - 1],
      project: selectedProject,
    }]);
    setForwardStack([]);
    setActiveSection(section);
    setSelectedProject(project);
    setSearchQuery('');
    if (section === 'projects' && project) {
      setBreadcrumb(['Home', 'Projects', project.title]);
    } else {
      setBreadcrumb(['Home', label]);
    }
  }

  function navigateBack() {
    if (historyStack.length === 0) return;
    markInteracted(); playClick();
    const prev = historyStack[historyStack.length - 1];
    setForwardStack(f => [{
      section: activeSection,
      label: breadcrumb[breadcrumb.length - 1],
      project: selectedProject,
    }, ...f]);
    setHistoryStack(h => h.slice(0, -1));
    setActiveSection(prev.section);
    setSelectedProject(prev.project);
    if (prev.section === 'projects' && prev.project) {
      setBreadcrumb(['Home', 'Projects', prev.project.title]);
    } else {
      setBreadcrumb(['Home', prev.label]);
    }
  }

  function navigateForward() {
    if (forwardStack.length === 0) return;
    markInteracted(); playClick();
    const next = forwardStack[0];
    setHistoryStack(h => [...h, {
      section: activeSection,
      label: breadcrumb[breadcrumb.length - 1],
      project: selectedProject,
    }]);
    setForwardStack(f => f.slice(1));
    setActiveSection(next.section);
    setSelectedProject(next.project);
    if (next.section === 'projects' && next.project) {
      setBreadcrumb(['Home', 'Projects', next.project.title]);
    } else {
      setBreadcrumb(['Home', next.label]);
    }
  }

  const filteredProjects = useMemo(() => {
    if (!searchQuery || activeSection !== 'projects') return projects;
    const q = searchQuery.toLowerCase();
    return projects.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.stack.some(s => s.toLowerCase().includes(q))
    );
  }, [projects, searchQuery, activeSection]);

  return (
    <div className={styles.root}>
      <a href="#explorer-main" className="skip-to-content">Skip to content</a>

      <TopBar mode="explorer" meta={meta} onSwitchMode={onSwitchMode} onExit={onExit} />

      <div className={styles.workspace}>
        {/* Sidebar */}
        <nav className={styles.sidebar} aria-label="Portfolio navigation">
          <div className={styles.sidebarHeader}>
            <img
              src={meta?.avatar || '/ProjectImages/pfp.jpg'}
              alt={meta?.name || 'Aditya Manoj'}
              className={styles.avatar}
              onError={e => { e.currentTarget.style.display = 'none'; }}
            />
            <div className={styles.sidebarMeta}>
              <div className={styles.sidebarName}>{(meta?.name || 'Aditya').split(' ')[0]}</div>
              <div className={styles.sidebarOnline}>● Online</div>
            </div>
          </div>

          <div className={styles.navList}>
            {NAV_SECTIONS.map(s => (
              <button
                key={s.id}
                id={`nav-${s.id}`}
                className={`${styles.navItem} ${activeSection === s.id && !selectedProject ? styles.navItemActive : ''}`}
                onClick={() => navigate(s.id, s.label)}
                aria-current={activeSection === s.id && !selectedProject ? 'page' : undefined}
              >
                <span className={styles.navIcon} aria-hidden="true">{s.icon}</span>
                <span>{s.label}</span>
              </button>
            ))}
          </div>

          <div className={styles.sidebarStats}>
            <div className={styles.statItem}>
              <span className={styles.statNum}>{projects.length || 0}</span>
              <span className={styles.statLabel}>Projects</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statNum}>{meta?.repositories || '48+'}</span>
              <span className={styles.statLabel}>Repos</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statNum}>{meta?.yearsOfExperience || '5+'}</span>
              <span className={styles.statLabel}>Years</span>
            </div>
          </div>
        </nav>

        {/* Main content */}
        <main className={styles.main} id="explorer-main">
          {/* Toolbar */}
          <div className={styles.toolbar} role="toolbar" aria-label="Navigation toolbar">
            <button
              className={styles.toolBtn}
              onClick={navigateBack}
              disabled={historyStack.length === 0}
              aria-label="Go back"
            >←</button>
            <button
              className={styles.toolBtn}
              onClick={navigateForward}
              disabled={forwardStack.length === 0}
              aria-label="Go forward"
            >→</button>
            <button
              className={styles.toolBtn}
              onClick={() => navigate('home', 'Home')}
              aria-label="Go home"
            >↑</button>

            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
              {breadcrumb.map((crumb, i) => (
                <span key={i}>
                  {i > 0 && <span className={styles.breadcrumbSep} aria-hidden="true"> / </span>}
                  <span className={i === breadcrumb.length - 1 ? styles.breadcrumbActive : styles.breadcrumbItem}>
                    {crumb}
                  </span>
                </span>
              ))}
            </nav>

            <div className={styles.searchBox}>
              <span className={styles.searchIcon} aria-hidden="true">🔍</span>
              <input
                type="search"
                className={styles.searchInput}
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                aria-label="Search portfolio content"
              />
            </div>

            {activeSection === 'projects' && !selectedProject && (
              <div className={styles.viewToggle} role="group" aria-label="View mode">
                <button
                  className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                  onClick={() => { markInteracted(); playClick(); setViewMode('grid'); }}
                  aria-pressed={viewMode === 'grid'}
                  aria-label="Grid view"
                >⊞</button>
                <button
                  className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                  onClick={() => { markInteracted(); playClick(); setViewMode('list'); }}
                  aria-pressed={viewMode === 'list'}
                  aria-label="List view"
                >≡</button>
              </div>
            )}
          </div>

          {/* Content pane */}
          <div className={styles.contentPane}>
            {activeSection === 'home' && (
              <HomeView
                meta={meta}
                readme={readme}
                projects={projects}
                onNavigate={navigate}
                sections={NAV_SECTIONS}
              />
            )}
            {activeSection === 'about' && (
              <MarkdownView title="About Me" content={about} icon="👤" />
            )}
            {activeSection === 'skills' && (
              <SkillsView content={skills} />
            )}
            {activeSection === 'experience' && (
              <MarkdownView title="Experience" content={experience} icon="📋" />
            )}
            {activeSection === 'projects' && !selectedProject && (
              <ProjectsView
                projects={filteredProjects}
                viewMode={viewMode}
                onOpen={p => navigate('projects', 'Projects', p)}
              />
            )}
            {activeSection === 'projects' && selectedProject && (
              <ProjectDetailView
                project={selectedProject}
                onBack={() => navigate('projects', 'Projects')}
              />
            )}
            {activeSection === 'contact' && (
              <ContactView meta={meta} content={contact} />
            )}
            {activeSection === 'resume' && (
              <ResumeView meta={meta} />
            )}
          </div>
        </main>
      </div>

      {/* File preview modal */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => { playClick(); setPreviewFile(null); }}
        />
      )}
    </div>
  );
}

/* ──────────────────────────────────────────────
   Sub-views
────────────────────────────────────────────── */

function HomeView({ meta, readme, projects, onNavigate, sections }) {
  return (
    <div className={styles.homeView}>
      {/* Hero */}
      <div className={styles.homeHero}>
        <div className={styles.heroLeft}>
          <img
            src={meta?.avatar || '/ProjectImages/pfp.jpg'}
            alt={meta?.name || 'Aditya Manoj'}
            className={styles.heroAvatar}
            onError={e => { e.currentTarget.style.display = 'none'; }}
          />
        </div>
        <div className={styles.heroRight}>
          <div className={styles.heroGreeting}>guest@portfolio:~$ whoami</div>
          <h1 className={styles.heroName}>{meta?.name || 'Aditya Manoj A'}</h1>
          <p className={styles.heroTitle}>{meta?.title || 'Full-Stack Developer & Systems Engineer'}</p>
          <p className={styles.heroLocation}>
            <span aria-hidden="true">📍</span> {meta?.location || 'Bengaluru / Kerala, India'}
          </p>
          <div className={styles.heroStats}>
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>{meta?.repositories || '48+'}</span>
              <span className={styles.heroStatLabel}>Repositories</span>
            </div>
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>{meta?.yearsOfExperience || '5+'}</span>
              <span className={styles.heroStatLabel}>Years Exp.</span>
            </div>
            <div className={styles.heroStat}>
              <span className={styles.heroStatNum}>{projects.length}</span>
              <span className={styles.heroStatLabel}>Projects</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick-access folder grid */}
      <div className={styles.homeGrid}>
        <div className={styles.homeGridLabel}>QUICK ACCESS</div>
        <div className={styles.folderGrid}>
          {sections.filter(s => s.id !== 'home').map(s => (
            <button
              key={s.id}
              className={styles.folderCard}
              onClick={() => onNavigate(s.id, s.label)}
              aria-label={`Open ${s.label}`}
            >
              <div className={styles.folderIcon}>{s.icon}</div>
              <div className={styles.folderLabel}>{s.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* README preview */}
      {readme && (
        <div className={styles.readmeSection}>
          <div className={styles.readmeSectionLabel}>📄 README.md</div>
          <div className={styles.readmeContent}>
            <SafeMarkdown>{readme.slice(0, 600) + (readme.length > 600 ? '...' : '')}</SafeMarkdown>
          </div>
        </div>
      )}
    </div>
  );
}

function MarkdownView({ title, content, icon }) {
  return (
    <div className={styles.markdownView}>
      <div className={styles.fileViewHeader}>
        <span className={styles.fileViewIcon}>{icon}</span>
        <span className={styles.fileViewTitle}>{title}</span>
        <span className={styles.fileViewExt}>.md</span>
      </div>
      <SafeMarkdown className={styles.markdownContent}>{content}</SafeMarkdown>
    </div>
  );
}

function SkillsView({ content }) {
  const categories = useMemo(() => {
    if (!content) return [];
    const cats = [];
    const parts = content.split(/^## /m);
    for (const part of parts) {
      const lines = part.trim().split('\n');
      if (!lines[0]) continue;
      const title = lines[0].trim();
      const skillsArr = lines
        .slice(1)
        .filter(l => l.startsWith('- '))
        .flatMap(l => l.replace(/^- /, '').split(',').map(s => s.trim()))
        .filter(Boolean);
      if (title && skillsArr.length > 0) cats.push({ title, skills: skillsArr });
    }
    return cats;
  }, [content]);

  return (
    <div className={styles.skillsView}>
      <div className={styles.fileViewHeader}>
        <span className={styles.fileViewIcon}>⚡</span>
        <span className={styles.fileViewTitle}>Skills</span>
        <span className={styles.fileViewExt}>.md</span>
      </div>

      {categories.length > 0 ? (
        <div className={styles.skillsGrid}>
          {categories.map(cat => (
            <div key={cat.title} className={styles.skillCategory}>
              <div className={styles.skillCatTitle}>{cat.title}</div>
              <div className={styles.skillTags}>
                {cat.skills.map(s => (
                  <span key={s} className={styles.skillTag}>{s}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <SafeMarkdown className={styles.markdownContent}>{content}</SafeMarkdown>
      )}
    </div>
  );
}

function ProjectsView({ projects, viewMode, onOpen }) {
  if (projects.length === 0) {
    return (
      <div className={styles.emptyState}>
        <div className={styles.emptyIcon}>📭</div>
        <div className={styles.emptyText}>No projects found</div>
      </div>
    );
  }

  return (
    <div className={styles.projectsView}>
      <div className={styles.fileViewHeader}>
        <span className={styles.fileViewIcon}>📁</span>
        <span className={styles.fileViewTitle}>Projects</span>
        <span className={styles.fileViewMeta}>{projects.length} items</span>
      </div>

      {viewMode === 'grid' ? (
        <div className={styles.projectGrid}>
          {projects.map(p => <ProjectCard key={p.slug} project={p} onOpen={onOpen} />)}
        </div>
      ) : (
        <div className={styles.projectList}>
          {projects.map(p => <ProjectListItem key={p.slug} project={p} onOpen={onOpen} />)}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project, onOpen }) {
  return (
    <button
      className={styles.projectCard}
      onClick={() => onOpen(project)}
      aria-label={`Open project: ${project.title}`}
    >
      <div className={styles.projectCardImage}>
        {project.image ? (
          <img
            src={project.image}
            alt={project.title}
            className={styles.projectImg}
            onError={e => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.parentElement.classList.add(styles.imgFallback);
            }}
          />
        ) : (
          <div className={styles.projectImgPlaceholder}>📁</div>
        )}
        <div className={styles.projectCardOverlay}>
          <span className={styles.projectCardOpen}>Open →</span>
        </div>
      </div>
      <div className={styles.projectCardBody}>
        <div className={styles.projectCardTitle}>{project.title}</div>
        <div className={styles.projectCardYear}>{project.year} · {project.category}</div>
        <div className={styles.projectCardTags}>
          {project.stack.slice(0, 3).map(t => (
            <span key={t} className={styles.projectTag}>{t}</span>
          ))}
          {project.stack.length > 3 && (
            <span className={styles.projectTagMore}>+{project.stack.length - 3}</span>
          )}
        </div>
      </div>
    </button>
  );
}

function ProjectListItem({ project, onOpen }) {
  return (
    <button
      className={styles.projectListItem}
      onClick={() => onOpen(project)}
      aria-label={`Open project: ${project.title}`}
    >
      <div className={styles.listItemIcon}>
        {project.image
          ? <img src={project.image} alt="" className={styles.listItemImg} onError={e => { e.currentTarget.style.display = 'none'; }} />
          : <span>📄</span>
        }
      </div>
      <div className={styles.listItemBody}>
        <div className={styles.listItemTitle}>{project.title}</div>
        <div className={styles.listItemDesc}>{(project.description || '').slice(0, 100)}…</div>
      </div>
      <div className={styles.listItemMeta}>
        <span className={styles.listItemYear}>{project.year}</span>
        <div className={styles.listItemTags}>
          {project.stack.slice(0, 2).map(t => <span key={t} className={styles.projectTag}>{t}</span>)}
        </div>
      </div>
    </button>
  );
}

function ProjectDetailView({ project, onBack }) {
  return (
    <div className={styles.projectDetail}>
      <button className={styles.backBtn} onClick={onBack} aria-label="Back to projects">
        ← Back to Projects
      </button>

      <div className={styles.projectDetailHeader}>
        {project.image && (
          <div className={styles.projectDetailImage}>
            <img src={project.image} alt={project.title} onError={e => { e.currentTarget.style.display = 'none'; }} />
          </div>
        )}
        <div className={styles.projectDetailMeta}>
          <h1 className={styles.projectDetailTitle}>{project.title}</h1>
          <div className={styles.projectDetailYear}>{project.year} · {project.category}</div>
          <div className={styles.projectDetailTags}>
            {project.stack.map(t => <span key={t} className={styles.projectTag}>{t}</span>)}
          </div>
          <div className={styles.projectDetailLinks}>
            {Object.entries(project.links || {}).map(([label, url]) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.projectLink}
                aria-label={`${label} for ${project.title}`}
              >
                {label === 'GitHub' ? '⬡' : '→'} {label}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.projectDetailContent}>
        <SafeMarkdown>{project.rawContent || project.description || ''}</SafeMarkdown>
      </div>
    </div>
  );
}

function ContactView({ meta, content }) {
  return (
    <div className={styles.contactView}>
      <div className={styles.fileViewHeader}>
        <span className={styles.fileViewIcon}>✉</span>
        <span className={styles.fileViewTitle}>Contact</span>
        <span className={styles.fileViewExt}>.md</span>
      </div>

      <div className={styles.contactGrid}>
        {meta?.email && (
          <a href={`mailto:${meta.email}`} className={styles.contactCard} aria-label={`Email: ${meta.email}`}>
            <span className={styles.contactIcon}>✉</span>
            <div>
              <div className={styles.contactLabel}>Email</div>
              <div className={styles.contactVal}>{meta.email}</div>
            </div>
          </a>
        )}
        {meta?.github && (
          <a href={meta.github} target="_blank" rel="noopener noreferrer" className={styles.contactCard} aria-label="GitHub profile">
            <span className={styles.contactIcon}>⬡</span>
            <div>
              <div className={styles.contactLabel}>GitHub</div>
              <div className={styles.contactVal}>@AdityaManoja</div>
            </div>
          </a>
        )}
        {meta?.linkedin && (
          <a href={meta.linkedin} target="_blank" rel="noopener noreferrer" className={styles.contactCard} aria-label="LinkedIn profile">
            <span className={styles.contactIcon}>in</span>
            <div>
              <div className={styles.contactLabel}>LinkedIn</div>
              <div className={styles.contactVal}>aditya-manoj-a</div>
            </div>
          </a>
        )}
        {meta?.location && (
          <div className={styles.contactCard}>
            <span className={styles.contactIcon}>📍</span>
            <div>
              <div className={styles.contactLabel}>Location</div>
              <div className={styles.contactVal}>{meta.location}</div>
            </div>
          </div>
        )}
      </div>

      {content && (
        <div style={{ marginTop: '24px' }}>
          <SafeMarkdown className={styles.markdownContent}>{content}</SafeMarkdown>
        </div>
      )}
    </div>
  );
}

function ResumeView({ meta }) {
  return (
    <div className={styles.resumeView}>
      <div className={styles.fileViewHeader}>
        <span className={styles.fileViewIcon}>📄</span>
        <span className={styles.fileViewTitle}>Resume</span>
        <span className={styles.fileViewExt}>.pdf</span>
      </div>
      <div className={styles.resumeCard}>
        <div className={styles.resumeIcon}>📄</div>
        <div className={styles.resumeTitle}>resume.pdf</div>
        <div className={styles.resumeSubtitle}>{meta?.name} — Full-Stack Developer</div>
        {meta?.resume ? (
          <a
            href={meta.resume}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.resumeDownloadBtn}
            aria-label="Download or view resume PDF"
          >
            ↓ Download / View Resume
          </a>
        ) : (
          <p className={styles.resumeUnavail}>Resume file not configured in portfolio.md</p>
        )}
      </div>
    </div>
  );
}

function FilePreviewModal({ file, onClose }) {
  return (
    <div className={styles.previewOverlay} role="dialog" aria-modal="true">
      <div className={styles.previewModal}>
        <div className={styles.previewHeader}>
          <span>📄 {file.title}</span>
          <button className={styles.previewClose} onClick={onClose} aria-label="Close preview">✕</button>
        </div>
        <div className={styles.previewBody}>
          <SafeMarkdown>{file.content}</SafeMarkdown>
        </div>
      </div>
    </div>
  );
}
