import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import React from 'react';
import App from '../App.jsx';

const mockIssue = {
  id: 9001,
  number: 42,
  title: 'Improve dark mode contrast on navbar links',
  body: 'Steps to reproduce and expected contrast ratio details.',
  state: 'open',
  htmlUrl: 'https://github.com/example/open-repo/issues/42',
  createdAt: '2026-12-20T10:00:00Z',
  updatedAt: '2026-12-24T10:00:00Z',
  comments: 2,
  reactions: 4,
  author: {
    login: 'maintainer',
    avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
    htmlUrl: 'https://github.com/maintainer',
  },
  repository: {
    fullName: 'example/open-repo',
    owner: 'example',
    name: 'open-repo',
    htmlUrl: 'https://github.com/example/open-repo',
  },
  language: 'JavaScript',
  labels: [
    { id: 1, name: 'good first issue', color: '7057ff', description: 'Good for newcomers' },
  ],
  assigneeCount: 0,
  isPullRequest: false,
};

describe('FirstPR App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    global.fetch = vi.fn().mockImplementation((url) => {
      const s = String(url);
      if (s.includes('/api/health')) {
        if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'ok', authenticated: false, rateLimit: {} }),
        });
      }
      if (s.includes('/api/issues/stats')) {
        if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              goodFirstIssueCount: 1200,
              helpWantedCount: 3400,
              languageFilter: null,
              rateLimit: { limit: 10, remaining: 9, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/issues/example/open-repo/42')) {
        if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              issue: {
                ...mockIssue,
                milestone: { title: 'v1.0', htmlUrl: 'https://github.com/example/open-repo/milestone/1' },
                assignees: [],
              },
              comments: [
                {
                  id: 501,
                  body: 'Feel free to pick this up!',
                  createdAt: '2026-12-23T12:00:00Z',
                  htmlUrl: 'https://github.com/example/open-repo/issues/42#issuecomment-501',
                  authorAssociation: 'MAINTAINER',
                  user: {
                    login: 'maintainer',
                    avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
                    htmlUrl: 'https://github.com/maintainer',
                  },
                },
              ],
              rateLimit: { limit: 60, remaining: 58, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/repos/example/open-repo/tree')) {
        if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              fullName: 'example/open-repo',
              owner: 'example',
              repo: 'open-repo',
              branch: 'main',
              truncated: false,
              totalEntries: 3,
              shownEntries: 3,
              tree: [
                { path: 'src', type: 'dir', size: null },
                { path: 'package.json', type: 'file', size: 650 },
                { path: 'README.md', type: 'file', size: 1024 },
              ],
              rateLimit: { limit: 60, remaining: 57, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/repos/example/open-repo')) {
        if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              fullName: 'example/open-repo',
              owner: 'example',
              name: 'open-repo',
              description: 'An open-source sample repository.',
              htmlUrl: 'https://github.com/example/open-repo',
              stars: 120,
              forks: 30,
              openIssues: 5,
              defaultBranch: 'main',
              license: 'MIT',
              primaryLanguage: 'JavaScript',
              topics: ['react', 'open-source'],
              updatedAt: '2026-12-24T10:00:00Z',
              languages: { JavaScript: 5000 },
              hasContributingGuide: true,
              contributingPath: 'CONTRIBUTING.md',
              contributingUrl: 'https://github.com/example/open-repo/blob/main/CONTRIBUTING.md',
              contributingSnippet: '## Code Style\nFollow ESLint rules.',
              readmeUrl: 'https://github.com/example/open-repo/blob/main/README.md',
              readmeSnippet: '## Installation\nRun npm install.',
              contributionHighlights: {
                setup: {
                  label: 'Setup & Installation',
                  sections: [{ heading: 'Installation', source: 'README.md', excerpt: 'Run npm install.' }],
                },
                standards: {
                  label: 'Coding Standards & Style',
                  sections: [{ heading: 'Code Style', source: 'CONTRIBUTING.md', excerpt: 'Follow ESLint rules.' }],
                },
                testing: { label: 'Testing Requirements', sections: [] },
                pr: { label: 'Pull Request Workflow', sections: [] },
              },
              goodFirstIssues: [],
              rateLimit: { limit: 60, remaining: 56, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/') && s.includes('/contributions')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              username: 'ramkumar24k22',
              totalPullRequests: 3,
              totalIssuesOpened: 2,
              pullRequests: [
                {
                  id: 700,
                  number: 12,
                  title: 'Fix button focus ring',
                  merged: true,
                  repository: { fullName: 'org/sample-repo' },
                },
              ],
              issues: [],
              rateLimit: { limit: 60, remaining: 55, resetAt: null, authenticated: false },
            }),
        });
      }
      if (s.includes('/api/users/')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({
              login: 'ramkumar24k22',
              name: 'Ramkumar',
              avatarUrl: 'https://avatars.githubusercontent.com/u/1?v=4',
              htmlUrl: 'https://github.com/ramkumar24k22',
              bio: 'CS Student',
              publicRepos: 9,
              followers: 15,
              following: 8,
            }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            items: [mockIssue],
            totalCount: 1,
            accessibleTotal: 1,
            page: 1,
            perPage: 12,
            totalPages: 1,
            rateLimit: { limit: 10, remaining: 8, resetAt: null, authenticated: false },
          }),
      });
    });
  });

  it('renders the landing page and enters dashboard with all 6 sidebar items', async () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { name: /start your open-source journey/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /open dashboard/i }));

    const sidebar = screen.getByRole('navigation', { name: /sidebar navigation/i });
    expect(within(sidebar).getByRole('button', { name: /^dashboard$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^explore issues$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^project guide$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^contribution guide$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /my contributions/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^profile$/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Improve dark mode contrast on navbar links/i)).toBeInTheDocument();
    });
  });

  it('bookmarks an issue and persists it in localStorage under My Contributions', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open dashboard/i }));

    const saveBtn = await screen.findByRole('button', { name: /save issue/i });
    fireEvent.click(saveBtn);

    const savedRaw = window.localStorage.getItem('oss_starter_saved_issues');
    expect(savedRaw).toBeTruthy();
    expect(JSON.parse(savedRaw)).toHaveLength(1);
    expect(JSON.parse(savedRaw)[0].id).toBe(9001);

    fireEvent.click(screen.getByRole('button', { name: /my contributions/i }));
    expect(screen.getByText(/Improve dark mode contrast on navbar links/i)).toBeInTheDocument();
  });

  it('navigates to Contribution Guide and Profile preferences', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open dashboard/i }));

    fireEvent.click(screen.getByRole('button', { name: /^contribution guide$/i }));
    expect(
      screen.getByRole('heading', { name: /open-source contribution guide/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^profile$/i }));
    expect(screen.getByRole('heading', { name: /student profile/i })).toBeInTheDocument();
    expect(screen.getByText(/total contributions/i)).toBeInTheDocument();
    expect(screen.getByText(/completed projects/i)).toBeInTheDocument();

    // Edit Profile, update details, add skill, and Save to localStorage
    fireEvent.click(screen.getByRole('button', { name: /edit profile/i }));
    fireEvent.change(screen.getByPlaceholderText(/ramkumar s/i), {
      target: { value: 'Ramkumar S' },
    });
    fireEvent.change(screen.getByPlaceholderText(/ramkumar24k22/i), {
      target: { value: 'ramkumar24k22' },
    });
    fireEvent.change(screen.getByPlaceholderText(/student@college\.edu/i), {
      target: { value: 'ram@college.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText(/anna university/i), {
      target: { value: 'Anna University' },
    });
    fireEvent.change(screen.getByPlaceholderText(/type a skill/i), {
      target: { value: 'React' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^add$/i }));
    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    const storedProfile = JSON.parse(
      window.localStorage.getItem('oss_starter_student_profile')
    );
    expect(storedProfile.name).toBe('Ramkumar S');
    expect(storedProfile.githubUsername).toBe('ramkumar24k22');
    expect(storedProfile.email).toBe('ram@college.edu');
    expect(storedProfile.college).toBe('Anna University');
    expect(storedProfile.skills).toContain('React');

    expect(await screen.findByText('Anna University')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /github\.com\/ramkumar24k22/i })).toBeInTheDocument();
  });

  it('opens Issue Details page with directory tree, docs, dynamic Git commands, and persisted progress', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /open dashboard/i }));

    const detailsBtn = await screen.findByRole('button', { name: /^details$/i });
    fireEvent.click(detailsBtn);

    // Overview tab shows actual issue description & comments
    expect(await screen.findByText(/Feel free to pick this up!/i)).toBeInTheDocument();

    // Directory Tree tab shows live tree + beginner explanation
    fireEvent.click(screen.getByRole('button', { name: /directory tree/i }));
    const pkgButtons = await screen.findAllByRole('button', { name: /package\.json/i });
    fireEvent.click(pkgButtons[0]);
    expect(screen.getByText(/Node\.js\/JavaScript project manifest/i)).toBeInTheDocument();

    // README & CONTRIBUTING tab shows extracted project guidelines
    fireEvent.click(screen.getByRole('button', { name: /readme & contributing/i }));
    expect(await screen.findByText(/Follow ESLint rules\./i)).toBeInTheDocument();

    // Checklist & Step Guide tab generates dynamic Git commands & saves progress
    fireEvent.click(screen.getByRole('button', { name: /checklist & step guide/i }));
    const userInput = screen.getByPlaceholderText(/your-github-username/i);
    fireEvent.change(userInput, { target: { value: 'alice-student' } });
    expect(screen.getByText(/https:\/\/github\.com\/alice-student\/open-repo\.git/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /mark step 1 complete/i }));
    const savedProgress = JSON.parse(
      window.localStorage.getItem('oss_starter_issue_progress_v1')
    );
    expect(savedProgress['example/open-repo#42'].steps).toContain('fork');
  });
});
