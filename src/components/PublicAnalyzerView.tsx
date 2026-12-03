import React, { useState, useEffect } from 'react';
import {
  Search,
  GitCommit,
  FileCode2,
  ExternalLink,
  AlertTriangle,
  FolderGit2,
  ArrowRight,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Briefcase,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react';
import {
  SingleRepositoryInspectionReport,
  NormalizedRepository,
  SkillAssessmentResult,
  RoleRecommendationItem,
  PublicAnalysisHistoryItem,
  EvidenceBand,
} from '../types/workverify';
import { apiFetch } from '../lib/apiClient';
import {
  EvidenceMeterBar,
  MatchScoreRing,
  EvidenceRadarChart,
  TechStackDistributionBar,
  AuthorshipAttributionGauge,
  EngineeringRigorGrid,
} from './VisualAssets';
import { parseGitHubTargetUrl } from '../lib/jobMatchEngine';

interface PublicProfileReport {
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  profileUrl: string;
  normalizedRepositories: NormalizedRepository[];
  skillAssessments: SkillAssessmentResult[];
  roleRecommendations: RoleRecommendationItem[];
  analyzedAt: string;
}

interface PublicAnalyzerViewProps {
  initialUrl?: string;
  isAuthenticated: boolean;
  recentAnalyses: PublicAnalysisHistoryItem[];
  onAnalysisRecorded: (history: PublicAnalysisHistoryItem[]) => void;
  onOpenInRecruiterAssessment: (targetUrl: string) => void;
  onOpenInApplicantMatcher: (targetUrl: string) => void;
  onSaveToWorkspace: (targetUrl: string) => Promise<void>;
  onNavigate: (path: string) => void;
}

type AnalysisTab = 'overview' | 'skills' | 'repositories' | 'contributions' | 'job-match';

function getBandTone(band: EvidenceBand): 'teal' | 'muted' | 'amber' | 'neutral' {
  switch (band) {
    case 'Strong Evidence':
      return 'teal';
    case 'Moderate Evidence':
      return 'muted';
    case 'Weak Evidence':
      return 'amber';
    default:
      return 'neutral';
  }
}

function getBandBadgeClass(band: EvidenceBand): string {
  switch (band) {
    case 'Strong Evidence':
      return 'wv-badge-accent';
    case 'Moderate Evidence':
      return 'wv-badge-ink';
    case 'Weak Evidence':
      return 'wv-badge-amber';
    default:
      return 'px-2 py-0.5 text-xs bg-paper-2 border border-rule text-muted';
  }
}

function classifyGitHubInput(raw: string): {
  valid: boolean;
  kind: 'empty' | 'repository' | 'profile' | 'invalid';
  normalizedLabel: string;
  validationMessage?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, kind: 'empty', normalizedLabel: '' };
  }

  const parsed = parseGitHubTargetUrl(trimmed);
  if (!parsed.valid) {
    return {
      valid: false,
      kind: 'invalid',
      normalizedLabel: '',
      validationMessage:
        parsed.error ||
        'Enter a valid GitHub profile (https://github.com/username) or repository URL (https://github.com/owner/repository).',
    };
  }

  if (parsed.type === 'repository' && parsed.owner && parsed.repo) {
    return {
      valid: true,
      kind: 'repository',
      normalizedLabel: `${parsed.owner}/${parsed.repo}`,
    };
  }

  return {
    valid: true,
    kind: 'profile',
    normalizedLabel: `@${parsed.owner}`,
  };
}

export const PublicAnalyzerView: React.FC<PublicAnalyzerViewProps> = ({
  initialUrl,
  isAuthenticated,
  recentAnalyses,
  onAnalysisRecorded,
  onOpenInRecruiterAssessment,
  onOpenInApplicantMatcher,
  onSaveToWorkspace,
  onNavigate,
}) => {
  const [targetUrl, setTargetUrl] = useState(initialUrl || '');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    limit: number;
    remaining: number;
    resetAt: string;
  } | null>(null);

  const [resultType, setResultType] = useState<'repository' | 'profile' | null>(null);
  const [analyzedUrl, setAnalyzedUrl] = useState<string>('');
  const [singleRepoReport, setSingleRepoReport] =
    useState<SingleRepositoryInspectionReport | null>(null);
  const [profileReport, setProfileReport] = useState<PublicProfileReport | null>(null);

  const [activeTab, setActiveTab] = useState<AnalysisTab>('overview');
  const [expandedSkill, setExpandedSkill] = useState<string | null>(null);

  const inputClassification = classifyGitHubInput(targetUrl);

  const runPublicAnalysis = async (urlToAnalyze: string, forceRefresh = false) => {
    const trimmed = urlToAnalyze.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a public GitHub profile or repository URL to analyze.');
      return;
    }

    const check = classifyGitHubInput(trimmed);
    if (!check.valid) {
      setErrorMsg(
        check.validationMessage ||
          'Please enter a valid public GitHub profile or repository URL.'
      );
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);
    setWarnings([]);
    setSavedToast(false);
    try {
      const res = await apiFetch('/api/public/analyze', {
        method: 'POST',
        body: JSON.stringify({ targetUrl: trimmed, forceRefresh }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze public GitHub target.');
      }

      setAnalyzedUrl(data.targetUrl || trimmed);
      setWarnings(Array.isArray(data.warnings) ? data.warnings : []);
      if (data.rateLimit) {
        setRateLimitInfo(data.rateLimit);
      }
      if (data.publicAnalyses) {
        onAnalysisRecorded(data.publicAnalyses);
      }

      setActiveTab('overview');
      setExpandedSkill(null);

      if (data.targetType === 'repository' && data.singleRepoReport) {
        setResultType('repository');
        setSingleRepoReport(data.singleRepoReport);
        setProfileReport(null);
      } else if (data.targetType === 'profile' && data.profileReport) {
        setResultType('profile');
        setProfileReport(data.profileReport);
        setSingleRepoReport(null);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not inspect the requested GitHub URL.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    if (initialUrl && initialUrl.trim()) {
      setTargetUrl(initialUrl);
      void runPublicAnalysis(initialUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const handleSaveResultToWorkspace = async () => {
    if (!analyzedUrl) return;
    if (!isAuthenticated) {
      onNavigate('/login');
      return;
    }
    setIsSavingWorkspace(true);
    try {
      await onSaveToWorkspace(analyzedUrl);
      setSavedToast(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save analysis to workspace.');
    } finally {
      setIsSavingWorkspace(false);
    }
  };

  const renderProgressiveSkillList = (skills: SkillAssessmentResult[]) => {
    if (skills.length === 0) {
      return (
        <div className="py-8 text-center text-xs text-muted">
          No supported technologies were detected in the inspected source tree.
        </div>
      );
    }

    return (
      <div className="divide-y-2 divide-ink border-t-2 border-b-2 border-ink">
        {skills.map((skill) => {
          const isExpanded = expandedSkill === skill.skillName;
          const summaryLine =
            skill.positiveSignals[0] ||
            skill.missingOrWeakSignals[0] ||
            'Observed in repository signals.';

          return (
            <div key={skill.skillName} className="py-4 px-2">
              <button
                type="button"
                onClick={() =>
                  setExpandedSkill(isExpanded ? null : skill.skillName)
                }
                className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer bg-transparent border-0 p-0"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-extrabold text-ink">
                      {skill.skillName}
                    </span>
                    <span className={getBandBadgeClass(skill.evidenceBand)}>
                      {skill.evidenceBand}
                    </span>
                    <span className="text-xs text-muted">{skill.category}</span>
                  </div>
                  <p className="text-xs text-muted truncate max-w-2xl">
                    {summaryLine}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0 sm:w-56">
                  <div className="flex-1">
                    <EvidenceMeterBar
                      score={skill.evidenceScore}
                      max={100}
                      tone={getBandTone(skill.evidenceBand)}
                      showValue={false}
                    />
                  </div>
                  <span className="text-xs font-extrabold num text-ink w-14 text-right">
                    {skill.evidenceScore}/100
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-ink shrink-0" aria-hidden="true" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-rule bg-paper-2 p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    <EvidenceMeterBar
                      label="Manifest"
                      score={skill.breakdown.manifestSignal}
                      max={15}
                      tone="muted"
                    />
                    <EvidenceMeterBar
                      label="Source files"
                      score={skill.breakdown.sourceFilesSignal}
                      max={25}
                      tone="teal"
                    />
                    <EvidenceMeterBar
                      label="Commits"
                      score={skill.breakdown.attributedWorkSignal}
                      max={30}
                      tone="teal"
                    />
                    <EvidenceMeterBar
                      label="Multi-repo"
                      score={skill.breakdown.multiRepoConsistency}
                      max={15}
                      tone="muted"
                    />
                    <EvidenceMeterBar
                      label="Recency"
                      score={skill.breakdown.recencyAndContinuity}
                      max={15}
                      tone="amber"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    {skill.positiveSignals.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-extrabold text-ink">
                          Supporting evidence
                        </div>
                        <ul className="space-y-1 text-ink-2 list-none m-0 p-0">
                          {skill.positiveSignals.map((sig, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Check className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{sig}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {skill.missingOrWeakSignals.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="font-extrabold text-ink">
                          Limitations and missing signals
                        </div>
                        <ul className="space-y-1 text-muted list-none m-0 p-0">
                          {skill.missingOrWeakSignals.map((sig, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-ink shrink-0 mt-0.5" aria-hidden="true" />
                              <span>{sig}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {(skill.supportingRepos.length > 0 ||
                    skill.supportingCommits.length > 0) && (
                    <div className="pt-3 border-t border-rule flex flex-wrap items-center gap-4">
                      {skill.supportingRepos.map((sr) => (
                        <a
                          key={sr.fullName}
                          href={sr.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-accent font-medium hover:underline"
                        >
                          <FolderGit2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {sr.repoName} ({sr.matchingFilesCount} files, {sr.attributedCommitsCount} commits)
                          </span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      ))}
                      {skill.supportingCommits.slice(0, 3).map((sc) => (
                        <a
                          key={sc.sha}
                          href={sc.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-ink-2 hover:text-accent hover:underline"
                        >
                          <GitCommit className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                          <span>
                            {sc.shortSha}: {sc.message.slice(0, 42)}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-ink">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-ink">
              Inspect a public GitHub URL
            </h1>
            <p className="text-xs text-muted">
              {isAuthenticated
                ? 'Standalone evidence lookup (does not overwrite your workspace).'
                : 'Read-only GitHub repository and profile verification.'}
              {rateLimitInfo && ` Quota remaining: ${rateLimitInfo.remaining}/${rateLimitInfo.limit}.`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(isAuthenticated ? '/app' : '/')}
            className="wv-btn wv-btn--compact self-start sm:self-center shrink-0"
          >
            {isAuthenticated ? 'Back to workspace' : 'Home'}
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPublicAnalysis(targetUrl);
          }}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label
              htmlFor="public-github-url-input"
              className="font-extrabold text-ink"
            >
              GitHub profile or repository URL
            </label>
            {inputClassification.kind === 'repository' && (
              <span className="wv-badge-accent">
                Repository: {inputClassification.normalizedLabel}
              </span>
            )}
            {inputClassification.kind === 'profile' && (
              <span className="wv-badge-accent">
                Profile: {inputClassification.normalizedLabel}
              </span>
            )}
            {inputClassification.kind === 'invalid' && (
              <span className="wv-badge-amber">
                Invalid GitHub URL format
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="public-github-url-input"
                name="targetUrl"
                type="text"
                value={targetUrl}
                onChange={(e) => {
                  setTargetUrl(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="https://github.com/owner/repository"
                className="wv-input pl-10"
              />
            </div>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="wv-btn wv-btn--primary shrink-0"
            >
              <span>{isAnalyzing ? 'Analyzing…' : 'Analyze URL'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted">
            <span>Examples:</span>
            {[
              { label: 'facebook/react', url: 'https://github.com/facebook/react' },
              { label: 'tailwindlabs/tailwindcss', url: 'https://github.com/tailwindlabs/tailwindcss' },
              { label: 'torvalds', url: 'https://github.com/torvalds' },
            ].map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setTargetUrl(ex.url);
                  void runPublicAnalysis(ex.url);
                }}
                className="px-2.5 py-1 wv-cell text-xs"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 bg-error-paper border-2 border-error flex items-start gap-2.5 text-xs text-ink"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error" aria-hidden="true" />
            <div>{errorMsg}</div>
          </div>
        )}

        {warnings.length > 0 && (
          <div className="p-3.5 bg-warn-paper border-2 border-ink text-xs text-ink space-y-1">
            {warnings.map((w, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {isAnalyzing && (
        <section className="wv-surface p-8 space-y-5">
          <div className="h-5 w-56 bg-paper-2" />
          <div className="h-3 w-80 bg-paper-2" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-4 border-t border-rule">
            <div className="h-14 bg-paper-2 border border-rule" />
            <div className="h-14 bg-paper-2 border border-rule" />
            <div className="h-14 bg-paper-2 border border-rule" />
            <div className="h-14 bg-paper-2 border border-rule" />
          </div>
        </section>
      )}

      {!resultType && !isAnalyzing && (
        <section className="wv-surface p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-ink">
              No URL inspected yet
            </h2>
            <p className="text-xs text-muted">
              Enter a public GitHub profile or repository URL above and click Analyze URL to inspect authorship proof.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink text-xs">
            <div className="p-4 space-y-1.5">
              <div className="font-extrabold text-ink flex items-center gap-1.5">
                <FolderGit2 className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Repository inspection</span>
              </div>
              <p className="text-muted leading-relaxed">
                Scans source paths, manifest declarations, test/CI signals, and commit attribution.
              </p>
            </div>
            <div className="p-4 space-y-1.5">
              <div className="font-extrabold text-ink flex items-center gap-1.5">
                <FileCode2 className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Profile aggregation</span>
              </div>
              <p className="text-muted leading-relaxed">
                Separates original repos from forks across a public developer profile.
              </p>
            </div>
            <div className="p-4 space-y-1.5">
              <div className="font-extrabold text-ink flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Role matching</span>
              </div>
              <p className="text-muted leading-relaxed">
                Sends inspected URLs straight into job readiness or recruiter candidate evaluation.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* SINGLE REPOSITORY OUTPUT */}
      {resultType === 'repository' && singleRepoReport && !isAnalyzing && (
        <section className="wv-surface overflow-hidden">
          <div className="p-6 border-b-2 border-ink space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={
                      singleRepoReport.repository.isFork ? 'wv-badge-amber' : 'wv-badge-accent'
                    }
                  >
                    {singleRepoReport.repository.isFork
                      ? 'Forked repository (isolated)'
                      : 'Original repository'}
                  </span>
                  <span className="text-muted">@{singleRepoReport.ownerLogin}</span>
                  {singleRepoReport.repository.primaryLanguage && (
                    <span className="text-muted">
                      | {singleRepoReport.repository.primaryLanguage}
                    </span>
                  )}
                </div>

                <h2 className="text-xl font-extrabold text-ink">
                  {singleRepoReport.repository.fullName}
                </h2>
                <p className="text-xs text-muted max-w-2xl">
                  {singleRepoReport.repository.description || 'No repository description provided.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={singleRepoReport.repository.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="wv-btn wv-btn--compact no-underline"
                >
                  <span>GitHub source</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  disabled={isSavingWorkspace}
                  onClick={() => void handleSaveResultToWorkspace()}
                  className="wv-btn wv-btn--compact"
                >
                  {savedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isAuthenticated ? 'Save to workspace' : 'Sign in to save'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInRecruiterAssessment(analyzedUrl)}
                  className="wv-btn wv-btn--compact wv-btn--primary"
                >
                  <span>Recruiter assessment</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-rule">
              <AuthorshipAttributionGauge
                ownerCommits={singleRepoReport.ownershipVsAttribution.ownerAttributedCommits}
                totalCommits={singleRepoReport.ownershipVsAttribution.totalCommitsSampled}
                ownerLogin={singleRepoReport.ownerLogin}
                distinctAuthorsCount={singleRepoReport.ownershipVsAttribution.distinctAuthors.length}
              />

              <EngineeringRigorGrid
                hasTests={singleRepoReport.projectStructureSignals.hasTests}
                testFilesCount={singleRepoReport.projectStructureSignals.testFiles.length}
                hasCiCd={singleRepoReport.projectStructureSignals.hasCiCd}
                hasContainer={singleRepoReport.projectStructureSignals.hasContainerConfig}
                hasTypes={singleRepoReport.projectStructureSignals.hasTypeConfig}
                manifestsCount={singleRepoReport.projectStructureSignals.manifestsFound.length}
              />

              {singleRepoReport.skillAssessments.length > 0 && (
                <div className="wv-well p-4">
                  <TechStackDistributionBar
                    items={singleRepoReport.skillAssessments.slice(0, 6).map((s) => ({
                      name: s.skillName,
                      count: s.evidenceScore,
                    }))}
                    title="Detected repository technologies"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="px-6 border-b-2 border-ink flex items-center gap-6 overflow-x-auto bg-paper-2">
            {(
              [
                ['overview', 'Overview and scorecard'],
                ['skills', `Skills (${singleRepoReport.skillAssessments.length})`],
                ['repositories', 'Repository structure'],
                ['contributions', `Commits (${singleRepoReport.repository.commits.length})`],
                ['job-match', 'Job match'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`py-3.5 text-xs border-b-2 whitespace-nowrap cursor-pointer bg-transparent ${
                  activeTab === tabId
                    ? 'border-accent text-accent font-extrabold'
                    : 'border-transparent text-muted font-medium hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-extrabold text-ink">
                        Verified repository skills
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('skills')}
                        className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                      >
                        View all {singleRepoReport.skillAssessments.length} skills
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 border-2 border-ink divide-y sm:divide-y-0 bg-paper-3">
                      {singleRepoReport.skillAssessments.slice(0, 6).map((skill) => {
                        const isStrong = skill.evidenceBand === 'Strong Evidence';
                        return (
                          <div
                            key={skill.skillName}
                            onClick={() => {
                              setActiveTab('skills');
                              setExpandedSkill(skill.skillName);
                            }}
                            className="p-4 border-b border-r border-rule hover:bg-paper-2 cursor-pointer flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-muted">{skill.category}</span>
                              <span className={getBandBadgeClass(skill.evidenceBand)}>
                                {isStrong ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>{skill.evidenceBand}</span>
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="text-sm font-extrabold text-ink truncate">
                                  {skill.skillName}
                                </h4>
                                <p className="text-xs text-muted line-clamp-1 mt-0.5">
                                  {skill.positiveSignals[0] || 'Observed in repository source files.'}
                                </p>
                              </div>
                              <span className="font-extrabold text-sm num text-ink shrink-0">
                                {skill.evidenceScore}/100
                              </span>
                            </div>

                            <div className="pt-2 border-t border-rule flex items-center justify-between text-xs text-muted num">
                              <span>{skill.supportingRepos[0]?.matchingFilesCount || 0} files</span>
                              <span>{skill.supportingCommits.length} commits</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 wv-well p-5 space-y-4">
                    {singleRepoReport.skillAssessments[0] ? (
                      <EvidenceRadarChart
                        signals={singleRepoReport.skillAssessments[0].breakdown}
                        skillName={singleRepoReport.skillAssessments[0].skillName}
                      />
                    ) : (
                      <div className="py-8 text-xs text-muted text-center">
                        No supported skills detected for signal breakdown.
                      </div>
                    )}
                  </div>
                </div>

                <div className="wv-plate p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-plate-ink">
                      Ownership integrity
                    </div>
                    <p className="text-xs text-plate-muted">
                      @{singleRepoReport.ownerLogin} holds{' '}
                      <strong className="wv-plate-figure">
                        {singleRepoReport.ownershipVsAttribution.ownerAttributionRatio}%
                      </strong>{' '}
                      of sampled commits ({singleRepoReport.ownershipVsAttribution.ownerAttributedCommits} of{' '}
                      {singleRepoReport.ownershipVsAttribution.totalCommitsSampled}).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('contributions')}
                    className="wv-btn wv-btn--compact border-plate-rule text-plate-ink hover:bg-plate-2 shrink-0"
                  >
                    Open commit stream ({singleRepoReport.repository.commits.length})
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'skills' && (
              <div className="space-y-3">
                <p className="text-xs text-muted">
                  Select any skill below to inspect its five-part evidence breakdown and supporting commits.
                </p>
                {renderProgressiveSkillList(singleRepoReport.skillAssessments)}
              </div>
            )}

            {activeTab === 'repositories' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs">
                <div className="space-y-3">
                  <h3 className="text-sm font-extrabold text-ink flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-accent" aria-hidden="true" />
                    <span>
                      Meaningful source paths ({singleRepoReport.repository.meaningfulFilePaths.length})
                    </span>
                  </h3>
                  <p className="text-muted">
                    {singleRepoReport.repository.excludedVendorFilesCount} generated lockfiles or vendor artifacts excluded.
                  </p>
                  <div className="p-4 wv-well space-y-1.5 max-h-72 overflow-y-auto text-ink-2">
                    {singleRepoReport.repository.meaningfulFilePaths.map((fp) => (
                      <div key={fp} className="truncate">
                        {fp}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-ink">
                      Dependency manifests
                    </h3>
                    <p className="text-muted mt-1">
                      {singleRepoReport.projectStructureSignals.manifestsFound.length > 0
                        ? singleRepoReport.projectStructureSignals.manifestsFound.join(', ')
                        : 'No root dependency manifests detected.'}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-rule">
                    <h3 className="text-sm font-extrabold text-ink">
                      Testing and automation
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-muted list-none m-0 p-0">
                      <li>
                        Test files:{' '}
                        {singleRepoReport.projectStructureSignals.hasTests
                          ? `${singleRepoReport.projectStructureSignals.testFiles.length} detected`
                          : 'None detected'}
                      </li>
                      <li>
                        CI/CD workflow:{' '}
                        {singleRepoReport.projectStructureSignals.hasCiCd ? 'Present' : 'Not detected'}
                      </li>
                      <li>
                        Container config:{' '}
                        {singleRepoReport.projectStructureSignals.hasContainerConfig
                          ? 'Dockerfile or Compose present'
                          : 'Not detected'}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'contributions' && (
              <div className="divide-y divide-rule border-t border-b border-rule text-xs">
                {singleRepoReport.repository.commits.length === 0 ? (
                  <div className="py-6 text-muted">No commits sampled for this repository.</div>
                ) : (
                  singleRepoReport.repository.commits.map((c) => (
                    <div
                      key={c.sha}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <a
                            href={c.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-extrabold text-accent hover:underline"
                          >
                            {c.sha.slice(0, 7)}
                          </a>
                          <span className="font-medium text-ink">{c.message}</span>
                        </div>
                        <div className="text-xs text-muted num">
                          {c.workCategory} | +{c.additions}/-{c.deletions} lines | {c.date.slice(0, 10)}
                        </div>
                      </div>

                      <span
                        className={
                          c.isCandidateAttributed ? 'wv-badge-accent' : 'wv-badge-amber'
                        }
                      >
                        {c.isCandidateAttributed
                          ? `Attributed @${singleRepoReport.ownerLogin}`
                          : `External (${c.authorLogin})`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'job-match' && (
              <div className="py-4 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="wv-well p-5 space-y-3">
                  <Briefcase className="w-5 h-5 text-accent" aria-hidden="true" />
                  <h3 className="text-base font-extrabold text-ink">
                    Applicant role readiness
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Compare this repository against job descriptions to inspect supported skills and gaps.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenInApplicantMatcher(analyzedUrl)}
                    className="wv-btn wv-btn--compact wv-btn--primary"
                  >
                    <span>Compare with job description</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="wv-well p-5 space-y-3">
                  <ClipboardCheck className="w-5 h-5 text-ink" aria-hidden="true" />
                  <h3 className="text-base font-extrabold text-ink">
                    Recruiter candidate assessment
                  </h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Score against job criteria and generate commit-grounded interview questions.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenInRecruiterAssessment(analyzedUrl)}
                    className="wv-btn wv-btn--compact"
                  >
                    <span>Open recruiter assessment</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* PROFILE ANALYSIS OUTPUT */}
      {resultType === 'profile' && profileReport && !isAnalyzing && (
        <section className="wv-surface overflow-hidden">
          <div className="p-6 border-b-2 border-ink space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {profileReport.avatarUrl ? (
                  <img
                    src={profileReport.avatarUrl}
                    alt={profileReport.displayName}
                    className="w-12 h-12 border-2 border-ink object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 bg-plate text-plate-ink border-2 border-ink flex items-center justify-center font-extrabold text-base">
                    {profileReport.username.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-extrabold text-ink">
                      {profileReport.displayName}
                    </h2>
                    <span className="text-xs text-muted">@{profileReport.username}</span>
                  </div>
                  <p className="text-xs text-muted mt-0.5 max-w-2xl">
                    {profileReport.bio || 'Public GitHub developer profile'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSavingWorkspace}
                  onClick={() => void handleSaveResultToWorkspace()}
                  className="wv-btn wv-btn--compact"
                >
                  {savedToast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                      <span>Saved to workspace</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isAuthenticated ? 'Save to workspace' : 'Sign in to save'}</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInApplicantMatcher(analyzedUrl)}
                  className="wv-btn wv-btn--compact"
                >
                  Compare with job description
                </button>
                <button
                  type="button"
                  onClick={() => onOpenInRecruiterAssessment(analyzedUrl)}
                  className="wv-btn wv-btn--compact wv-btn--primary"
                >
                  <span>Evaluate as candidate</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-5 pt-4 border-t border-rule">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-5 wv-well p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-ink">Repository originality</span>
                    <span className="font-extrabold text-accent num">
                      {profileReport.normalizedRepositories.filter((r) => !r.isFork).length} original /{' '}
                      {profileReport.normalizedRepositories.filter((r) => r.isFork).length} forks
                    </span>
                  </div>
                  <div className="w-full h-3.5 border-2 border-ink bg-paper-3 overflow-hidden flex">
                    <div
                      title="Original repositories"
                      style={{
                        width: `${
                          profileReport.normalizedRepositories.length > 0
                            ? (profileReport.normalizedRepositories.filter((r) => !r.isFork).length /
                                profileReport.normalizedRepositories.length) *
                              100
                            : 100
                        }%`,
                      }}
                      className="bg-accent h-full"
                    />
                    <div
                      title="Forked repositories"
                      style={{
                        width: `${
                          profileReport.normalizedRepositories.length > 0
                            ? (profileReport.normalizedRepositories.filter((r) => r.isFork).length /
                                profileReport.normalizedRepositories.length) *
                              100
                            : 0
                        }%`,
                      }}
                      className="bg-accent-2 border-l border-ink h-full"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>
                      Original ({profileReport.normalizedRepositories.filter((r) => !r.isFork).length})
                    </span>
                    <span>
                      Isolated forks ({profileReport.normalizedRepositories.filter((r) => r.isFork).length})
                    </span>
                  </div>
                </div>

                {(() => {
                  const total = profileReport.skillAssessments.length;
                  const verified = profileReport.skillAssessments.filter(
                    (s) =>
                      s.evidenceBand === 'Strong Evidence' ||
                      s.evidenceBand === 'Moderate Evidence'
                  ).length;
                  const developing = profileReport.skillAssessments.filter(
                    (s) => s.evidenceBand === 'Weak Evidence'
                  ).length;
                  const avgScore =
                    total > 0
                      ? Math.round(
                          profileReport.skillAssessments.reduce(
                            (acc, s) => acc + s.evidenceScore,
                            0
                          ) / total
                        )
                      : 0;

                  return (
                    <div className="lg:col-span-3 wv-well p-4 flex items-center justify-between gap-3">
                      <MatchScoreRing
                        score={verified > 0 ? Math.round((verified / total) * 100) : avgScore}
                        size={76}
                        label={verified > 0 ? 'Verified' : 'Avg score'}
                      />
                      <div className="space-y-1 text-xs">
                        <div className="font-extrabold text-ink">
                          {verified > 0 ? 'Verified skills' : 'Skill evidence'}
                        </div>
                        <div className="text-sm font-extrabold num text-ink">
                          {verified > 0 ? `${verified} / ${total}` : `0 / ${total}`}
                        </div>
                        <div className="text-xs text-muted">
                          {verified > 0
                            ? 'Strong or moderate'
                            : developing > 0
                            ? `${developing} developing (<50 pts)`
                            : 'Needs authored commits'}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="lg:col-span-4 wv-plate p-4 flex flex-col justify-between gap-2">
                  <div className="text-xs font-extrabold text-plate-ink">
                    Best-fit engineering role
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-plate-ink">
                      {profileReport.roleRecommendations[0]?.roleTitle || 'Full-Stack Developer'}
                    </h3>
                    <p className="text-xs text-plate-muted line-clamp-1 mt-0.5">
                      {profileReport.roleRecommendations[0]?.whyRecommended || 'Multi-technology portfolio.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-plate-rule">
                    <span className="wv-plate-figure">
                      {profileReport.roleRecommendations[0]?.alignmentScore || 80}% alignment
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('job-match')}
                      className="text-xs text-plate-ink hover:underline font-extrabold cursor-pointer bg-transparent border-0 p-0"
                    >
                      Compare roles
                    </button>
                  </div>
                </div>
              </div>

              {profileReport.skillAssessments.length > 0 && (
                <div className="wv-well p-4">
                  <TechStackDistributionBar
                    items={profileReport.skillAssessments.slice(0, 7).map((s) => ({
                      name: s.skillName,
                      count: s.evidenceScore,
                    }))}
                    title="Profile technology distribution"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="px-6 border-b-2 border-ink flex items-center gap-6 overflow-x-auto bg-paper-2">
            {(
              [
                ['overview', 'Overview and scorecard'],
                ['skills', `Skills (${profileReport.skillAssessments.length})`],
                [
                  'repositories',
                  `Repositories (${profileReport.normalizedRepositories.length})`,
                ],
                ['contributions', 'Contributions'],
                ['job-match', 'Job match'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveTab(tabId)}
                className={`py-3.5 text-xs border-b-2 whitespace-nowrap cursor-pointer bg-transparent ${
                  activeTab === tabId
                    ? 'border-accent text-accent font-extrabold'
                    : 'border-transparent text-muted font-medium hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      Skill evidence portfolio
                    </h3>
                    <p className="text-xs text-muted">
                      Evaluated across {profileReport.normalizedRepositories.filter((r) => !r.isFork).length} original repositories
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('skills')}
                    className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
                  >
                    View all {profileReport.skillAssessments.length} skills
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-2 border-ink bg-paper-3">
                  {profileReport.skillAssessments.slice(0, 6).map((skill) => {
                    const isStrong = skill.evidenceBand === 'Strong Evidence';
                    return (
                      <div
                        key={skill.skillName}
                        onClick={() => {
                          setActiveTab('skills');
                          setExpandedSkill(skill.skillName);
                        }}
                        className="p-4 border-b border-r border-rule hover:bg-paper-2 cursor-pointer flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-muted">{skill.category}</span>
                          <span className={getBandBadgeClass(skill.evidenceBand)}>
                            {isStrong ? (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{skill.evidenceBand}</span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="text-sm font-extrabold text-ink truncate">
                              {skill.skillName}
                            </h4>
                            <p className="text-xs text-muted line-clamp-1 mt-0.5">
                              {skill.positiveSignals[0] || 'Observed in public repository files.'}
                            </p>
                          </div>
                          <span className="font-extrabold text-sm num text-ink shrink-0">
                            {skill.evidenceScore}/100
                          </span>
                        </div>

                        <div className="pt-2 border-t border-rule flex items-center justify-between text-xs text-muted num">
                          <span>{skill.supportingRepos.length} supporting repos</span>
                          <span>{skill.supportingCommits.length} commits</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'skills' && (
              <div>{renderProgressiveSkillList(profileReport.skillAssessments)}</div>
            )}

            {activeTab === 'repositories' && (
              <div className="divide-y divide-rule border-t border-b border-rule text-xs">
                {profileReport.normalizedRepositories.length === 0 ? (
                  <div className="py-6 text-muted">
                    No public repositories found on GitHub.
                  </div>
                ) : (
                  profileReport.normalizedRepositories.map((repo) => (
                    <div
                      key={repo.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-extrabold text-sm text-ink">{repo.name}</span>
                          <span className={repo.isFork ? 'wv-badge-amber' : 'wv-badge-accent'}>
                            {repo.isFork ? 'Fork isolated' : 'Original'}
                          </span>
                          {repo.primaryLanguage && (
                            <span className="text-muted">{repo.primaryLanguage}</span>
                          )}
                        </div>
                        <p className="text-muted">
                          {repo.description || 'No description provided.'}
                        </p>
                        <div className="text-xs text-muted num">
                          Attributed commits: {repo.commits.filter((c) => c.isCandidateAttributed).length}/
                          {repo.commits.length} | Meaningful files: {repo.meaningfulFilePaths.length}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const repoUrl = `https://github.com/${profileReport.username}/${repo.name}`;
                          setTargetUrl(repoUrl);
                          void runPublicAnalysis(repoUrl);
                        }}
                        className="wv-btn wv-btn--compact shrink-0 self-start sm:self-center"
                      >
                        Inspect repo
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'contributions' && (
              <div className="divide-y divide-rule border-t border-b border-rule text-xs">
                {profileReport.normalizedRepositories.flatMap((r) =>
                  r.commits.map((c) => ({ ...c, repoName: r.name }))
                ).length === 0 ? (
                  <div className="py-6 text-muted">
                    No sampled commits available across public repositories.
                  </div>
                ) : (
                  profileReport.normalizedRepositories
                    .flatMap((r) => r.commits.map((c) => ({ ...c, repoName: r.name })))
                    .slice(0, 20)
                    .map((c) => (
                      <div
                        key={`${c.repoName}_${c.sha}`}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                          <a
                            href={c.htmlUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="font-extrabold text-accent hover:underline"
                          >
                            {c.sha.slice(0, 7)}
                          </a>
                          <span className="text-muted">{c.repoName}</span>
                          <span className="text-ink font-medium truncate max-w-lg">
                            {c.message}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 ${
                            c.isCandidateAttributed ? 'wv-badge-accent' : 'wv-badge-amber'
                          }`}
                        >
                          {c.isCandidateAttributed
                            ? `Attributed (@${c.authorLogin})`
                            : `External (@${c.authorLogin})`}
                        </span>
                      </div>
                    ))
                )}
              </div>
            )}

            {activeTab === 'job-match' && (
              <div className="space-y-6">
                {profileReport.roleRecommendations.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-extrabold text-ink">
                      Recommended role categories
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink bg-paper-3">
                      {profileReport.roleRecommendations.slice(0, 2).map((role) => (
                        <div key={role.roleId} className="p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-extrabold text-ink">
                              {role.roleTitle}
                            </span>
                            <span className="font-extrabold text-accent num">
                              {role.alignmentScore}% fit
                            </span>
                          </div>
                          <p className="text-xs text-muted">{role.whyRecommended}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onOpenInApplicantMatcher(analyzedUrl)}
                    className="wv-btn wv-btn--compact wv-btn--primary"
                  >
                    <span>Compare with job description</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenInRecruiterAssessment(analyzedUrl)}
                    className="wv-btn wv-btn--compact"
                  >
                    <span>Open recruiter assessment</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {recentAnalyses.length > 0 && (
        <section className="pt-2 space-y-3">
          <div className="text-xs font-extrabold text-ink">
            Recent session inspections
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink bg-paper-3">
            {recentAnalyses.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-ink truncate">
                    {item.summaryTitle}
                  </div>
                  <div className="text-xs text-muted truncate">
                    {item.topSkills.map((t) => t.skillName).join(', ') || 'Analyzed'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTargetUrl(item.targetUrl);
                    void runPublicAnalysis(item.targetUrl);
                  }}
                  className="wv-btn wv-btn--compact shrink-0"
                >
                  Reload
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
