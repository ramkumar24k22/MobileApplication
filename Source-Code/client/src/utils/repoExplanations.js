// Deterministic beginner-friendly explanations for common repository files & folders,
// plus directory tree builder and dynamic Git command generator.

const EXACT_FILE_EXPLANATIONS = {
  'readme.md': 'Main overview of the project: purpose, features, installation steps, and quick-start instructions. Always read this first.',
  'contributing.md': 'Project-specific contributor rules: how to set up locally, code formatting rules, testing expectations, and PR guidelines.',
  'code_of_conduct.md': 'Community behavior standards expected from all contributors and maintainers.',
  'license': 'Legal terms explaining how you are allowed to use, modify, and contribute to the repository.',
  'license.md': 'Legal terms explaining how you are allowed to use, modify, and contribute to the repository.',
  'changelog.md': 'Chronological history of releases, bug fixes, and new features.',
  'security.md': 'Instructions for responsibly reporting security vulnerabilities.',
  'package.json': 'Node.js/JavaScript project manifest listing dependencies, versions, and scripts (dev, build, test, lint).',
  'package-lock.json': 'Locked Node.js dependency tree ensuring everyone installs identical package versions.',
  'yarn.lock': 'Locked Yarn dependency tree for reproducible installs.',
  'pnpm-lock.yaml': 'Locked pnpm dependency tree for reproducible installs.',
  'tsconfig.json': 'TypeScript compiler configuration defining type-checking strictness and path aliases.',
  'vite.config.js': 'Vite build tool & dev server configuration (plugins, aliases, API proxy).',
  'vite.config.ts': 'Vite build tool & dev server configuration (plugins, aliases, API proxy).',
  'next.config.js': 'Next.js framework configuration (routing, images, environment options).',
  'next.config.mjs': 'Next.js framework configuration (routing, images, environment options).',
  'tailwind.config.js': 'Tailwind CSS theme customization (colors, fonts, responsive breakpoints).',
  'postcss.config.js': 'CSS post-processing pipeline configuration (often Tailwind + Autoprefixer).',
  '.eslintrc.json': 'ESLint rules defining JavaScript/TypeScript code quality and formatting standards.',
  '.eslintrc.js': 'ESLint rules defining JavaScript/TypeScript code quality and formatting standards.',
  'eslint.config.js': 'Modern ESLint flat configuration controlling linting rules across the project.',
  '.prettierrc': 'Prettier automatic code formatter settings (quotes, indentation, semicolons).',
  '.gitignore': 'Lists files and folders Git must ignore (secrets, node_modules, build artifacts).',
  '.env.example': 'Template showing required environment variables without committing real secret keys.',
  'dockerfile': 'Blueprint for building a reproducible Docker container image of the application.',
  'docker-compose.yml': 'Multi-container setup (app, database, cache) for running the full stack locally.',
  'requirements.txt': 'Python dependency list installed via `pip install -r requirements.txt`.',
  'pyproject.toml': 'Modern Python project configuration (dependencies, pytest, linter, build settings).',
  'setup.py': 'Legacy Python package installation script.',
  'pipfile': 'Pipenv dependency manifest for Python projects.',
  'cargo.toml': 'Rust package manifest containing crate metadata, dependencies, and build options.',
  'go.mod': 'Go module manifest declaring module path and dependency versions.',
  'pom.xml': 'Apache Maven configuration for Java builds, plugins, and dependencies.',
  'build.gradle': 'Gradle build configuration for Java/Kotlin/Android projects.',
  'pubspec.yaml': 'Dart/Flutter package manifest listing dependencies, assets, and SDK versions.',
  'makefile': 'Shortcut task runner defining common build, lint, and test commands.',
  'index.html': 'HTML entry document that loads scripts, stylesheets, and mounts the frontend app.',
  'jest.config.js': 'Jest test runner configuration for JavaScript/TypeScript unit tests.',
  'vitest.config.js': 'Vitest test runner configuration for Vite-based projects.',
  'pytest.ini': 'Pytest test discovery and plugin configuration for Python projects.',
};

const FOLDER_EXPLANATIONS = {
  src: 'Main application source code where most features, logic, and bug fixes live.',
  lib: 'Shared library code, reusable helpers, or core package modules.',
  app: 'Core application entry folder (commonly used for Next.js App Router, Flutter, or Rails apps).',
  client: 'Frontend user interface application (e.g., React, Vue, or web client).',
  server: 'Backend API server handling routes, authentication, and external integrations.',
  backend: 'Server-side API, business logic, and database code.',
  frontend: 'Client-side UI code running in the browser.',
  api: 'HTTP/REST/GraphQL endpoint definitions and request handlers.',
  routes: 'URL route mappings connecting endpoints or pages to handler logic.',
  controllers: 'Request handlers coordinating input validation, services, and HTTP responses.',
  services: 'Core business logic and external API integration modules.',
  models: 'Data schemas, database entities, or domain models.',
  components: 'Reusable UI building blocks (buttons, modals, cards, navigation).',
  pages: 'Top-level screen/page components corresponding to app views or routes.',
  views: 'Screen templates or UI view components.',
  hooks: 'Custom reusable React hooks encapsulating state or side-effect logic.',
  utils: 'Small, pure helper/utility functions (formatting, parsing, validation).',
  helpers: 'Support functions reused across multiple modules.',
  styles: 'Global CSS, theme files, and styling utilities.',
  public: 'Static assets served directly (favicons, images, fonts, robots.txt).',
  assets: 'Images, icons, screenshots, and media files used by the app or docs.',
  tests: 'Automated unit and integration tests — run and update these when fixing bugs.',
  test: 'Automated unit and integration tests validating application behavior.',
  __tests__: 'Colocated automated test suites (common Jest/Vitest convention).',
  spec: 'Behavior/unit specification tests (common in Ruby/RSpec and JS projects).',
  e2e: 'End-to-end automated browser tests verifying full user flows.',
  docs: 'Extended documentation, guides, architecture notes, and tutorials.',
  scripts: 'Automation helper scripts for building, releasing, migrating, or checking code.',
  config: 'Application configuration files and environment defaults.',
  types: 'TypeScript type declarations and shared interfaces.',
  '.github': 'GitHub-specific metadata: issue templates, PR templates, and CI workflows.',
  workflows: 'GitHub Actions CI/CD pipelines that automatically lint, test, and build PRs.',
  issue_template: 'Structured templates contributors see when opening new GitHub issues.',
  examples: 'Runnable sample projects demonstrating how to use the library or API.',
  packages: 'Individual sub-packages inside a monorepo workspace.',
  apps: 'Standalone applications inside a monorepo workspace.',
  migrations: 'Database schema migration scripts tracking table changes over time.',
  middlewares: 'Express/server middleware functions (auth, logging, validation, errors).',
};

const EXTENSION_EXPLANATIONS = {
  js: 'JavaScript source file.',
  jsx: 'React JSX component source file.',
  ts: 'TypeScript source file with static type checking.',
  tsx: 'React TypeScript component source file.',
  py: 'Python source file.',
  java: 'Java source file.',
  go: 'Go source file.',
  rs: 'Rust source file.',
  cpp: 'C++ source file.',
  c: 'C source file.',
  cs: 'C# source file.',
  rb: 'Ruby source file.',
  php: 'PHP source file.',
  dart: 'Dart/Flutter source file.',
  kt: 'Kotlin source file.',
  swift: 'Swift source file.',
  md: 'Markdown documentation file.',
  json: 'Structured JSON configuration or data file.',
  yml: 'YAML configuration file (often CI workflows or Docker).',
  yaml: 'YAML configuration file (often CI workflows or Docker).',
  css: 'Stylesheet defining visual layout and appearance.',
  scss: 'Sass/SCSS enhanced stylesheet.',
  html: 'HTML markup document.',
  sh: 'Shell automation script.',
  ps1: 'PowerShell script for Windows automation.',
  sql: 'SQL database schema or query file.',
  svg: 'Scalable vector graphic icon or illustration.',
  png: 'Image asset.',
  jpg: 'Image asset.',
};

export function getEntryExplanation(entryPath = '', type = 'file') {
  const parts = entryPath.split('/').filter(Boolean);
  const name = (parts[parts.length - 1] || '').toLowerCase();

  if (type === 'dir') {
    if (FOLDER_EXPLANATIONS[name]) {
      return {
        category: 'Important Folder',
        description: FOLDER_EXPLANATIONS[name],
        important: true,
      };
    }
    return {
      category: 'Folder',
      description: `Contains related project files under ${entryPath}/. Explore inside to see its modules.`,
      important: false,
    };
  }

  if (EXACT_FILE_EXPLANATIONS[name]) {
    return {
      category: 'Key File',
      description: EXACT_FILE_EXPLANATIONS[name],
      important: true,
    };
  }

  if (name.includes('.test.') || name.includes('.spec.') || name.startsWith('test_')) {
    return {
      category: 'Test File',
      description: 'Automated test file checking that project behavior works as expected. Great place to verify your changes.',
      important: true,
    };
  }

  if (entryPath.toLowerCase().includes('.github/workflows/')) {
    return {
      category: 'CI Workflow',
      description: 'GitHub Actions workflow that automatically runs tests, linting, or builds on every pull request.',
      important: true,
    };
  }

  const extMatch = name.match(/\.([a-z0-9]+)$/i);
  if (extMatch && EXTENSION_EXPLANATIONS[extMatch[1]]) {
    return {
      category: 'Source File',
      description: EXTENSION_EXPLANATIONS[extMatch[1]],
      important: false,
    };
  }

  return {
    category: 'File',
    description: 'Project file. Open it on GitHub or preview it here to inspect its role.',
    important: false,
  };
}

export function buildDirectoryTree(flatEntries = []) {
  const root = [];
  const nodeMap = new Map();

  for (const item of flatEntries) {
    if (!item?.path) continue;
    const segments = item.path.split('/').filter(Boolean);
    let currentChildren = root;
    let currentPath = '';

    for (let i = 0; i < segments.length; i += 1) {
      const seg = segments[i];
      currentPath = currentPath ? `${currentPath}/${seg}` : seg;
      const isLast = i === segments.length - 1;
      const nodeType = isLast ? item.type : 'dir';

      let existing = nodeMap.get(currentPath);
      if (!existing) {
        existing = {
          name: seg,
          path: currentPath,
          type: nodeType,
          size: isLast ? item.size : null,
          children: nodeType === 'dir' ? [] : undefined,
        };
        nodeMap.set(currentPath, existing);
        currentChildren.push(existing);
      }

      if (existing.type === 'dir') {
        currentChildren = existing.children;
      }
    }
  }

  const sortRecursive = (nodes) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const node of nodes) {
      if (node.children) sortRecursive(node.children);
    }
    return nodes;
  };

  return sortRecursive(root);
}

export function slugifyBranchSuffix(text = '', maxLen = 36) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen) || 'update';
}

export function buildDynamicGitCommands({
  owner = '<owner>',
  repo = '<repo>',
  defaultBranch = 'main',
  issueNumber = null,
  issueTitle = '',
  username = '',
} = {}) {
  const safeOwner = owner || '<owner>';
  const safeRepo = repo || '<repo>';
  const safeUser = (username || '').trim().replace(/^@/, '') || '<your-github-username>';
  const safeBranch = defaultBranch || 'main';
  const branchSlug = issueNumber
    ? `fix/issue-${issueNumber}-${slugifyBranchSuffix(issueTitle, 28)}`
    : `feat/${slugifyBranchSuffix(issueTitle || 'my-contribution', 28)}`;
  const commitMsg = issueNumber
    ? `fix: resolve #${issueNumber} (${slugifyBranchSuffix(issueTitle, 32).replace(/-/g, ' ')})`
    : 'feat: describe your change concisely';

  return {
    safeUser,
    branchName: branchSlug,
    forkUrl: `https://github.com/${safeOwner}/${safeRepo}/fork`,
    clone: `git clone https://github.com/${safeUser}/${safeRepo}.git\ncd ${safeRepo}\ngit remote add upstream https://github.com/${safeOwner}/${safeRepo}.git\ngit remote -v`,
    branch: `git checkout ${safeBranch}\ngit pull upstream ${safeBranch}\ngit checkout -b ${branchSlug}`,
    changes: `git status\ngit diff`,
    commit: `git add .\ngit commit -m "${commitMsg}"`,
    push: `git push -u origin ${branchSlug}`,
    prDescription: issueNumber
      ? `Closes #${issueNumber}\n\n## Summary\n- Explain what changed and why\n\n## Testing\n- Describe tests or checks executed`
      : `## Summary\n- Explain what changed and why\n\n## Testing\n- Describe tests or checks executed`,
  };
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || Number.isNaN(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
