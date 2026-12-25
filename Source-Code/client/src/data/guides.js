// Static curriculum & visual reference metadata only.
// All issues, repository data, counts, and user contributions are fetched live from the GitHub REST API.

export const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  'Jupyter Notebook': '#DA5B0B',
};

export const AVAILABLE_LANGUAGES = Object.keys(LANGUAGE_COLORS);

export const AVAILABLE_LABELS = [
  {
    id: 'good first issue',
    label: 'good first issue',
    description: 'Ideal for students and first-time contributors with clear scope.',
    color: '#7057ff',
  },
  {
    id: 'help wanted',
    label: 'help wanted',
    description: 'Active tasks where maintainers welcome community pull requests.',
    color: '#008672',
  },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest created' },
  { value: 'recently_updated', label: 'Recently updated' },
  { value: 'most_commented', label: 'Most commented' },
  { value: 'least_commented', label: 'Least commented' },
  { value: 'most_reactions', label: 'Most reactions' },
  { value: 'oldest', label: 'Oldest created' },
];

export const CONTRIBUTION_STEPS = [
  {
    id: 'read-docs',
    title: 'Read README.md and CONTRIBUTING.md',
    description:
      'Understand the project goals, coding standards, test requirements, and branch naming conventions before writing any code.',
    command: null,
    tip: 'Use the Project Guide tab to inspect any repository’s live README and CONTRIBUTING guide.',
  },
  {
    id: 'claim-issue',
    title: 'Comment on the issue to express interest',
    description:
      'Politely ask maintainers if the issue is still available and briefly share your planned approach to avoid duplicate work.',
    command: null,
    tip: 'Look for unassigned issues without an open linked pull request.',
  },
  {
    id: 'fork-clone',
    title: 'Fork and clone the repository',
    description:
      'Click Fork on GitHub, then clone your fork locally and add the original repository as the upstream remote.',
    command:
      'git clone https://github.com/<your-username>/<repo-name>.git\ncd <repo-name>\ngit remote add upstream https://github.com/<owner>/<repo-name>.git',
    tip: 'Verify both remotes with `git remote -v`.',
  },
  {
    id: 'create-branch',
    title: 'Sync main and create a feature branch',
    description:
      'Never commit directly to main. Create a focused branch named after the issue you are solving.',
    command:
      'git checkout main\ngit pull upstream main\ngit checkout -b fix/issue-number-short-description',
    tip: 'Keep each pull request focused on a single issue.',
  },
  {
    id: 'implement-test',
    title: 'Implement your change and run checks',
    description:
      'Make minimal, readable edits that match the repository style. Run existing linters and unit tests locally.',
    command: 'git status\ngit diff',
    tip: 'Add tests when fixing bugs or introducing new logic.',
  },
  {
    id: 'commit-push',
    title: 'Commit with a clear message and push',
    description:
      'Use descriptive conventional commit messages (e.g., fix:, feat:, docs:) and push your branch to your fork.',
    command:
      'git add <changed-files>\ngit commit -m "fix: brief explanation (#issue-number)"\ngit push -u origin fix/issue-number-short-description',
    tip: 'Avoid committing .env files, build outputs, or unrelated formatting changes.',
  },
  {
    id: 'open-pr',
    title: 'Open a Pull Request and link the issue',
    description:
      'Open a PR against the upstream base branch. Summarize what changed, how you tested it, and include `Closes #issue-number`.',
    command: null,
    tip: 'Respond warmly to maintainer review comments and push follow-up commits to the same branch.',
  },
];

export const PR_CHECKLIST = [
  'Changes solve only the requested issue (no unrelated edits)',
  'Project builds and existing tests pass locally',
  'Documentation or comments updated if behavior changed',
  'No API keys, tokens, or personal credentials committed',
  'PR description explains the fix and references the issue number',
];

export const PROJECT_GUIDE_CHECKLIST = [
  {
    id: 'license',
    label: 'Open-source license',
    description: 'Confirms how you can legally study, modify, and contribute code.',
  },
  {
    id: 'contributing',
    label: 'CONTRIBUTING.md',
    description: 'Explains local setup, commit format, and PR review workflow.',
  },
  {
    id: 'activity',
    label: 'Recent repository activity',
    description: 'Shows maintainers are actively reviewing issues and pull requests.',
  },
  {
    id: 'gfi',
    label: 'Beginner-friendly issues',
    description: 'Active "good first issue" tickets help newcomers onboard smoothly.',
  },
];

export const DEFAULT_PREFERENCES = {
  preferredLanguages: ['JavaScript', 'Python'],
  githubUsername: '',
  defaultLabels: ['good first issue', 'help wanted'],
  defaultSort: 'newest',
  unassignedOnly: false,
  perPage: 12,
};

export const SAVED_STATUS_OPTIONS = [
  { value: 'bookmarked', label: 'Bookmarked', color: 'text-[#58a6ff] bg-[#1f6feb]/15 border-[#388bfd]/30' },
  { value: 'reading', label: 'Investigating', color: 'text-[#d29922] bg-[#d29922]/15 border-[#d29922]/30' },
  { value: 'in_progress', label: 'In Progress', color: 'text-[#a371f7] bg-[#a371f7]/15 border-[#a371f7]/30' },
  { value: 'pr_opened', label: 'PR Opened', color: 'text-[#3fb950] bg-[#238636]/20 border-[#2ea043]/40' },
];
