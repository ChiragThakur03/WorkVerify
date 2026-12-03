import React, { useState, useMemo } from 'react';
import {
  GitBranch,
  Check,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Search,
  Briefcase,
  FileCode2,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import {
  UserProfileData,
  ExtractedJobDescription,
  PublicAnalysisHistoryItem,
} from '../types/workverify';
import { EvidenceMeterBar } from './VisualAssets';
import { apiFetch } from '../lib/apiClient';

interface DeveloperWorkspaceHomeProps {
  user: UserProfileData;
  jobDescriptions: ExtractedJobDescription[];
  publicAnalyses: PublicAnalysisHistoryItem[];
  isSyncing: boolean;
  onSyncGitHub: (username?: string) => Promise<void>;
  onNavigate: (path: string, optionalUrl?: string) => void;
}

const TARGET_ROLE_EXPECTED_SKILLS: Record<string, string[]> = {
  'Full-Stack': ['TypeScript', 'React', 'Node.js', 'SQL & PostgreSQL'],
  Frontend: ['TypeScript', 'React', 'Next.js', 'Tailwind CSS'],
  Backend: ['Node.js', 'Python', 'SQL & PostgreSQL', 'Docker & CI/CD'],
  'Data / ML': ['Python', 'SQL & PostgreSQL', 'Docker & CI/CD'],
  'DevOps / Cloud': ['Docker & CI/CD', 'Go', 'Python', 'Node.js'],
  Mobile: ['TypeScript', 'React', 'Node.js'],
  Systems: ['Rust', 'C++', 'Go', 'Docker & CI/CD'],
};

export const DeveloperWorkspaceHome: React.FC<DeveloperWorkspaceHomeProps> = ({
  user,
  jobDescriptions,
  publicAnalyses,
  isSyncing,
  onSyncGitHub,
  onNavigate,
}) => {
  const [githubInput, setGithubInput] = useState(user.githubUsername || '');
  const [connectError, setConnectError] = useState<string | null>(null);
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);

  const devPrefs = user.onboarding?.developerPrefs || {
    currentStatus: 'Actively job hunting',
    targetRole: 'Full-Stack',
    mainGoal: 'Check job readiness',
  };

  const hasConnectedRepos = Boolean(
    user.githubConnected && user.normalizedRepositories.length > 0
  );

  const targetRoleGapAnalysis = useMemo(() => {
    const expectedSkills =
      TARGET_ROLE_EXPECTED_SKILLS[devPrefs.targetRole] ||
      TARGET_ROLE_EXPECTED_SKILLS['Full-Stack'];

    const verifiedStrengths: { skillName: string; score: number; band: string }[] = [];
    const gapsOrWeak: { skillName: string; score: number; band: string; reason: string }[] = [];

    for (const reqSkill of expectedSkills) {
      const found = user.skillAssessments.find(
        (s) => s.skillName.toLowerCase() === reqSkill.toLowerCase()
      );
      if (
        found &&
        (found.evidenceBand === 'Strong Evidence' ||
          found.evidenceBand === 'Moderate Evidence')
      ) {
        verifiedStrengths.push({
          skillName: reqSkill,
          score: found.evidenceScore,
          band: found.evidenceBand,
        });
      } else if (found) {
        gapsOrWeak.push({
          skillName: reqSkill,
          score: found.evidenceScore,
          band: found.evidenceBand,
          reason:
            found.missingOrWeakSignals[0] ||
            'Detected in manifests or minor files without substantive attributed commits.',
        });
      } else {
        gapsOrWeak.push({
          skillName: reqSkill,
          score: 0,
          band: 'No public evidence found',
          reason: `No public repositories in @${
            user.githubUsername || 'your profile'
          } currently contain source files or attributed commits for ${reqSkill}.`,
        });
      }
    }

    let nextBestAction = {
      title: 'Compare repositories against a target job description',
      description:
        'Paste a job description to calculate your requirement-by-requirement readiness score.',
      ctaLabel: 'Open job match',
      ctaPath: '/app/job-match',
    };

    if (!hasConnectedRepos) {
      nextBestAction = {
        title: 'Connect your GitHub account to verify engineering skills',
        description:
          'Link via OAuth or enter your public GitHub username below to inspect your repositories.',
        ctaLabel: 'Connect GitHub below',
        ctaPath: '#connect-github-section',
      };
    } else if (gapsOrWeak.length > 0) {
      const topGap = gapsOrWeak[0];
      nextBestAction = {
        title: `Strengthen public evidence for ${topGap.skillName} (${devPrefs.targetRole})`,
        description: `${topGap.reason} Push authored source commits or check readiness against a ${devPrefs.targetRole} job description.`,
        ctaLabel: 'Compare against job description',
        ctaPath: '/app/job-match',
      };
    } else if (jobDescriptions.length === 0) {
      nextBestAction = {
        title: `Benchmark ${devPrefs.targetRole} evidence against a target role`,
        description: `All core ${devPrefs.targetRole} skills have supporting evidence. Add a real job posting to verify fit.`,
        ctaLabel: 'Add target job description',
        ctaPath: '/app/job-match',
      };
    }

    return {
      expectedSkills,
      verifiedStrengths,
      gapsOrWeak,
      nextBestAction,
    };
  }, [devPrefs.targetRole, user.skillAssessments, user.githubUsername, hasConnectedRepos, jobDescriptions.length]);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = githubInput.trim();
    if (!raw) {
      setConnectError('Please enter your public GitHub username or profile URL.');
      return;
    }
    const cleaned = raw
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/^(www\.)?github\.com\//i, '')
      .split('/')[0]
      .replace(/^@/, '')
      .trim();
    if (!cleaned) {
      setConnectError('Please enter a valid GitHub username.');
      return;
    }
    setConnectError(null);
    try {
      await onSyncGitHub(cleaned);
    } catch (err: any) {
      setConnectError(err.message || 'Could not collect GitHub repositories.');
    }
  };

  const handleStartGitHubOAuth = async () => {
    setOauthMessage(null);
    try {
      const origin = window.location.origin;
      const res = await apiFetch(`/api/auth/github/url?origin=${encodeURIComponent(origin)}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setOauthMessage(
          data.error ||
            'GitHub OAuth is not configured in environment secrets yet. Use the public GitHub username collector below to sync repositories.'
        );
        return;
      }
      window.open(data.url, 'github_oauth_popup', 'width=620,height=720');
    } catch (err: any) {
      setOauthMessage(err.message || 'Could not initiate GitHub OAuth.');
    }
  };

  const originalReposCount = user.normalizedRepositories.filter((r) => !r.isFork).length;
  const forkedReposCount = user.normalizedRepositories.filter((r) => r.isFork).length;
  const totalAttributedCommits = user.normalizedRepositories
    .filter((r) => !r.isFork)
    .reduce((acc, r) => acc + r.candidateAttributedCommits, 0);
  const verifiedSkillsCount = user.skillAssessments.filter(
    (s) => s.evidenceBand === 'Strong Evidence' || s.evidenceBand === 'Moderate Evidence'
  ).length;

  return (
    <div className="space-y-8">
      <section className="wv-surface p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-ink">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span>Target: <strong className="text-ink">{devPrefs.targetRole}</strong></span>
              <span>| {devPrefs.currentStatus}</span>
              <span>| Goal: {devPrefs.mainGoal}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-ink">
              {hasConnectedRepos
                ? `${user.fullName}: Verified engineering evidence`
                : `Developer workspace for ${user.fullName}`}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/onboarding')}
              className="wv-btn wv-btn--compact"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit goals</span>
            </button>
            {hasConnectedRepos && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => void onSyncGitHub(user.githubUsername)}
                className="wv-btn wv-btn--compact wv-btn--primary"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{isSyncing ? 'Syncing…' : 'Refresh GitHub'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="wv-plate p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="wv-badge-amber">Next recommended step</div>
            <div className="text-sm font-extrabold text-plate-ink pt-1">
              {targetRoleGapAnalysis.nextBestAction.title}
            </div>
            <p className="text-xs text-plate-muted">
              {targetRoleGapAnalysis.nextBestAction.description}
            </p>
          </div>
          {targetRoleGapAnalysis.nextBestAction.ctaPath.startsWith('/') && (
            <button
              type="button"
              onClick={() => onNavigate(targetRoleGapAnalysis.nextBestAction.ctaPath)}
              className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
            >
              <span>{targetRoleGapAnalysis.nextBestAction.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </section>

      {!hasConnectedRepos ? (
        <section
          id="connect-github-section"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          <div className="lg:col-span-8 wv-surface p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs text-accent font-extrabold">
                <GitBranch className="w-4 h-4" aria-hidden="true" />
                <span>No GitHub account connected yet</span>
              </div>
              <h2 className="text-xl font-extrabold text-ink">
                Connect GitHub to verify your {devPrefs.targetRole} skills
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                WorkVerify never invents repository counts or skill scores. Connect via OAuth (read-only scope <code>read:user public_repo</code>) or enter a public GitHub handle below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleStartGitHubOAuth}
                className="wv-btn wv-btn--compact wv-btn--primary"
              >
                <span>Connect GitHub OAuth</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="text-xs text-muted">
                Read-only public repository permissions
              </span>
            </div>

            {oauthMessage && (
              <div className="p-3.5 bg-warn-paper border-2 border-ink text-xs text-ink">
                {oauthMessage}
              </div>
            )}

            <form
              onSubmit={handleConnectSubmit}
              className="pt-5 border-t border-rule space-y-3"
            >
              <label
                htmlFor="dev-home-gh-username"
                className="block text-xs font-extrabold text-ink"
              >
                Or sync your public GitHub username directly
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="dev-home-gh-username"
                  name="githubUsername"
                  type="text"
                  value={githubInput}
                  onChange={(e) => setGithubInput(e.target.value)}
                  placeholder="octocat"
                  className="wv-input wv-input--compact flex-1"
                />
                <button
                  type="submit"
                  disabled={isSyncing}
                  className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>
                    {isSyncing ? 'Analyzing GitHub…' : 'Import GitHub repos'}
                  </span>
                </button>
              </div>
              {connectError && (
                <div
                  role="alert"
                  className="p-3 bg-error-paper border-2 border-error text-xs text-ink"
                >
                  {connectError}
                </div>
              )}
            </form>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="wv-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
                <Search className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Public URL inspector</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Inspect a public repository or external profile without changing your workspace identity.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/app/inspector')}
                className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
              >
                <span>Open URL inspector</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="wv-surface p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
                <Briefcase className="w-4 h-4 text-ink" aria-hidden="true" />
                <span>Job description readiness</span>
              </div>
              <p className="text-xs text-muted leading-relaxed">
                Compare any public GitHub URL against required and preferred role skills.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/app/job-match')}
                className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
              >
                <span>Open job matcher</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="space-y-8">
          <section className="grid grid-cols-2 lg:grid-cols-4 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink bg-paper-3 text-xs">
            <div className="p-5">
              <div className="text-muted">GitHub account</div>
              <div className="mt-1 text-lg font-extrabold text-accent">
                @{user.githubUsername}
              </div>
              <div className="mt-1 text-muted">
                {user.isPublicProfile ? 'Published dossier' : 'Private workspace'}
              </div>
            </div>

            <div className="p-5">
              <div className="text-muted">Original repositories</div>
              <div className="mt-1 text-2xl font-extrabold num text-ink">
                {originalReposCount}
              </div>
              <div className="mt-1 text-muted num">
                {forkedReposCount} forks isolated
              </div>
            </div>

            <div className="p-5">
              <div className="text-muted">Attributed commits</div>
              <div className="mt-1 text-2xl font-extrabold num text-ink">
                {totalAttributedCommits}
              </div>
              <div className="mt-1 text-muted">Across original source trees</div>
            </div>

            <div className="p-5 wv-plate border-0">
              <div className="text-plate-muted">Verified technologies</div>
              <div className="mt-1 text-2xl wv-plate-figure">
                {verifiedSkillsCount} / {user.skillAssessments.length}
              </div>
              <div className="mt-1 text-plate-muted">Strong or moderate</div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 wv-surface p-6 space-y-5">
              <div className="flex items-center justify-between gap-4 pb-3 border-b-2 border-ink">
                <div>
                  <h2 className="text-base font-extrabold text-ink">
                    Evidence vs. {devPrefs.targetRole} expectations
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/skills')}
                  className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 shrink-0"
                >
                  <span>Full matrix ({user.skillAssessments.length})</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                <div className="space-y-3">
                  <div className="font-extrabold text-success flex items-center gap-1.5">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Verified {devPrefs.targetRole} strengths ({targetRoleGapAnalysis.verifiedStrengths.length})
                    </span>
                  </div>
                  {targetRoleGapAnalysis.verifiedStrengths.length === 0 ? (
                    <p className="text-muted">
                      None of the default {devPrefs.targetRole} skills have reached strong or moderate evidence yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {targetRoleGapAnalysis.verifiedStrengths.map((item) => (
                        <div key={item.skillName} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-ink">{item.skillName}</span>
                            <span className="font-extrabold text-accent num">
                              {item.score}/100
                            </span>
                          </div>
                          <EvidenceMeterBar
                            score={item.score}
                            max={100}
                            tone="teal"
                            showValue={false}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="font-extrabold text-ink flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                    <span>
                      Evidence gaps ({targetRoleGapAnalysis.gapsOrWeak.length})
                    </span>
                  </div>
                  {targetRoleGapAnalysis.gapsOrWeak.length === 0 ? (
                    <p className="text-success font-medium">
                      All core skills for {devPrefs.targetRole} show strong or moderate evidence.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {targetRoleGapAnalysis.gapsOrWeak.map((gap) => (
                        <div key={gap.skillName} className="wv-well p-3 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-ink">{gap.skillName}</span>
                            <span className="wv-badge-amber">{gap.band}</span>
                          </div>
                          <p className="text-xs text-muted">{gap.reason}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="wv-surface p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-ink">
                    Strongest detected skills
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('/app/repositories')}
                    className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    Inspect {user.normalizedRepositories.length} repos
                  </button>
                </div>

                <div className="divide-y divide-rule text-xs">
                  {user.skillAssessments.slice(0, 5).map((sk) => (
                    <div
                      key={sk.skillName}
                      className="py-2.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="font-extrabold text-ink">{sk.skillName}</span>
                        <span className="ml-2 text-xs text-muted">{sk.evidenceBand}</span>
                      </div>
                      <span className="font-extrabold num text-accent">
                        {sk.evidenceScore}/100
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="wv-well p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-ink flex items-center gap-1.5">
                    <FileCode2 className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>Public GitHub URL inspector</span>
                  </span>
                  <span className="text-muted num">{publicAnalyses.length} recent scans</span>
                </div>
                <p className="text-muted leading-relaxed">
                  Inspect any external public repository or profile without overwriting @{user.githubUsername}.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/inspector')}
                  className="font-extrabold text-accent hover:underline inline-flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
                >
                  <span>Inspect a public URL</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="wv-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-ink">
                  Saved job comparisons ({user.jobMatchReports.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/job-match')}
                  className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Compare new JD
                </button>
              </div>

              {user.jobMatchReports.length === 0 ? (
                <p className="text-xs text-muted py-4">
                  No job descriptions saved yet. Add a role description to measure requirement alignment.
                </p>
              ) : (
                <div className="divide-y divide-rule text-xs">
                  {user.jobMatchReports.slice(0, 4).map((rep) => (
                    <div
                      key={rep.jobDescription.id}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-extrabold text-ink">{rep.jobDescription.title}</div>
                        <div className="text-xs text-muted">
                          {rep.guidanceClassification} | {rep.jobDescription.roleCategory}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-extrabold text-sm text-accent num">
                          {rep.matchScore}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('/app/job-match')}
                          className="text-accent font-extrabold hover:underline cursor-pointer bg-transparent border-0 p-0"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="wv-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Best-fit engineering roles</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('/app/job-match')}
                  className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Role details
                </button>
              </div>

              {user.roleRecommendations.length === 0 ? (
                <p className="text-xs text-muted py-4">
                  Connect repositories with authored source commits to compute role alignments.
                </p>
              ) : (
                <div className="divide-y divide-rule text-xs">
                  {user.roleRecommendations.slice(0, 4).map((role) => (
                    <div
                      key={role.roleId}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-extrabold text-ink">{role.roleTitle}</div>
                        <div className="text-xs text-muted">
                          {role.fitClassification} | Supported:{' '}
                          {role.wellSupportedRequirements.slice(0, 3).join(', ') || 'None'}
                        </div>
                      </div>
                      <span className="font-extrabold text-sm text-accent num shrink-0">
                        {role.alignmentScore}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
