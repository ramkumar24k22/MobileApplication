import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  User,
  Check,
  Download,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Edit3,
  Save,
  X,
  Mail,
  GraduationCap,
  Github,
  Camera,
  Plus,
  GitPullRequest,
  FolderCheck,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { fetchGitHubUser, fetchUserContributions } from '../api/client.js';
import { AVAILABLE_LABELS, SORT_OPTIONS } from '../data/guides.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import LanguageSelector from '../components/LanguageSelector.jsx';

const DEFAULT_STUDENT_PROFILE = {
  name: '',
  githubUsername: '',
  email: '',
  college: '',
  bio: '',
  skills: [],
  avatarUrl: '',
};

export default function ProfilePage({
  preferences,
  onUpdatePreferences,
  onResetAllData,
  savedIssues,
  apiHealth,
}) {
  const [studentProfile, setStudentProfile] = useLocalStorage(
    'oss_starter_student_profile',
    () => ({
      ...DEFAULT_STUDENT_PROFILE,
      githubUsername: preferences.githubUsername || '',
    })
  );

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(() => ({
    ...DEFAULT_STUDENT_PROFILE,
    ...studentProfile,
    githubUsername: studentProfile.githubUsername || preferences.githubUsername || '',
  }));
  const [skillInput, setSkillInput] = useState('');
  const [photoError, setPhotoError] = useState('');

  const [ghProfile, setGhProfile] = useState(null);
  const [ghContributions, setGhContributions] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [savedToast, setSavedToast] = useState('');
  const fileInputRef = useRef(null);

  const activeUsername = (
    studentProfile.githubUsername ||
    preferences.githubUsername ||
    ''
  ).trim();

  // Keep draft synced when preferences.githubUsername changes externally (e.g. from Contribution Guide)
  useEffect(() => {
    if (!isEditing && preferences.githubUsername && preferences.githubUsername !== studentProfile.githubUsername) {
      setStudentProfile((prev) => ({
        ...prev,
        githubUsername: preferences.githubUsername,
      }));
    }
  }, [preferences.githubUsername]);

  const loadGitHubData = async (username) => {
    const clean = (username || '').trim().replace(/^@/, '');
    if (!clean) {
      setGhProfile(null);
      setGhContributions(null);
      setProfileError(null);
      return;
    }
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const [profileRes, contribRes] = await Promise.allSettled([
        fetchGitHubUser(clean),
        fetchUserContributions(clean),
      ]);
      if (profileRes.status === 'fulfilled') {
        setGhProfile(profileRes.value);
      } else {
        setGhProfile(null);
        setProfileError(profileRes.reason?.message || 'Could not load GitHub profile.');
      }
      if (contribRes.status === 'fulfilled') {
        setGhContributions(contribRes.value);
      } else {
        setGhContributions(null);
      }
    } catch (err) {
      setGhProfile(null);
      setGhContributions(null);
      setProfileError(err.message);
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    loadGitHubData(activeUsername);
  }, [activeUsername]);

  const showSavedFeedback = (label = 'Profile saved') => {
    setSavedToast(label);
    setTimeout(() => setSavedToast(''), 2200);
  };

  // Compute real contribution & completed project metrics from GitHub + localStorage
  const { totalContributions, completedProjects } = useMemo(() => {
    let issueProgressMap = {};
    try {
      issueProgressMap = JSON.parse(
        window.localStorage.getItem('oss_starter_issue_progress_v1') || '{}'
      );
    } catch {
      issueProgressMap = {};
    }

    const completedRepoSlugs = new Set();
    let localPrCount = 0;

    for (const issue of savedIssues || []) {
      if (issue.trackingStatus === 'pr_opened') {
        localPrCount += 1;
        if (issue.repository?.fullName) {
          completedRepoSlugs.add(issue.repository.fullName);
        }
      }
    }

    for (const [key, progress] of Object.entries(issueProgressMap || {})) {
      const stepsCount = Array.isArray(progress?.steps) ? progress.steps.length : 0;
      if (stepsCount >= 6) {
        const repoSlug = key.split('#')[0];
        if (repoSlug) completedRepoSlugs.add(repoSlug);
      }
    }

    const ghTotal = ghContributions
      ? (ghContributions.totalPullRequests || 0) + (ghContributions.totalIssuesOpened || 0)
      : 0;

    const mergedPrRepos = new Set(
      (ghContributions?.pullRequests || [])
        .filter((pr) => pr.merged && pr.repository?.fullName)
        .map((pr) => pr.repository.fullName)
    );

    const allCompletedProjects = new Set([...completedRepoSlugs, ...mergedPrRepos]);

    return {
      totalContributions: ghContributions ? ghTotal : localPrCount,
      completedProjects: allCompletedProjects.size,
    };
  }, [savedIssues, ghContributions]);

  const startEditing = () => {
    setDraft({
      ...DEFAULT_STUDENT_PROFILE,
      ...studentProfile,
      githubUsername: activeUsername,
      skills: Array.isArray(studentProfile.skills) ? [...studentProfile.skills] : [],
    });
    setSkillInput('');
    setPhotoError('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setPhotoError('');
    setSkillInput('');
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    const cleanUsername = draft.githubUsername.trim().replace(/^@/, '');
    const pendingSkill = skillInput.trim();
    const finalSkills = pendingSkill && !draft.skills.includes(pendingSkill)
      ? [...draft.skills, pendingSkill]
      : draft.skills;

    const nextProfile = {
      name: draft.name.trim(),
      githubUsername: cleanUsername,
      email: draft.email.trim(),
      college: draft.college.trim(),
      bio: draft.bio.trim(),
      skills: finalSkills,
      avatarUrl: draft.avatarUrl.trim(),
    };

    setStudentProfile(nextProfile);
    onUpdatePreferences({ githubUsername: cleanUsername });
    setSkillInput('');
    setPhotoError('');
    setIsEditing(false);
    showSavedFeedback('Profile saved');
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setPhotoError('Image must be smaller than 1.5 MB for localStorage.');
      return;
    }
    setPhotoError('');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, avatarUrl: reader.result }));
      }
    };
    reader.readAsDataURL(file);
  };

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!draft.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setDraft((prev) => ({ ...prev, skills: [...prev.skills, clean] }));
    }
    setSkillInput('');
  };

  const removeSkill = (skillToRemove) => {
    setDraft((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  const toggleDefaultLabel = (labelId) => {
    const current = preferences.defaultLabels || [];
    if (current.includes(labelId)) {
      if (current.length === 1) return;
      onUpdatePreferences({ defaultLabels: current.filter((l) => l !== labelId) });
    } else {
      onUpdatePreferences({ defaultLabels: [...current, labelId] });
    }
    showSavedFeedback('Preferences saved');
  };

  const exportLocalData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      studentProfile,
      preferences,
      savedIssues,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'firstpr-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayName =
    studentProfile.name || ghProfile?.name || (activeUsername ? `@${activeUsername}` : 'Student Contributor');
  const displayAvatar =
    (isEditing ? draft.avatarUrl : studentProfile.avatarUrl) || ghProfile?.avatarUrl || '';
  const displayBio =
    studentProfile.bio || ghProfile?.bio || 'Add a short bio about your open-source interests and goals.';
  const githubProfileUrl = activeUsername
    ? `https://github.com/${encodeURIComponent(activeUsername)}`
    : '';
  const initials = (displayName || 'FP')
    .replace(/^@/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Title & Save Feedback */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[#e6edf3]">Student Profile</h2>
          <p className="text-sm text-[#8b949e]">
            Manage your contributor profile, track your milestones, and save preferences locally.
          </p>
        </div>
        {savedToast && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#2ea043]/40 bg-[#238636]/20 px-3 py-1 text-xs font-medium text-[#3fb950]"
          >
            <Check className="h-3.5 w-3.5" />
            {savedToast}
          </span>
        )}
      </div>

      {/* Hero Profile Card */}
      <section className="rounded-xl border border-[#30363d] bg-gradient-to-br from-[#161b22] via-[#161b22] to-[#0d1117] p-5 sm:p-6 shadow-lg">
        {!isEditing ? (
          <div className="space-y-5">
            {/* Top Profile Row */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 min-w-0">
                {/* Profile Photo */}
                <div className="relative shrink-0">
                  {displayAvatar ? (
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="h-20 w-20 rounded-full object-cover border-2 border-[#388bfd]/60 bg-[#0d1117]"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#30363d] bg-[#0d1117] text-xl font-bold text-[#58a6ff]">
                      {initials || <User className="h-8 w-8" />}
                    </div>
                  )}
                </div>

                {/* Identity */}
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-[#e6edf3] truncate">
                      {displayName}
                    </h3>
                    {activeUsername && (
                      <span className="rounded-full border border-[#388bfd]/30 bg-[#1f6feb]/15 px-2.5 py-0.5 font-mono text-xs text-[#58a6ff]">
                        @{activeUsername}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#8b949e] leading-relaxed max-w-xl">
                    {displayBio}
                  </p>

                  {/* Contact & College Meta */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#c9d1d9]">
                    {studentProfile.college && (
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-[#58a6ff]" />
                        {studentProfile.college}
                      </span>
                    )}
                    {studentProfile.email && (
                      <a
                        href={`mailto:${studentProfile.email}`}
                        className="inline-flex items-center gap-1.5 hover:text-[#58a6ff]"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#58a6ff]" />
                        {studentProfile.email}
                      </a>
                    )}
                    {githubProfileUrl ? (
                      <a
                        href={githubProfileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#58a6ff] hover:underline"
                      >
                        <Github className="h-3.5 w-3.5" />
                        github.com/{activeUsername}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#6e7681]">
                        <Github className="h-3.5 w-3.5" />
                        No GitHub username linked
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeUsername && (
                  <button
                    type="button"
                    onClick={() => loadGitHubData(activeUsername)}
                    disabled={loadingProfile}
                    title="Refresh live GitHub stats"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
                    Sync GitHub
                  </button>
                )}
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1f6feb] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#388bfd] transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </button>
              </div>
            </div>

            {/* Skills Row */}
            <div className="pt-3 border-t border-[#21262d]">
              <div className="text-xs font-medium text-[#8b949e] mb-2">Skills</div>
              {studentProfile.skills?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {studentProfile.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center rounded-full border border-[#388bfd]/30 bg-[#1f6feb]/15 px-2.5 py-0.5 text-xs font-medium text-[#58a6ff]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6e7681]">
                  No skills added yet. Click <strong className="text-[#c9d1d9]">Edit Profile</strong> to add your tech stack.
                </p>
              )}
            </div>

            {profileError && (
              <div className="rounded-md border border-[#f85149]/30 bg-[#f85149]/10 px-3 py-2 text-xs text-[#f85149]">
                {profileError}
              </div>
            )}
          </div>
        ) : (
          /* EDIT PROFILE FORM */
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#21262d]">
              <h3 className="text-base font-semibold text-[#e6edf3]">Edit Profile Details</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2ea043]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            </div>

            {/* Photo Picker */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-[#21262d] bg-[#0d1117] p-4">
              {displayAvatar ? (
                <img
                  src={displayAvatar}
                  alt="Profile preview"
                  className="h-16 w-16 rounded-full object-cover border border-[#388bfd]/50 shrink-0"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#30363d] bg-[#161b22] text-base font-bold text-[#58a6ff]">
                  {initials || <User className="h-6 w-6" />}
                </div>
              )}

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#58a6ff]" />
                    Upload Photo
                  </button>
                  {ghProfile?.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: ghProfile.avatarUrl }))}
                      className="rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-1.5 text-xs text-[#c9d1d9] hover:border-[#58a6ff]"
                    >
                      Use GitHub Avatar
                    </button>
                  )}
                  {draft.avatarUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, avatarUrl: '' }))}
                      className="text-xs text-[#f85149] hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={draft.avatarUrl.startsWith('data:') ? '' : draft.avatarUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, avatarUrl: e.target.value }))}
                  placeholder="Or paste an image URL (https://...)"
                  className="w-full rounded-md border border-[#30363d] bg-[#161b22] px-3 py-1.5 text-xs text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
                {photoError && <p className="text-xs text-[#f85149]">{photoError}</p>}
              </div>
            </div>

            {/* Form Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <span className="text-[#c9d1d9] font-medium block">Full Name</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Ramkumar S"
                  className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#c9d1d9] font-medium block">GitHub Username</span>
                <input
                  type="text"
                  value={draft.githubUsername}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, githubUsername: e.target.value }))
                  }
                  placeholder="e.g. ramkumar24k22"
                  className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 font-mono text-sm text-[#e6edf3] placeholder:font-sans placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#c9d1d9] font-medium block">Email</span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft((prev) => ({ ...prev, email: e.target.value }))}
                  placeholder="e.g. student@college.edu"
                  className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#c9d1d9] font-medium block">College / University</span>
                <input
                  type="text"
                  value={draft.college}
                  onChange={(e) => setDraft((prev) => ({ ...prev, college: e.target.value }))}
                  placeholder="e.g. Anna University"
                  className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
              </label>
            </div>

            <label className="space-y-1.5 text-xs block">
              <span className="text-[#c9d1d9] font-medium block">Bio</span>
              <textarea
                rows={3}
                value={draft.bio}
                onChange={(e) => setDraft((prev) => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell maintainers what you're learning and what kind of issues you want to work on..."
                className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none resize-y"
              />
            </label>

            {/* Skills Input */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-[#c9d1d9] block">Skills</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  placeholder="Type a skill (e.g. React, Python, Git) and click Add"
                  className="flex-1 rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3] placeholder-[#6e7681] focus:border-[#58a6ff] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="inline-flex items-center gap-1 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
              {draft.skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {draft.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#388bfd]/30 bg-[#1f6feb]/15 px-2.5 py-0.5 text-xs font-medium text-[#58a6ff]"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(skill)}
                        aria-label={`Remove ${skill}`}
                        className="hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#21262d]">
              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-md border border-[#30363d] bg-[#21262d] px-3.5 py-2 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[#238636] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2ea043]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Profile
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Contribution & Project Stats */}
      <section className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Total Contributions</span>
            <GitPullRequest className="h-4 w-4 text-[#58a6ff]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#e6edf3]">
            {loadingProfile ? <Loader2 className="h-5 w-5 animate-spin text-[#58a6ff]" /> : totalContributions}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {ghContributions
              ? `${ghContributions.totalPullRequests} PRs · ${ghContributions.totalIssuesOpened} issues on GitHub`
              : 'Tracked PRs in localStorage'}
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Completed Projects</span>
            <FolderCheck className="h-4 w-4 text-[#3fb950]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#e6edf3]">
            {completedProjects}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            Merged PRs &amp; finished checklists
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Saved Issues</span>
            <Sparkles className="h-4 w-4 text-[#a371f7]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#e6edf3]">
            {savedIssues.length}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            Bookmarked in My Contributions
          </div>
        </div>

        <div className="rounded-lg border border-[#30363d] bg-[#161b22] p-4">
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Public Repos</span>
            <Github className="h-4 w-4 text-[#d29922]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#e6edf3]">
            {ghProfile ? ghProfile.publicRepos : '—'}
          </div>
          <div className="mt-1 text-[11px] text-[#6e7681]">
            {ghProfile ? `${ghProfile.followers} followers on GitHub` : 'Link GitHub username to sync'}
          </div>
        </div>
      </section>

      {/* Preferred Languages */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#e6edf3]">Preferred Programming Languages</h3>
        <p className="text-xs text-[#8b949e]">
          Used as the default filter on your Dashboard and Explore Issues pages.
        </p>
        <LanguageSelector
          selected={preferences.preferredLanguages || []}
          onChange={(langs) => {
            onUpdatePreferences({ preferredLanguages: langs });
            showSavedFeedback('Preferences saved');
          }}
        />
      </section>

      {/* Default Search Filters */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#e6edf3]">Default Search Filters</h3>

        <div className="space-y-2">
          <div className="text-xs text-[#8b949e]">Default labels</div>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_LABELS.map((lbl) => {
              const active = (preferences.defaultLabels || []).includes(lbl.id);
              return (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => toggleDefaultLabel(lbl.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    active
                      ? 'border-transparent text-white'
                      : 'border-[#30363d] bg-[#0d1117] text-[#8b949e]'
                  }`}
                  style={active ? { backgroundColor: lbl.color } : undefined}
                >
                  {lbl.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs">
            <span className="text-[#8b949e] block">Default sort order</span>
            <select
              value={preferences.defaultSort || 'newest'}
              onChange={(e) => {
                onUpdatePreferences({ defaultSort: e.target.value });
                showSavedFeedback('Preferences saved');
              }}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3]"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1.5 text-xs">
            <span className="text-[#8b949e] block">Results per page</span>
            <select
              value={preferences.perPage || 12}
              onChange={(e) => {
                onUpdatePreferences({ perPage: Number(e.target.value) });
                showSavedFeedback('Preferences saved');
              }}
              className="w-full rounded-md border border-[#30363d] bg-[#0d1117] px-3 py-2 text-sm text-[#e6edf3]"
            >
              <option value={8}>8 issues</option>
              <option value={12}>12 issues</option>
              <option value={20}>20 issues</option>
              <option value={30}>30 issues</option>
            </select>
          </label>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#c9d1d9] cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(preferences.unassignedOnly)}
            onChange={(e) => {
              onUpdatePreferences({ unassignedOnly: e.target.checked });
              showSavedFeedback('Preferences saved');
            }}
            className="h-3.5 w-3.5 rounded accent-[#238636]"
          />
          Default to showing unassigned issues only
        </label>
      </section>

      {/* API Connection Status */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          {apiHealth?.authenticated ? (
            <ShieldCheck className="h-4 w-4 text-[#3fb950]" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-[#d29922]" />
          )}
          <h3 className="text-sm font-semibold text-[#e6edf3]">Backend GitHub API Security</h3>
        </div>
        <p className="text-xs text-[#8b949e] leading-relaxed">
          {apiHealth?.authenticated
            ? 'Your Express backend has a server-side GITHUB_TOKEN configured. Credentials are never sent to the browser.'
            : 'Running in public unauthenticated GitHub API mode. To unlock higher rate limits, set GITHUB_TOKEN inside Source-Code/server/.env (never inside client code).'}
        </p>
      </section>

      {/* Local Data Actions */}
      <section className="rounded-lg border border-[#30363d] bg-[#161b22] p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#e6edf3]">Local Storage Data</h3>
          <p className="text-xs text-[#8b949e]">
            Export a backup JSON or reset all saved profile details, issues, and preferences.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportLocalData}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#21262d] px-3 py-1.5 text-xs font-medium text-[#e6edf3] hover:bg-[#30363d]"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all local profile details, preferences, and saved issues?')) {
                onResetAllData();
                setStudentProfile(DEFAULT_STUDENT_PROFILE);
                setDraft(DEFAULT_STUDENT_PROFILE);
                setGhProfile(null);
                setGhContributions(null);
                setIsEditing(false);
                showSavedFeedback('Local data reset');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#f85149]/40 bg-[#f85149]/10 px-3 py-1.5 text-xs font-medium text-[#f85149] hover:bg-[#f85149]/20"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data
          </button>
        </div>
      </section>
    </div>
  );
}
