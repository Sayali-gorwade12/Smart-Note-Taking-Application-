const NOTES_KEY = 'smartnote_notes_v1';
const FOLDERS_KEY = 'smartnote_folders_v1';
const PREFS_KEY = 'smartnote_prefs_v1';
const INIT_KEY = 'smartnote_initialized_v1';

export const DEFAULT_FOLDERS = [
  { id: 'folder-personal', name: 'Personal', color: '#3b82f6' },
  { id: 'folder-work', name: 'Work', color: '#8b5cf6' },
  { id: 'folder-study', name: 'Study', color: '#10b981' },
  { id: 'folder-ideas', name: 'Ideas', color: '#f59e0b' }
];

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();

export const SEED_NOTES = [
  {
    id: 'seed-1',
    title: 'Welcome to SmartNote (MERN Stack)',
    content: `# Getting Started with SmartNote

Your notes are stored persistently in your browser's localStorage and automatically synced with the Express + MongoDB backend whenever available.

## Key Features
- Create, edit, and delete notes in real time
- Search instantaneously by title, content, or tag
- Organize with custom folders and multi-tag chips
- Pin critical notes to keep them anchored at the top
- Group favorite notes using the Favorites toggle or sidebar view
- Use Smart Assist tools to auto-suggest tags or summarize long notes`,
    folder: 'Personal',
    tags: ['welcome', 'guide', 'mern'],
    isPinned: true,
    isFavorite: true,
    color: 'amber',
    createdAt: minsAgo(180),
    updatedAt: minsAgo(10)
  },
  {
    id: 'seed-2',
    title: 'MERN Architecture Checklist',
    content: `## Stack Layers
- MongoDB & Mongoose schemas for Notes and Folders
- Express REST API (/api/notes, /api/folders, /api/health)
- React 19 + Vite responsive 3-pane workspace
- Node.js runtime with automatic local JSON fallback

## Next Milestones
- Add custom study folders for semester subjects
- Test offline persistence across browser reloads`,
    folder: 'Work',
    tags: ['architecture', 'react', 'mongodb'],
    isPinned: false,
    isFavorite: true,
    color: 'violet',
    createdAt: minsAgo(120),
    updatedAt: minsAgo(25)
  },
  {
    id: 'seed-3',
    title: 'Operating Systems — Unit 3 Notes',
    content: `CPU Scheduling & Deadlock Avoidance:
- Round Robin ensures fair time-quantum allocation for interactive processes.
- Banker's Algorithm checks safe state before granting resource requests.
- Remember to review semaphore vs mutex synchronization examples before Friday's quiz.`,
    folder: 'Study',
    tags: ['exam', 'cs', 'summary'],
    isPinned: false,
    isFavorite: false,
    color: 'emerald',
    createdAt: minsAgo(90),
    updatedAt: minsAgo(45)
  },
  {
    id: 'seed-4',
    title: 'Weekend App Ideas',
    content: `1. Flashcard generator from Markdown study notes
2. Keyboard-first Pomodoro timer synced with active tasks
3. Reading list tracker with quick tag filters`,
    folder: 'Ideas',
    tags: ['brainstorm', 'projects'],
    isPinned: false,
    isFavorite: false,
    color: 'sky',
    createdAt: minsAgo(60),
    updatedAt: minsAgo(60)
  }
];

export function loadBrowserState() {
  try {
    const initialized = localStorage.getItem(INIT_KEY);
    if (!initialized) {
      localStorage.setItem(NOTES_KEY, JSON.stringify(SEED_NOTES));
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(DEFAULT_FOLDERS));
      localStorage.setItem(INIT_KEY, '1');
      return {
        notes: SEED_NOTES,
        folders: DEFAULT_FOLDERS
      };
    }

    const rawNotes = localStorage.getItem(NOTES_KEY);
    const rawFolders = localStorage.getItem(FOLDERS_KEY);
    const notes = rawNotes ? JSON.parse(rawNotes) : [];
    const folders = rawFolders ? JSON.parse(rawFolders) : DEFAULT_FOLDERS;

    return {
      notes: Array.isArray(notes) ? notes : [],
      folders: Array.isArray(folders) && folders.length > 0 ? folders : DEFAULT_FOLDERS
    };
  } catch {
    return { notes: [], folders: DEFAULT_FOLDERS };
  }
}

export function saveNotesToBrowser(notes) {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function saveFoldersToBrowser(folders) {
  try {
    localStorage.setItem(FOLDERS_KEY, JSON.stringify(folders));
    localStorage.setItem(INIT_KEY, '1');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      groupFavorites: parsed.groupFavorites !== undefined ? Boolean(parsed.groupFavorites) : true,
      sortBy: ['updatedAt', 'createdAt', 'title'].includes(parsed.sortBy) ? parsed.sortBy : 'updatedAt'
    };
  } catch {
    return { theme: 'light', groupFavorites: true, sortBy: 'updatedAt' };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'have', 'are', 'was',
  'were', 'will', 'into', 'about', 'note', 'notes', 'using', 'when', 'where', 'which',
  'their', 'there', 'what', 'they', 'been', 'also', 'more', 'can', 'just', 'like', 'some'
]);

/**
 * Smart local NLP helper: extracts candidate tags from title and content.
 */
export function suggestSmartTags(title = '', content = '', existingTags = []) {
  const text = `${title} ${content}`.toLowerCase();
  const existing = new Set(existingTags.map((t) => t.toLowerCase()));
  const counts = new Map();

  const words = text.match(/[a-z][a-z0-9-]{2,18}/g) || [];
  for (const w of words) {
    if (STOP_WORDS.has(w) || existing.has(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word]) => word);
}

/**
 * Smart local summarizer: extracts key lines or sentences as concise takeaways.
 */
export function generateSmartSummary(title = '', content = '') {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*#\d.)\s]+/, '').trim())
    .filter((l) => l.length > 18);

  if (lines.length === 0) {
    return `Summary of "${title || 'Untitled Note'}": Add more details to generate key takeaways.`;
  }

  const picked = lines.slice(0, 3).map((line) => {
    const firstSentence = line.split(/(?<=[.!?])\s+/)[0];
    return `- ${firstSentence.length > 140 ? `${firstSentence.slice(0, 137)}...` : firstSentence}`;
  });

  return `## Smart Summary\n${picked.join('\n')}`;
}

export const NOTE_TEMPLATES = [
  {
    id: 'meeting',
    label: 'Meeting Notes',
    title: 'Meeting Notes — ',
    tags: ['meeting', 'action-items'],
    content: `## Attendees\n- \n\n## Agenda\n- \n\n## Key Decisions\n- \n\n## Action Items\n- [ ] `
  },
  {
    id: 'study',
    label: 'Study Summary',
    title: 'Study Notes — ',
    tags: ['study', 'revision'],
    content: `## Core Concepts\n- \n\n## Important Formulas / Definitions\n- \n\n## Questions to Review\n- `
  },
  {
    id: 'tasks',
    label: 'Daily Checklist',
    title: 'Daily Plan',
    tags: ['tasks', 'daily'],
    content: `## Top Priorities\n- [ ] \n- [ ] \n- [ ] \n\n## Quick Notes\n- `
  }
];
