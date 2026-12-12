/**
 * Portfolio Markdown Parser
 * Parses the single portfolio.md file into structured data
 * for use across Terminal Mode and Explorer Mode.
 */

/** @typedef {Object} FrontMatter
 * @property {string} name
 * @property {string} title
 * @property {string} username
 * @property {string} guestUsername
 * @property {string} email
 * @property {string} location
 * @property {string} avatar
 * @property {string} resume
 * @property {string} github
 * @property {string} linkedin
 * @property {string} website
 * @property {string} repositories
 * @property {string} yearsOfExperience
 * @property {string} productionDelivery
 */

/** @typedef {Object} Project
 * @property {string} title
 * @property {string} slug
 * @property {string} year
 * @property {string} category
 * @property {string} description
 * @property {string[]} stack
 * @property {Record<string,string>} links
 * @property {string} image
 * @property {string} rawContent
 */

/** @typedef {Object} PortfolioData
 * @property {FrontMatter} meta
 * @property {string} readme
 * @property {string} about
 * @property {string} skills
 * @property {string} experience
 * @property {string} contact
 * @property {Project[]} projects
 * @property {Record<string, string>} sections
 */

/**
 * Parses YAML-ish frontmatter from markdown string
 * @param {string} raw
 * @returns {{ meta: FrontMatter, body: string }}
 */
function parseFrontmatter(raw) {
  const fmMatch = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!fmMatch) return { meta: {}, body: raw };

  const yamlStr = fmMatch[1];
  const body = fmMatch[2];

  /** @type {Record<string, string>} */
  const meta = {};
  for (const line of yamlStr.split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key) meta[key] = value;
  }

  return { meta: /** @type {FrontMatter} */ (meta), body };
}

/**
 * Splits markdown body into top-level sections (# Heading)
 * @param {string} body
 * @returns {Record<string, string>}
 */
function splitSections(body) {
  const sections = {};
  const parts = body.split(/^(?=# )/m);

  for (const part of parts) {
    const headingMatch = part.match(/^# (.+)\n/);
    if (!headingMatch) continue;
    const key = headingMatch[1].trim().toLowerCase().replace(/\s+/g, '-');
    const content = part.replace(/^# .+\n/, '').trim();
    sections[key] = content;
  }

  return sections;
}

/**
 * Parses the Projects section into structured Project objects
 * @param {string} projectsSection
 * @returns {Project[]}
 */
function parseProjects(projectsSection) {
  if (!projectsSection) return [];

  const projects = [];
  // Split on ## headings
  const parts = projectsSection.split(/^(?=## )/m);

  for (const part of parts) {
    const headingMatch = part.match(/^## (.+)\n/);
    if (!headingMatch) continue;

    const title = headingMatch[1].trim();
    const rest = part.replace(/^## .+\n/, '').trim();

    // Extract Year and Category
    const yearMatch = rest.match(/\*\*Year:\*\*\s*(\d{4})/);
    const categoryMatch = rest.match(/\*\*Category:\*\*\s*(.+)/);

    // Extract Stack
    const stackMatch = rest.match(/\*\*Stack:\*\*\s*(.+)/);
    const stack = stackMatch
      ? stackMatch[1].split(',').map(s => s.trim())
      : [];

    // Extract Image
    const imageMatch = rest.match(/\*\*Image:\*\*\s*(.+)/);
    const image = imageMatch ? imageMatch[1].trim() : '';

    // Extract Links
    const links = {};
    const linkMatches = [...rest.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
    for (const m of linkMatches) {
      links[m[1]] = m[2];
    }

    // Clean description (remove meta lines)
    const description = rest
      .replace(/\*\*Year:\*\*.*\n?/g, '')
      .replace(/\*\*Category:\*\*.*\n?/g, '')
      .replace(/\*\*Stack:\*\*.*\n?/g, '')
      .replace(/\*\*Image:\*\*.*\n?/g, '')
      .replace(/\*\*Links:\*\*.*\n?/g, '')
      .replace(/- \[.*?\]\(.*?\)\n?/g, '')
      .trim();

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();

    projects.push({
      title,
      slug,
      year: yearMatch ? yearMatch[1] : '2024',
      category: categoryMatch ? categoryMatch[1].trim() : 'Projects',
      description,
      stack,
      links,
      image,
      rawContent: rest,
    });
  }

  return projects;
}

/**
 * Fetches and parses the portfolio Markdown file
 * @returns {Promise<PortfolioData>}
 */
export async function fetchPortfolio() {
  const res = await fetch('/content/portfolio.md');
  if (!res.ok) throw new Error(`Failed to fetch portfolio.md: ${res.status}`);

  const raw = await res.text();
  const { meta, body } = parseFrontmatter(raw);
  const sections = splitSections(body);

  const projects = parseProjects(sections['projects'] || '');

  return {
    meta: /** @type {FrontMatter} */ (meta),
    readme: sections['readme'] || '',
    about: sections['about'] || '',
    skills: sections['skills'] || '',
    experience: sections['experience'] || '',
    contact: sections['contact'] || '',
    projects,
    sections,
  };
}

/**
 * Generates the virtual filesystem tree from portfolio data
 * @param {PortfolioData} data
 * @returns {Object}
 */
export function buildFileSystem(data) {
  const { projects } = data;

  const projectFiles = {};
  for (const p of projects) {
    projectFiles[`${p.slug}.md`] = {
      type: 'file',
      name: `${p.slug}.md`,
      content: `# ${p.title}\n\n${p.rawContent}`,
      displayName: p.title,
    };
  }

  return {
    '~': {
      type: 'dir',
      children: {
        portfolio: {
          type: 'dir',
          children: {
            'README.md': { type: 'file', name: 'README.md', content: data.readme },
            'about.md': { type: 'file', name: 'about.md', content: data.about },
            'skills.md': { type: 'file', name: 'skills.md', content: data.skills },
            'experience.md': { type: 'file', name: 'experience.md', content: data.experience },
            'contact.md': { type: 'file', name: 'contact.md', content: data.contact },
            projects: {
              type: 'dir',
              children: projectFiles,
            },
            assets: {
              type: 'dir',
              children: {
                'avatar.png': { type: 'file', name: 'avatar.png', content: '[Binary image asset]' },
              },
            },
            'resume.pdf': { type: 'file', name: 'resume.pdf', content: '[PDF Resume - opens download]' },
          },
        },
      },
    },
  };
}

/**
 * Resolves a virtual path to a filesystem node
 * @param {Object} fs
 * @param {string} path
 * @returns {Object|null}
 */
export function resolvePath(fs, path) {
  const normalized = path.replace(/^~\//, '').replace(/^\//, '');
  if (path === '~' || path === '/') return fs['~'];

  const parts = normalized.split('/').filter(Boolean);
  let node = fs['~'];

  if (path.startsWith('~/') || !path.startsWith('/')) {
    node = fs['~'];
  }

  for (const part of parts) {
    if (!node || node.type !== 'dir') return null;
    node = node.children?.[part] || null;
  }

  return node;
}
