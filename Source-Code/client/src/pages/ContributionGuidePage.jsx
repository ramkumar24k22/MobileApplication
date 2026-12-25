import React, { useState, useMemo, useEffect } from 'react';
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  RotateCcw,
  Terminal,
  Lightbulb,
  GitBranch,
  User,
} from 'lucide-react';
import { CONTRIBUTION_STEPS, PR_CHECKLIST } from '../data/guides.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { parseRepoSlug } from '../utils/format.js';
import { buildDynamicGitCommands } from '../utils/repoExplanations.js';

export default function ContributionGuidePage({
  githubUsername = '',
  savedIssues = [],
  onUpdateUsername,
}) {
  const [completedSteps, setCompletedSteps] = useLocalStorage(
    'oss_starter_guide_steps',
    []
  );
  const [prChecks, setPrChecks] = useLocalStorage('oss_starter_pr_checks', []);
  const [repoInput, setRepoInput] = useLocalStorage('oss_starter_guide_repo', '');
  const [issueNumberInput, setIssueNumberInput] = useState('');
  const [usernameInput, setUsernameInput] = useState(githubUsername || '');
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    setUsernameInput(githubUsername || '');
  }, [githubUsername]);

  const parsedRepo = parseRepoSlug(repoInput || '');
  const parsedIssueNumber = Number.parseInt(issueNumberInput, 10);

  const dynamicCommands = useMemo(
    () =>
      buildDynamicGitCommands({
        owner: parsedRepo?.owner || '<owner>',
        repo: parsedRepo?.repo || '<repo-name>',
        defaultBranch: 'main',
        issueNumber: Number.isInteger(parsedIssueNumber) && parsedIssueNumber > 0 ? parsedIssueNumber : null,
        issueTitle: '',
        username: usernameInput,
      }),
    [parsedRepo?.owner, parsedRepo?.repo, parsedIssueNumber, usernameInput]
  );

  const stepCommandMap = {
    'fork-clone': dynamicCommands.clone,
    'create-branch': dynamicCommands.branch,
    'implement-test': dynamicCommands.changes,
    'commit-push': `${dynamicCommands.commit}\n${dynamicCommands.push}`,
  };

  const toggleStep = (id) => {
    setCompletedSteps((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const togglePrCheck = (idx) => {
    setPrChecks((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const copyCommand = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API blocked
    }
  };

  const progressPct = Math.round(
    (completedSteps.length / CONTRIBUTION_STEPS.length) * 100
  );

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header Progress Card */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#e6edf3]">
              Open-Source Contribution Guide
            </h2>
            <p className="mt-1 text-sm text-[#8b949e]">
              Enter a target repository and your GitHub username to generate dynamic, copy-ready Git commands. Progress is saved in your browser.
            </p>
          </div>
          {(completedSteps.length > 0 || prChecks.length > 0) && (
            <button
              type="button"
              onClick={() => {
                setCompletedSteps([]);
                setPrChecks([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-2.5 py-1.5 text-xs text-[#8b949e] hover:text-[#e6edf3]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset progress
            </button>
          )}
        </div>

        {/* Dynamic Command Personalizer */}
        <div className="grid gap-3 sm:grid-cols-3 rounded-md border border-[#21262d] bg-[#0d1117] p-3.5">
          <label className="space-y-1 text-xs">
            <span className="inline-flex items-center gap-1 text-[#8b949e]">
              <GitBranch className="h-3.5 w-3.5" />
              Target Repo (owner/repo)
            </span>
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="e.g. facebook/react"
              className="w-full rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
            />
          </label>

          <label className="space-y-1 text-xs">
            <span className="inline-flex items-center gap-1 text-[#8b949e]">
              <User className="h-3.5 w-3.5" />
              Your GitHub Username
            </span>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="your-username"
                className="flex-1 min-w-0 rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
              />
              {onUpdateUsername && (
                <button
                  type="button"
                  onClick={() => onUpdateUsername(usernameInput.trim().replace(/^@/, ''))}
                  className="rounded-md border border-[#30363d] bg-[#21262d] px-2 py-1 text-[11px] text-[#e6edf3] hover:bg-[#30363d]"
                >
                  Save
                </button>
              )}
            </div>
          </label>

          <label className="space-y-1 text-xs">
            <span className="text-[#8b949e] block">Issue Number (optional)</span>
            <input
              type="number"
              min="1"
              value={issueNumberInput}
              onChange={(e) => setIssueNumberInput(e.target.value)}
              placeholder="e.g. 142"
              className="w-full rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 font-mono text-xs text-[#e6edf3] placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
            />
          </label>
        </div>

        {savedIssues.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#8b949e]">Quick fill from saved issues:</span>
            {savedIssues.slice(0, 4).map((issue) => (
              <button
                key={issue.id}
                type="button"
                onClick={() => {
                  setRepoInput(issue.repository?.fullName || '');
                  setIssueNumberInput(String(issue.number || ''));
                }}
                className="rounded-full border border-[#30363d] bg-[#0d1117] px-2.5 py-0.5 font-mono text-[11px] text-[#58a6ff] hover:border-[#58a6ff]"
              >
                {issue.repository?.fullName}#{issue.number}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8b949e]">Workflow Progress</span>
            <span className="font-mono font-semibold text-[#3fb950]">
              {completedSteps.length}/{CONTRIBUTION_STEPS.length} steps ({progressPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#21262d] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#238636] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Step Cards */}
      <section className="space-y-3">
        {CONTRIBUTION_STEPS.map((step, index) => {
          const done = completedSteps.includes(step.id);
          const dynamicCmd = stepCommandMap[step.id] || step.command;
          return (
            <article
              key={step.id}
              className={`rounded-lg border p-5 transition-colors ${
                done
                  ? 'border-[#2ea043]/40 bg-[#238636]/5'
                  : 'border-[#30363d] bg-[#161b22]'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => toggleStep(step.id)}
                  aria-label={done ? `Mark step ${index + 1} incomplete` : `Mark step ${index + 1} complete`}
                  className="mt-0.5 shrink-0 focus:outline-none"
                >
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 text-[#3fb950]" />
                  ) : (
                    <Circle className="h-5 w-5 text-[#6e7681] hover:text-[#e6edf3]" />
                  )}
                </button>

                <div className="flex-1 min-w-0 space-y-2.5">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#8b949e]">
                      Step {index + 1}
                    </div>
                    <h3
                      className={`text-base font-semibold ${
                        done ? 'text-[#3fb950]' : 'text-[#e6edf3]'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>

                  <p className="text-sm leading-relaxed text-[#c9d1d9]">
                    {step.description}
                  </p>

                  {dynamicCmd && (
                    <div className="rounded-md border border-[#30363d] bg-[#010409] overflow-hidden">
                      <div className="flex items-center justify-between border-b border-[#21262d] px-3 py-1.5 text-[11px] text-[#8b949e]">
                        <span className="inline-flex items-center gap-1.5">
                          <Terminal className="h-3.5 w-3.5" />
                          {parsedRepo ? `Terminal (${parsedRepo.owner}/${parsedRepo.repo})` : 'Terminal'}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCommand(step.id, dynamicCmd)}
                          className="inline-flex items-center gap-1 text-[#58a6ff] hover:underline"
                        >
                          {copiedId === step.id ? (
                            <>
                              <Check className="h-3 w-3 text-[#3fb950]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="p-3 text-xs font-mono text-[#e6edf3] overflow-x-auto leading-relaxed">
                        {dynamicCmd}
                      </pre>
                    </div>
                  )}

                  {step.tip && (
                    <div className="flex items-start gap-2 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-xs text-[#8b949e]">
                      <Lightbulb className="h-3.5 w-3.5 text-[#d29922] shrink-0 mt-0.5" />
                      <span>{step.tip}</span>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {/* Pre-PR Quality Checklist */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <h3 className="text-base font-semibold text-[#e6edf3]">
          Before You Click &ldquo;Create Pull Request&rdquo;
        </h3>
        <div className="space-y-2">
          {PR_CHECKLIST.map((label, idx) => {
            const checked = prChecks.includes(idx);
            return (
              <label
                key={label}
                className="flex items-center gap-3 rounded-md border border-[#21262d] bg-[#0d1117] px-3.5 py-2.5 text-sm cursor-pointer hover:border-[#30363d]"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => togglePrCheck(idx)}
                  className="h-4 w-4 rounded border-[#30363d] bg-[#161b22] accent-[#238636]"
                />
                <span className={checked ? 'text-[#8b949e] line-through' : 'text-[#e6edf3]'}>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
