import { describe, it, expect } from 'vitest';
import {
  getEntryExplanation,
  buildDirectoryTree,
  buildDynamicGitCommands,
  formatFileSize,
} from '../utils/repoExplanations.js';

describe('repoExplanations utilities', () => {
  it('returns beginner-friendly explanations for important files and folders', () => {
    const readme = getEntryExplanation('README.md', 'file');
    expect(readme.important).toBe(true);
    expect(readme.category).toBe('Key File');

    const src = getEntryExplanation('src', 'dir');
    expect(src.important).toBe(true);
    expect(src.category).toBe('Important Folder');

    const testFile = getEntryExplanation('src/utils/format.test.js', 'file');
    expect(testFile.important).toBe(true);
    expect(testFile.category).toBe('Test File');
  });

  it('builds a nested folder-first directory tree from flat GitHub entries', () => {
    const tree = buildDirectoryTree([
      { path: 'README.md', type: 'file', size: 1200 },
      { path: 'src', type: 'dir', size: null },
      { path: 'src/index.js', type: 'file', size: 300 },
      { path: 'src/components', type: 'dir', size: null },
      { path: 'src/components/Button.jsx', type: 'file', size: 450 },
    ]);

    expect(tree[0].name).toBe('src');
    expect(tree[0].type).toBe('dir');
    expect(tree[0].children[0].name).toBe('components');
    expect(tree[0].children[1].name).toBe('index.js');
    expect(tree[1].name).toBe('README.md');
  });

  it('generates dynamic Git commands using repo, branch, issue number, and username', () => {
    const cmds = buildDynamicGitCommands({
      owner: 'acme',
      repo: 'starter-app',
      defaultBranch: 'develop',
      issueNumber: 77,
      issueTitle: 'Fix header alignment bug',
      username: '@studentdev',
    });

    expect(cmds.clone).toContain('https://github.com/studentdev/starter-app.git');
    expect(cmds.clone).toContain('https://github.com/acme/starter-app.git');
    expect(cmds.branch).toContain('git checkout develop');
    expect(cmds.branch).toContain('fix/issue-77-');
    expect(cmds.commit).toContain('#77');
    expect(cmds.push).toContain('git push -u origin fix/issue-77-');
  });

  it('formats file sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(1024 * 1024 * 1.5)).toBe('1.5 MB');
    expect(formatFileSize(null)).toBe('');
  });
});
