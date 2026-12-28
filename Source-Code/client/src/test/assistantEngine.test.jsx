import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import {
  createWelcomeMessage,
  generateAssistantReply,
  STARTER_PROMPTS,
} from '../utils/assistantEngine.js';
import AIHelpAssistant from '../components/AIHelpAssistant.jsx';

describe('AI Help Assistant engine', () => {
  it('personalizes fork git commands with the student GitHub username', () => {
    const reply = generateAssistantReply('How do I fork a repo?', {
      githubUsername: 'ramkumar24k22',
    });
    expect(reply.title).toMatch(/fork/i);
    expect(reply.steps.length).toBeGreaterThan(2);
    expect(reply.codeExample).toContain('https://github.com/ramkumar24k22/');
  });

  it('explains pull requests, commits, issues, and coding topics step by step', () => {
    expect(generateAssistantReply('Explain pull requests').title).toMatch(/pull request/i);
    expect(generateAssistantReply('How to write a good commit?').title).toMatch(/commit/i);
    expect(generateAssistantReply('How to claim an issue?').title).toMatch(/issue/i);
    expect(generateAssistantReply('Explain async/await in JS').title).toMatch(/async/i);
    expect(generateAssistantReply('Fix a merge conflict').title).toMatch(/conflict/i);
  });

  it('returns welcome message with starter prompts', () => {
    const welcome = createWelcomeMessage('octocat');
    expect(welcome.title).toContain('@octocat');
    expect(welcome.suggestions).toEqual(STARTER_PROMPTS);
  });
});

describe('AIHelpAssistant component', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = () => {};
  });

  it('opens chat, sends a message, saves history, and clears chat', async () => {
    render(<AIHelpAssistant githubUsername="studentdev" />);

    fireEvent.click(screen.getByRole('button', { name: /open ai help assistant/i }));
    expect(screen.getByRole('dialog', { name: /ai help assistant/i })).toBeInTheDocument();

    const input = screen.getByRole('textbox', { name: /ask ai help assistant/i });
    fireEvent.change(input, { target: { value: 'How do I fork a repo?' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/How to Fork a Repository/i)).toBeInTheDocument();
    const stored = JSON.parse(window.localStorage.getItem('oss_starter_ai_chat_v1'));
    expect(stored.length).toBeGreaterThanOrEqual(3);

    fireEvent.click(screen.getByRole('button', { name: /clear chat/i }));
    const cleared = JSON.parse(window.localStorage.getItem('oss_starter_ai_chat_v1'));
    expect(cleared).toHaveLength(1);
    expect(cleared[0].id).toBe('welcome');
  });
});
