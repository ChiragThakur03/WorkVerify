import React, { useState } from 'react';
import {
  Terminal,
  Users,
  Compass,
  Check,
  ArrowRight,
  ArrowLeft,
  GitBranch,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import {
  UserProfileData,
  PrimaryWorkspaceRole,
  AuditLogItem,
} from '../types/workverify';
import { apiFetch } from '../lib/apiClient';

interface OnboardingViewProps {
  user: UserProfileData;
  isSyncingGitHub: boolean;
  onSyncGitHub: (username: string) => Promise<void>;
  onOnboardingComplete: (updatedUser: UserProfileData, logs?: AuditLogItem[], nextRoute?: string) => void;
}

const DEVELOPER_STATUS_OPTIONS = [
  'Actively job hunting',
  'Experienced developer',
  'Early-career developer',
  'Student',
  'Exploring skill gaps',
];

const DEVELOPER_TARGET_ROLES = [
  'Full-Stack',
  'Frontend',
  'Backend',
  'Data / ML',
  'DevOps / Cloud',
  'Mobile',
  'Systems',
];

const DEVELOPER_GOALS = [
  'Check job readiness',
  'Verify skills',
  'Improve portfolio',
  'Prepare for applications',
];

const RECRUITER_CONTEXTS = [
  'Recruiter',
  'Hiring Manager',
  'Founder',
  'Technical Interviewer',
  'Agency',
];

const RECRUITER_HIRING_ROLES = [
  'Full-Stack',
  'Backend',
  'Frontend',
  'Data / ML',
  'DevOps / Cloud',
  'Systems',
];

const RECRUITER_PRIORITIES = [
  'Required skills',
  'Code ownership',
  'Project depth',
  'Recent activity',
  'Interview focus areas',
];

const OTHER_INTENTS = [
  'Inspect a public GitHub profile or repo',
  'Compare skills to a job description',
  'Evaluate a team or open-source project',
  'Just exploring',
];

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  user,
  isSyncingGitHub,
  onSyncGitHub,
  onOnboardingComplete,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [primaryRole, setPrimaryRole] = useState<PrimaryWorkspaceRole>(
    user.onboarding?.primaryRole || 'developer'
  );
  const [secondaryRoles, setSecondaryRoles] = useState<PrimaryWorkspaceRole[]>(
    user.onboarding?.secondaryRoles || []
  );

  const [devStatus, setDevStatus] = useState(
    user.onboarding?.developerPrefs?.currentStatus || DEVELOPER_STATUS_OPTIONS[0]
  );
  const [devTargetRole, setDevTargetRole] = useState(
    user.onboarding?.developerPrefs?.targetRole || DEVELOPER_TARGET_ROLES[0]
  );
  const [devMainGoal, setDevMainGoal] = useState(
    user.onboarding?.developerPrefs?.mainGoal || DEVELOPER_GOALS[0]
  );
  const [optionalGithubUsername, setOptionalGithubUsername] = useState(
    user.githubUsername || ''
  );

  const [recContext, setRecContext] = useState(
    user.onboarding?.recruiterPrefs?.hiringContext || RECRUITER_CONTEXTS[1]
  );
  const [recHiringRoles, setRecHiringRoles] = useState<string[]>(
    user.onboarding?.recruiterPrefs?.hiringRoles?.length
      ? user.onboarding.recruiterPrefs.hiringRoles
      : ['Full-Stack', 'Backend']
  );
  const [recPriority, setRecPriority] = useState(
    user.onboarding?.recruiterPrefs?.evaluationPriority || RECRUITER_PRIORITIES[0]
  );

  const [otherIntent, setOtherIntent] = useState(
    user.onboarding?.otherPrefs?.primaryIntent || OTHER_INTENTS[0]
  );
  const [otherNotes, setOtherNotes] = useState(
    user.onboarding?.otherPrefs?.focusNotes || ''
  );

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [oauthNotice, setOauthNotice] = useState<string | null>(null);

  const toggleSecondaryRole = (role: PrimaryWorkspaceRole) => {
    if (role === primaryRole) return;
    setSecondaryRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const toggleRecruiterRole = (roleLabel: string) => {
    setRecHiringRoles((prev) =>
      prev.includes(roleLabel)
        ? prev.length > 1
          ? prev.filter((r) => r !== roleLabel)
          : prev
        : [...prev, roleLabel]
    );
  };

  const handleStartGitHubOAuth = async () => {
    setOauthNotice(null);
    try {
      const origin = window.location.origin;
      const res = await apiFetch(`/api/auth/github/url?origin=${encodeURIComponent(origin)}`);
      const data = await res.json();
      if (!res.ok || !data.url) {
        setOauthNotice(
          data.error ||
            'GitHub OAuth is not configured in environment secrets yet. Enter your public GitHub username below or skip and connect later.'
        );
        return;
      }
      window.open(data.url, 'github_oauth_popup', 'width=620,height=720');
    } catch (err: any) {
      setOauthNotice(err.message || 'Could not initiate GitHub OAuth.');
    }
  };

  const handleSaveAndFinish = async (customNextRoute?: string) => {
    setIsSaving(true);
    setErrorMsg(null);

    try {
      if (
        primaryRole === 'developer' &&
        optionalGithubUsername.trim() &&
        optionalGithubUsername.trim() !== user.githubUsername
      ) {
        await onSyncGitHub(optionalGithubUsername.trim());
      }

      const res = await apiFetch('/api/onboarding', {
        method: 'POST',
        body: JSON.stringify({
          primaryRole,
          secondaryRoles: secondaryRoles.filter((r) => r !== primaryRole),
          developerPrefs: {
            currentStatus: devStatus,
            targetRole: devTargetRole,
            mainGoal: devMainGoal,
          },
          recruiterPrefs: {
            hiringContext: recContext,
            hiringRoles: recHiringRoles,
            evaluationPriority: recPriority,
          },
          otherPrefs: {
            primaryIntent: otherIntent,
            focusNotes: otherNotes.trim(),
          },
          completed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save workspace setup.');
      }

      onOnboardingComplete(data.user, data.auditLogs, customNextRoute || '/app');
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not complete onboarding setup.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="wv-surface p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-ink">
          <div>
            <h1 className="text-2xl font-extrabold text-ink">
              {step === 1
                ? `Welcome, ${user.fullName}. Pick your workspace.`
                : primaryRole === 'developer'
                ? 'Configure developer and job-match targets'
                : primaryRole === 'recruiter'
                ? 'Configure hiring assessment focus'
                : 'Configure exploration workspace'}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs font-extrabold num">
            <span className="wv-plate px-3 py-1">Step {step} / 2</span>
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <p className="text-xs text-muted">
              Choose how you plan to use WorkVerify so navigation starts on the right tools. You can switch roles anytime.
            </p>

            <div className="grid grid-cols-1 border-2 border-ink divide-y-2 divide-ink">
              <button
                type="button"
                onClick={() => {
                  setPrimaryRole('developer');
                  setSecondaryRoles((prev) => prev.filter((r) => r !== 'developer'));
                }}
                className={`p-5 text-left flex items-start justify-between gap-4 cursor-pointer ${
                  primaryRole === 'developer'
                    ? 'bg-plate text-plate-ink'
                    : 'bg-paper-3 text-ink hover:bg-paper-2'
                }`}
              >
                <div className="flex items-start gap-4">
                  <Terminal className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold">Developer or job seeker</div>
                    <p
                      className={`text-xs leading-relaxed ${
                        primaryRole === 'developer' ? 'text-plate-muted' : 'text-muted'
                      }`}
                    >
                      Verify skills, surface gaps against target roles, and match GitHub repos to job descriptions.
                    </p>
                  </div>
                </div>
                {primaryRole === 'developer' && (
                  <Check className="w-5 h-5 text-accent-2 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPrimaryRole('recruiter');
                  setSecondaryRoles((prev) => prev.filter((r) => r !== 'recruiter'));
                }}
                className={`p-5 text-left flex items-start justify-between gap-4 cursor-pointer ${
                  primaryRole === 'recruiter'
                    ? 'bg-plate text-plate-ink'
                    : 'bg-paper-3 text-ink hover:bg-paper-2'
                }`}
              >
                <div className="flex items-start gap-4">
                  <Users className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold">Recruiter or hiring manager</div>
                    <p
                      className={`text-xs leading-relaxed ${
                        primaryRole === 'recruiter' ? 'text-plate-muted' : 'text-muted'
                      }`}
                    >
                      Evaluate candidates from public GitHub evidence, isolate forks, and generate interview prompts.
                    </p>
                  </div>
                </div>
                {primaryRole === 'recruiter' && (
                  <Check className="w-5 h-5 text-accent-2 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPrimaryRole('other');
                  setSecondaryRoles((prev) => prev.filter((r) => r !== 'other'));
                }}
                className={`p-5 text-left flex items-start justify-between gap-4 cursor-pointer ${
                  primaryRole === 'other'
                    ? 'bg-plate text-plate-ink'
                    : 'bg-paper-3 text-ink hover:bg-paper-2'
                }`}
              >
                <div className="flex items-start gap-4">
                  <Compass className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold">Explorer or reviewer</div>
                    <p
                      className={`text-xs leading-relaxed ${
                        primaryRole === 'other' ? 'text-plate-muted' : 'text-muted'
                      }`}
                    >
                      Inspect public open-source codebases, benchmark technologies, or test commit attribution.
                    </p>
                  </div>
                </div>
                {primaryRole === 'other' && (
                  <Check className="w-5 h-5 text-accent-2 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="wv-well p-4 space-y-3 text-xs">
              <div className="font-extrabold text-ink">
                Secondary workspaces (optional)
              </div>
              <p className="text-muted">
                Enable an extra mode if you both write code and evaluate applicants.
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['developer', 'Developer workspace'],
                    ['recruiter', 'Recruiter workspace'],
                    ['other', 'Explorer workspace'],
                  ] as const
                )
                  .filter(([r]) => r !== primaryRole)
                  .map(([roleKey, label]) => {
                    const isChecked = secondaryRoles.includes(roleKey);
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => toggleSecondaryRole(roleKey)}
                        className={`px-3 py-2 wv-cell inline-flex items-center gap-1.5 ${
                          isChecked ? 'wv-cell--active' : ''
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>Enable {label}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-rule">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSaveAndFinish('/app')}
                className="text-xs font-medium text-muted hover:text-ink cursor-pointer bg-transparent border-0 p-0"
              >
                Skip details and open workspace
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="wv-btn wv-btn--primary wv-btn--compact"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && primaryRole === 'developer' && (
          <div className="space-y-6 text-xs">
            <div>
              <div className="font-extrabold text-ink mb-2">
                Current developer status
              </div>
              <div className="flex flex-wrap gap-2">
                {DEVELOPER_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDevStatus(opt)}
                    className={`px-3.5 py-2 wv-cell ${
                      devStatus === opt ? 'wv-cell--active' : ''
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-extrabold text-ink mb-2">
                Target engineering domain
              </div>
              <div className="flex flex-wrap gap-2">
                {DEVELOPER_TARGET_ROLES.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setDevTargetRole(role)}
                    className={`px-3.5 py-2 wv-cell ${
                      devTargetRole === role ? 'wv-cell--active' : ''
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-extrabold text-ink mb-2">
                Primary objective
              </div>
              <div className="flex flex-wrap gap-2">
                {DEVELOPER_GOALS.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => setDevMainGoal(goal)}
                    className={`px-3.5 py-2 wv-cell ${
                      devMainGoal === goal ? 'wv-cell--active' : ''
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>

            <div className="wv-well p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label
                  htmlFor="onboarding-github-username"
                  className="font-extrabold text-ink flex items-center gap-2"
                >
                  <GitBranch className="w-4 h-4" aria-hidden="true" />
                  <span>Connect GitHub account (optional)</span>
                </label>
                <button
                  type="button"
                  onClick={handleStartGitHubOAuth}
                  className="wv-btn wv-btn--compact self-start"
                >
                  <span>Authorize GitHub OAuth</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-muted leading-relaxed">
                Read-only public scope (<code>read:user public_repo</code>). You may also type your GitHub handle below or skip and connect later.
              </p>
              <input
                id="onboarding-github-username"
                name="githubUsername"
                type="text"
                value={optionalGithubUsername}
                onChange={(e) => setOptionalGithubUsername(e.target.value)}
                placeholder="octocat"
                className="wv-input wv-input--compact"
              />
              {oauthNotice && (
                <div className="p-3 bg-warn-paper border-2 border-ink text-ink">
                  {oauthNotice}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && primaryRole === 'recruiter' && (
          <div className="space-y-6 text-xs">
            <div>
              <div className="font-extrabold text-ink mb-2">
                Hiring role
              </div>
              <div className="flex flex-wrap gap-2">
                {RECRUITER_CONTEXTS.map((ctx) => (
                  <button
                    key={ctx}
                    type="button"
                    onClick={() => setRecContext(ctx)}
                    className={`px-3.5 py-2 wv-cell ${
                      recContext === ctx ? 'wv-cell--active' : ''
                    }`}
                  >
                    {ctx}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-extrabold text-ink mb-2">
                Engineering domains under evaluation
              </div>
              <div className="flex flex-wrap gap-2">
                {RECRUITER_HIRING_ROLES.map((role) => {
                  const active = recHiringRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleRecruiterRole(role)}
                      className={`px-3.5 py-2 wv-cell inline-flex items-center gap-1.5 ${
                        active ? 'wv-cell--active' : ''
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>{role}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="font-extrabold text-ink mb-2">
                Top evaluation priority
              </div>
              <div className="flex flex-wrap gap-2">
                {RECRUITER_PRIORITIES.map((prio) => (
                  <button
                    key={prio}
                    type="button"
                    onClick={() => setRecPriority(prio)}
                    className={`px-3.5 py-2 wv-cell ${
                      recPriority === prio ? 'wv-cell--active' : ''
                    }`}
                  >
                    {prio}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && primaryRole === 'other' && (
          <div className="space-y-6 text-xs">
            <div>
              <div className="font-extrabold text-ink mb-2">
                First goal in WorkVerify
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {OTHER_INTENTS.map((intent) => (
                  <button
                    key={intent}
                    type="button"
                    onClick={() => setOtherIntent(intent)}
                    className={`p-3.5 wv-cell text-left ${
                      otherIntent === intent ? 'wv-cell--active' : ''
                    }`}
                  >
                    {intent}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="onboarding-other-notes"
                className="block font-extrabold text-ink mb-1.5"
              >
                Technologies or repositories to inspect (optional)
              </label>
              <input
                id="onboarding-other-notes"
                name="otherNotes"
                type="text"
                value={otherNotes}
                onChange={(e) => setOtherNotes(e.target.value)}
                placeholder="TypeScript, Python, distributed infrastructure"
                className="wv-input wv-input--compact"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 bg-error-paper border-2 border-error text-xs text-ink flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-rule">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="wv-btn wv-btn--compact"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {primaryRole === 'recruiter' && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleSaveAndFinish('/app/assess')}
                  className="wv-btn wv-btn--compact"
                >
                  Start candidate assessment
                </button>
              )}
              <button
                type="button"
                disabled={isSaving || isSyncingGitHub}
                onClick={() => void handleSaveAndFinish('/app')}
                className="wv-btn wv-btn--compact wv-btn--primary"
              >
                <span>
                  {isSaving || isSyncingGitHub
                    ? 'Configuring workspace…'
                    : `Open ${
                        primaryRole === 'developer'
                          ? 'Developer'
                          : primaryRole === 'recruiter'
                          ? 'Recruiter'
                          : 'Explorer'
                      } workspace`}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
