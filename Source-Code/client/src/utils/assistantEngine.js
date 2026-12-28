// FirstPR built-in beginner-friendly AI Help Assistant engine.
// Provides instant step-by-step GitHub, open-source, and coding guidance
// with zero external API keys required (works locally and on GitHub Pages).

export const STARTER_PROMPTS = [
  'How do I fork a repo?',
  'Explain pull requests',
  'How to write a good commit?',
  'How to claim an issue?',
  'Fix a merge conflict',
  'Explain async/await in JS',
];

export function createWelcomeMessage(username = '') {
  const cleanUser = (username || '').trim().replace(/^@/, '');
  return {
    id: 'welcome',
    role: 'assistant',
    createdAt: new Date().toISOString(),
    title: cleanUser
      ? `Hi @${cleanUser}! I'm your FirstPR AI Helper`
      : "Hi! I'm your FirstPR AI Helper",
    summary:
      'Ask me anything about GitHub, open-source contributions, issues, forks, commits, pull requests, or beginner coding topics.',
    steps: [],
    codeExample: null,
    codeLabel: null,
    tip: 'Tip: Click any suggestion chip below or type your own question in plain English.',
    suggestions: STARTER_PROMPTS,
  };
}

function buildKnowledgeBase(username = '') {
  const user = (username || '').trim().replace(/^@/, '') || '<your-username>';

  return [
    {
      id: 'fork',
      keywords: ['fork', 'forking', 'copy repo', 'own copy'],
      title: 'How to Fork a Repository',
      summary:
        'A fork is your own personal copy of someone else’s GitHub repository. You can freely edit and push to your fork without affecting the original project.',
      steps: [
        'Open the repository page on GitHub.',
        'Click the Fork button in the top-right corner.',
        'Choose your GitHub account as the owner and click Create fork.',
        'Clone your forked copy to your computer so you can start coding.',
      ],
      codeLabel: 'Clone your fork & connect upstream',
      codeExample: `git clone https://github.com/${user}/<repo-name>.git\ncd <repo-name>\ngit remote add upstream https://github.com/<owner>/<repo-name>.git\ngit remote -v`,
      tip: 'Always add the original repo as "upstream" so you can pull future updates easily.',
      suggestions: ['How to create a branch?', 'Explain pull requests', 'What is git clone?'],
    },
    {
      id: 'clone',
      keywords: ['clone', 'download repo', 'upstream', 'remote'],
      title: 'Cloning a Repository & Setting Up Remotes',
      summary:
        'Cloning downloads a GitHub repository (along with its full commit history) onto your local machine so you can edit files in VS Code.',
      steps: [
        'Copy the HTTPS URL from the green Code button on your forked GitHub repo.',
        'Open your terminal in the folder where you keep projects.',
        'Run git clone with the URL, then cd into the new folder.',
        'Add the original repository as upstream so you can stay synced.',
      ],
      codeLabel: 'Terminal commands',
      codeExample: `git clone https://github.com/${user}/<repo-name>.git\ncd <repo-name>\ngit remote -v`,
      tip: '"origin" points to your fork; "upstream" points to the original project.',
      suggestions: ['How do I fork a repo?', 'How to create a branch?', 'How to push my changes?'],
    },
    {
      id: 'branch',
      keywords: ['branch', 'branching', 'checkout', 'switch', 'new branch', 'feature branch'],
      title: 'Creating a Feature Branch',
      summary:
        'Branches let you work on a bug fix or feature safely in isolation without messing up the main branch.',
      steps: [
        'Switch to the main branch first.',
        'Pull the latest changes from upstream so your code is up to date.',
        'Create and switch to a new branch named after your issue.',
        'Make all your edits on this new branch.',
      ],
      codeLabel: 'Sync & create a branch',
      codeExample: `git checkout main\ngit pull upstream main\ngit checkout -b fix/issue-12-short-name`,
      tip: 'Use clear prefixes: fix/ for bug fixes, feat/ for features, docs/ for documentation.',
      suggestions: ['How to write a good commit?', 'How to push my changes?', 'Fix a merge conflict'],
    },
    {
      id: 'commit',
      keywords: ['commit', 'git add', 'stage', 'staging', 'commit message', 'conventional'],
      title: 'Staging & Writing Good Git Commits',
      summary:
        'A commit is a saved snapshot of your changes with a short message explaining what you changed and why.',
      steps: [
        'Check which files you edited with git status.',
        'Review exact line-by-line changes with git diff.',
        'Stage only the files related to your issue using git add.',
        'Commit with a clear, present-tense conventional message.',
      ],
      codeLabel: 'Stage, commit & verify',
      codeExample: `git status\ngit add src/Button.jsx\ngit commit -m "fix: improve button contrast (#42)"`,
      tip: 'Use prefixes like fix:, feat:, docs:, or test: — maintainers love concise, clear commits.',
      suggestions: ['How to push my changes?', 'How to undo my last commit?', 'Explain pull requests'],
    },
    {
      id: 'push',
      keywords: ['push', 'upload', 'send code', 'non-fast-forward', 'rejected'],
      title: 'Pushing Your Branch to GitHub',
      summary:
        'Pushing uploads your local commits from your computer to your forked repository on GitHub so you can open a Pull Request.',
      steps: [
        'Make sure your changes are committed (check git status).',
        'Run git push -u origin <your-branch-name> the first time you push that branch.',
        'On future commits to the same branch, simply run git push.',
        'Open your fork on GitHub and click Compare & pull request.',
      ],
      codeLabel: 'Push your branch',
      codeExample: `git push -u origin fix/issue-12-short-name`,
      tip: 'Never force-push (git push -f) to main. Only push to your own feature branch.',
      suggestions: ['Explain pull requests', 'Fix a merge conflict', 'How to undo my last commit?'],
    },
    {
      id: 'pull-request',
      keywords: ['pull request', 'pr', 'open pr', 'create pr', 'code review', 'merge pr'],
      title: 'How Pull Requests (PRs) Work',
      summary:
        'A Pull Request asks the original repository maintainers to review your code changes and merge them into the main project.',
      steps: [
        'Push your feature branch to your GitHub fork.',
        'Go to the repository on GitHub and click Compare & pull request.',
        'Write a clear title, summarize your fix, and explain how you tested it.',
        'Include "Closes #<issue-number>" so GitHub auto-links and closes the issue when merged.',
        'Respond politely to reviewer feedback and push follow-up commits to the same branch.',
      ],
      codeLabel: 'Great PR description template',
      codeExample: `Closes #42\n\n## What changed\n- Fixed mobile alignment on the navbar button\n\n## How I tested\n- Verified locally with npm test and mobile viewport`,
      tip: 'Keep each PR small and focused on one issue — small PRs get reviewed and merged much faster.',
      suggestions: ['How to claim an issue?', 'Fix a merge conflict', 'What is open source?'],
    },
    {
      id: 'issue',
      keywords: ['issue', 'good first issue', 'help wanted', 'claim', 'assign', 'find issue'],
      title: 'Finding & Claiming Beginner-Friendly Issues',
      summary:
        'Issues are tasks, bugs, or feature requests tracked on GitHub. Look for "good first issue" or "help wanted" labels that are unassigned.',
      steps: [
        'Use FirstPR’s Explore Issues tab and filter by your preferred language.',
        'Check that the issue has no assignees and no open PR already solving it.',
        'Read the issue description, comments, and the repo’s CONTRIBUTING.md.',
        'Post a polite comment asking to work on it and briefly share your plan.',
      ],
      codeLabel: 'Polite comment example',
      codeExample: `Hi! I'd love to work on this issue as a first contribution.\nI plan to inspect <file-name> and add a focused fix with tests.\nCould you please assign this to me if it's still available?`,
      tip: 'Never spam "assign me please" — mentioning what you plan to do stands out to maintainers.',
      suggestions: ['How do I fork a repo?', 'What is open source?', 'Explain pull requests'],
    },
    {
      id: 'conflict',
      keywords: ['merge conflict', 'conflict', '<<<<', '====', '>>>>', 'rebase'],
      title: 'How to Fix a Git Merge Conflict',
      summary:
        'A merge conflict happens when two people edit the exact same lines of a file. Git pauses and asks you to pick the right final code.',
      steps: [
        'Fetch and pull the latest upstream main into your branch.',
        'Open the conflicted file in VS Code — look for <<<<<<<, =======, and >>>>>>> markers.',
        'Choose Keep Current, Keep Incoming, or combine both cleanly, and remove the markers.',
        'Save, test the code, stage the fixed file, commit, and push.',
      ],
      codeLabel: 'Resolve & continue',
      codeExample: `git fetch upstream\ngit merge upstream/main\n# ...fix conflict markers in your editor...\ngit add <fixed-file>\ngit commit -m "chore: resolve merge conflict with main"\ngit push`,
      tip: 'Syncing your branch with upstream/main regularly prevents most merge conflicts.',
      suggestions: ['How to create a branch?', 'How to undo my last commit?', 'Explain pull requests'],
    },
    {
      id: 'undo',
      keywords: ['undo', 'revert', 'reset', 'mistake', 'stash', 'discard', 'delete commit'],
      title: 'How to Undo Mistakes Safely in Git',
      summary:
        'Made a mistake? Git makes it easy to temporarily save work or undo a commit without losing code.',
      steps: [
        'Temporarily hide uncommitted changes with git stash (restore later with git stash pop).',
        'Discard edits in one single file with git restore <file>.',
        'Undo your last commit while keeping your edited files using git reset --soft HEAD~1.',
        'For commits already pushed to a shared branch, prefer git revert <hash>.',
      ],
      codeLabel: 'Common safe undo commands',
      codeExample: `git stash                     # save edits temporarily\ngit stash pop                 # bring them back\ngit restore path/to/file.js   # discard edits in one file\ngit reset --soft HEAD~1       # undo last commit, keep changes`,
      tip: 'Avoid git reset --hard unless you are 100% sure you want to permanently delete uncommitted work.',
      suggestions: ['How to write a good commit?', 'Fix a merge conflict', 'How to push my changes?'],
    },
    {
      id: 'open-source',
      keywords: ['open source', 'opensource', 'beginner', 'start', 'first contribution', 'how to contribute'],
      title: 'Getting Started with Open Source',
      summary:
        'Open-source software has publicly viewable source code anyone can learn from, improve, and share through GitHub contributions.',
      steps: [
        'Start small: fix typos, improve docs, add tests, or pick a "good first issue".',
        'Pick a project written in a language you already know.',
        'Read README.md and CONTRIBUTING.md before editing any code.',
        'Follow the standard workflow: Issue → Fork → Clone → Branch → Commit → Push → Pull Request.',
      ],
      codeLabel: 'The 5-command beginner cycle',
      codeExample: `git clone https://github.com/${user}/<repo>.git\ncd <repo>\ngit checkout -b fix/my-first-pr\n# edit & test files\ngit add . && git commit -m "docs: fix typo" && git push -u origin fix/my-first-pr`,
      tip: 'Documentation and small bug fixes are real, valued open-source contributions!',
      suggestions: ['How to claim an issue?', 'How do I fork a repo?', 'Explain pull requests'],
    },
    {
      id: 'async',
      keywords: ['async', 'await', 'promise', 'fetch', 'api call', 'javascript async'],
      title: 'Understanding async / await in JavaScript',
      summary:
        'async/await lets you write asynchronous code (like API requests with fetch) so it reads cleanly from top to bottom without nested callbacks.',
      steps: [
        'Mark your function with the async keyword so you can use await inside it.',
        'Use await before any function that returns a Promise (like fetch or response.json()).',
        'Wrap network calls in try { ... } catch (error) { ... } to handle failures gracefully.',
        'Always check response.ok before parsing or trusting API data.',
      ],
      codeLabel: 'Clean fetch example',
      codeExample: `async function loadUser(username) {\n  try {\n    const res = await fetch(\`https://api.github.com/users/\${username}\`);\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    const data = await res.json();\n    console.log(data.login, data.public_repos);\n  } catch (err) {\n    console.error('Failed to load user:', err.message);\n  }\n}`,
      tip: 'Remember: await only works inside an async function (or top-level ES module).',
      suggestions: ['Explain React useState & useEffect', 'What is a REST API?', 'How to debug code?'],
    },
    {
      id: 'react',
      keywords: ['react', 'usestate', 'useeffect', 'component', 'props', 'jsx', 'hook'],
      title: 'React Basics: Components, State & Effects',
      summary:
        'React builds UIs from reusable JavaScript functions called components. State holds changing data, and Effects run side-effects like API calls.',
      steps: [
        'A component is a function that returns JSX (HTML-like markup).',
        'Pass read-only data from parent to child using props.',
        'Use useState(initial) for interactive values that update the screen when changed.',
        'Use useEffect(() => { ... }, [deps]) to fetch data or sync with localStorage.',
      ],
      codeLabel: 'Simple React counter + effect',
      codeExample: `import { useState, useEffect } from 'react';\n\nfunction Counter() {\n  const [count, setCount] = useState(0);\n  useEffect(() => {\n    document.title = \`Count: \${count}\`;\n  }, [count]);\n  return <button onClick={() => setCount(count + 1)}>Clicked {count}</button>;\n}`,
      tip: 'Never mutate state directly — always call the setter function (e.g. setCount).',
      suggestions: ['Explain async/await in JS', 'What is localStorage?', 'How to debug code?'],
    },
    {
      id: 'api',
      keywords: ['rest api', 'api', 'http', 'status code', '404', '500', '429', 'rate limit', 'json'],
      title: 'REST APIs & Common HTTP Status Codes',
      summary:
        'A REST API lets a frontend talk to a backend (or GitHub) over HTTP using URLs and JSON data.',
      steps: [
        'GET retrieves data, POST creates data, PUT/PATCH updates, DELETE removes.',
        '200 OK means success; 201 Created means a new resource was saved.',
        '401 means missing/invalid auth; 404 means URL or repo not found.',
        '429 (or 403 on GitHub) means rate limit reached — wait or add a server token.',
      ],
      codeLabel: 'Quick status cheat sheet',
      codeExample: `200 OK          -> Request succeeded\n400 Bad Request -> Invalid input or query\n401 Unauthorized-> Check your API token\n404 Not Found   -> Check the URL or repo name\n429 Rate Limit  -> Too many requests, wait & retry`,
      tip: 'Never put secret API tokens in frontend React code — keep them in backend .env files.',
      suggestions: ['Explain async/await in JS', 'What is localStorage?', 'How to debug code?'],
    },
    {
      id: 'localstorage',
      keywords: ['localstorage', 'local storage', 'save data', 'persist', 'json.stringify'],
      title: 'Saving Data in the Browser with localStorage',
      summary:
        'localStorage stores simple key-value strings in the user’s browser so preferences and bookmarks survive page refreshes.',
      steps: [
        'Convert objects or arrays to a string using JSON.stringify() before saving.',
        'Save with localStorage.setItem("key", jsonString).',
        'Load with localStorage.getItem("key") and parse with JSON.parse().',
        'Wrap in try/catch in case storage is blocked or full.',
      ],
      codeLabel: 'Save & load example',
      codeExample: `const skills = ['React', 'Python'];\nlocalStorage.setItem('my_skills', JSON.stringify(skills));\n\nconst saved = JSON.parse(localStorage.getItem('my_skills') || '[]');\nconsole.log(saved); // ['React', 'Python']`,
      tip: 'Never store passwords or secret tokens inside localStorage — keep it for non-sensitive preferences.',
      suggestions: ['Explain React useState & useEffect', 'Explain async/await in JS', 'How to debug code?'],
    },
    {
      id: 'python',
      keywords: ['python', 'def', 'list comprehension', 'pip', 'venv', 'virtualenv'],
      title: 'Python Quick Guide for Open Source',
      summary:
        'Most Python open-source projects use a virtual environment (venv) so dependencies don’t clash with your global system.',
      steps: [
        'Create a virtual environment inside the project folder.',
        'Activate it before installing packages with pip.',
        'Install requirements from requirements.txt.',
        'Run automated tests with pytest to verify your fix.',
      ],
      codeLabel: 'Python project setup',
      codeExample: `python -m venv .venv\n# Windows PowerShell:\n.venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\npytest`,
      tip: 'Add .venv/ to .gitignore so you never accidentally commit thousands of library files.',
      suggestions: ['How to write a good commit?', 'How to debug code?', 'Explain pull requests'],
    },
    {
      id: 'debug',
      keywords: ['debug', 'error', 'bug', 'fix error', 'console.log', 'traceback', 'not working'],
      title: 'How to Debug Any Coding Error Step by Step',
      summary:
        'Every developer gets errors — the trick is reading the message carefully and narrowing down the exact line causing the issue.',
      steps: [
        'Read the FIRST error message in the terminal or browser DevTools Console (F12).',
        'Note the exact file name and line number mentioned in the stack trace.',
        'Check inputs and variables just before that line using console.log() or print().',
        'Reproduce the bug, make one small fix at a time, and re-run tests.',
      ],
      codeLabel: 'Useful debugging snippet',
      codeExample: `console.log('DEBUG input:', { username, itemsLength: items?.length });`,
      tip: 'If you paste an error into your browser or ask a maintainer, always include the exact error text and steps to reproduce.',
      suggestions: ['Explain async/await in JS', 'What is a REST API?', 'How to undo my last commit?'],
    },
    {
      id: 'css-tailwind',
      keywords: ['css', 'tailwind', 'flexbox', 'grid', 'responsive', 'mobile'],
      title: 'Making Layouts Responsive with CSS & Tailwind',
      summary:
        'Build mobile-first layouts using Flexbox for 1D rows/columns and CSS Grid for 2D card layouts.',
      steps: [
        'Design for small screens first (single column: grid-cols-1).',
        'Add breakpoint prefixes for larger screens (sm:, md:, lg:).',
        'Use flex-wrap and min-w-0 so text truncates cleanly instead of overflowing.',
        'Test by resizing your browser window down to ~375px width.',
      ],
      codeLabel: 'Responsive Tailwind card grid',
      codeExample: `<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">\n  <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4 min-w-0">\n    Card content\n  </div>\n</div>`,
      tip: 'Open DevTools (F12) → Toggle Device Toolbar (Ctrl+Shift+M) to preview mobile screens instantly.',
      suggestions: ['Explain React useState & useEffect', 'How to debug code?', 'How to write a good commit?'],
    },
    {
      id: 'readme-contributing',
      keywords: ['readme', 'contributing', 'gitignore', 'license', 'docs'],
      title: 'Key Files in Every GitHub Repository',
      summary:
        'Before editing code in a new repo, reading 3 small root files will save you hours of confusion.',
      steps: [
        'README.md — explains what the project does and how to install/run it.',
        'CONTRIBUTING.md — lists coding rules, commit style, testing commands, and PR process.',
        '.gitignore — tells Git which files (node_modules, .env, build/) NOT to commit.',
        'LICENSE — states how others can legally use and contribute to the code.',
      ],
      codeLabel: 'Check important root files quickly',
      codeExample: `ls -la\n# Look for: README.md, CONTRIBUTING.md, LICENSE, .gitignore, package.json`,
      tip: 'Use FirstPR’s Project Guide tab to inspect any repository’s README, CONTRIBUTING.md, and directory tree!',
      suggestions: ['How to claim an issue?', 'What is open source?', 'How to write a good commit?'],
    },
    {
      id: 'java-cpp',
      keywords: ['java', 'c++', 'cpp', 'compile', 'pointer', 'class', 'oop'],
      title: 'Java & C++ Basics for Contributors',
      summary:
        'Both Java and C++ are statically typed, object-oriented languages. Check the project’s build file first before compiling.',
      steps: [
        'For Java, look for pom.xml (Maven) or build.gradle (Gradle) to run builds & tests.',
        'For C++, look for CMakeLists.txt or Makefile.',
        'Follow the project’s existing naming style (camelCase for methods, PascalCase for classes).',
        'Run the build and unit tests after every change to catch type errors early.',
      ],
      codeLabel: 'Quick compile / test commands',
      codeExample: `# Java (Maven)\nmvn test\n\n# Java (Gradle)\n./gradlew test\n\n# C++ (CMake)\ncmake -B build && cmake --build build`,
      tip: 'Always double-check null/bounds checks in Java & C++ — they cause the most common beginner bugs.',
      suggestions: ['How to debug code?', 'How to write a good commit?', 'Explain pull requests'],
    },
  ];
}

export function generateAssistantReply(userText, context = {}) {
  const clean = String(userText || '').trim();
  const lower = clean.toLowerCase();
  const username = context.githubUsername || '';
  const kb = buildKnowledgeBase(username);

  // Friendly greetings
  if (/^(hi|hello|hey|vanakkam|hola|good morning|good afternoon|good evening)\b[!.,\s]*$/i.test(clean)) {
    return {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      createdAt: new Date().toISOString(),
      title: 'Hey there! Ready to contribute?',
      summary:
        'I can walk you through GitHub basics (fork, clone, branch, commit, push, PR), explain open-source issues, or help with JavaScript, React, Python, Java, C++, HTML/CSS, and debugging.',
      steps: [],
      codeLabel: null,
      codeExample: null,
      tip: 'Try asking: "How do I fork a repo?" or "Explain async/await in JS".',
      suggestions: STARTER_PROMPTS,
    };
  }

  // Score each topic by keyword match length & count
  let best = null;
  let bestScore = 0;

  for (const entry of kb) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 3 : kw.length >= 5 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (best && bestScore > 0) {
    return {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'assistant',
      createdAt: new Date().toISOString(),
      title: best.title,
      summary: best.summary,
      steps: best.steps,
      codeLabel: best.codeLabel,
      codeExample: best.codeExample,
      tip: best.tip,
      suggestions: best.suggestions,
    };
  }

  // Helpful fallback for general / unknown coding questions
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    createdAt: new Date().toISOString(),
    title: 'Let’s break that down step by step',
    summary: `I didn't match a specific built-in guide for "${clean.slice(0, 80)}", so here is the best way to tackle any coding or GitHub question as a beginner:`,
    steps: [
      'Identify the exact goal: is it a Git command, an error message, or a code snippet?',
      'Check the repository’s README.md or CONTRIBUTING.md for project-specific rules.',
      'Reproduce the issue locally and inspect the first error message in your terminal or browser console.',
      'Ask again with a keyword like "fork", "branch", "commit", "pull request", "merge conflict", "react", "python", or "async".',
    ],
    codeLabel: null,
    codeExample: null,
    tip: 'Pick one of the quick topics below to jump into a complete step-by-step example.',
    suggestions: STARTER_PROMPTS,
  };
}
