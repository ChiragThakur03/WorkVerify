import React, { useState, useEffect } from 'react';
import {
  Briefcase,
  Compass,
  Plus,
  Trash2,
  Upload,
  Check,
  AlertTriangle,
  SlidersHorizontal,
  X,
  Play,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  UserProfileData,
  ExtractedJobDescription,
  JobDescriptionMatchReport,
  RoleRecommendationItem,
  SupportedSkillCatalogItem,
  ApplicationGuidanceClassification,
} from '../types/workverify';
import { apiFetch } from '../lib/apiClient';
import {
  MatchScoreRing,
  EvidenceMeterBar,
  EmptyInspectionIllustration,
  RequirementCoverageDonut,
  TechStackDistributionBar,
} from './VisualAssets';

interface JobMatchingViewProps {
  user: UserProfileData | null;
  jobDescriptions: ExtractedJobDescription[];
  supportedCatalog: SupportedSkillCatalogItem[];
  initialTargetUrl?: string;
  onAddJobDescription: (rawText: string, title?: string) => Promise<void>;
  onUpdateJobDescription: (
    id: string,
    payload: {
      title?: string;
      requiredSkills?: string[];
      preferredSkills?: string[];
      rawText?: string;
    }
  ) => Promise<void>;
  onDeleteJobDescription: (id: string) => Promise<void>;
}

function getGuidanceTone(classification: ApplicationGuidanceClassification): string {
  switch (classification) {
    case 'Strong Evidence Match':
      return 'bg-[var(--color-success-paper)] text-[var(--color-success)] border-[var(--color-success)]';
    case 'Partial Evidence Match':
      return 'bg-[var(--color-paper-2)] text-[var(--color-accent)] border-[var(--color-accent)]';
    case 'Significant Evidence Gaps':
      return 'bg-[var(--color-warn-paper)] text-[var(--color-ink)] border-[var(--color-ink)]';
    default:
      return 'bg-[var(--color-paper-2)] text-[var(--color-muted)] border-[var(--color-rule)]';
  }
}

export const JobMatchingView: React.FC<JobMatchingViewProps> = ({
  user,
  jobDescriptions,
  supportedCatalog,
  initialTargetUrl,
  onAddJobDescription,
  onUpdateJobDescription,
  onDeleteJobDescription,
}) => {
  const hasConnectedWorkspaceRepos = Boolean(
    user && user.githubConnected && user.normalizedRepositories.length > 0
  );

  const [activeMode, setActiveMode] = useState<'readiness' | 'roles'>('readiness');
  const [targetUrl, setTargetUrl] = useState(
    initialTargetUrl || (user?.githubUsername ? `https://github.com/${user.githubUsername}` : '')
  );

  const [localJds, setLocalJds] = useState<Array<{ rawText: string; title?: string }>>([
    {
      title: 'Full-Stack Product Engineer',
      rawText:
        'Required Qualifications:\n- Strong proficiency in TypeScript and React\n- Experience building backend services with Node.js\n- Familiarity with SQL / PostgreSQL or automated testing\n\nPreferred Qualifications:\n- Experience with Docker & CI/CD or Python',
    },
  ]);
  const [evaluatedReports, setEvaluatedReports] = useState<JobDescriptionMatchReport[]>([]);
  const [evaluatedRoles, setEvaluatedRoles] = useState<RoleRecommendationItem[]>([]);
  const [evaluatedUsername, setEvaluatedUsername] = useState<string>('');
  const [isEvaluatingUrl, setIsEvaluatingUrl] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const [selectedJdId, setSelectedJdId] = useState<string>(
    user?.jobMatchReports?.[0]?.jobDescription.id || jobDescriptions[0]?.id || ''
  );

  const [showAddForm, setShowAddForm] = useState(false);
  const [newJdTitle, setNewJdTitle] = useState('');
  const [newJdText, setNewJdText] = useState('');
  const [isSavingJd, setIsSavingJd] = useState(false);

  const [showEditRequirements, setShowEditRequirements] = useState(false);
  const [showFullRequirementTable, setShowFullRequirementTable] = useState(false);
  const [skillToAddReq, setSkillToAddReq] = useState('');
  const [skillToAddPref, setSkillToAddPref] = useState('');

  const usingLiveUrlEvaluation = evaluatedReports.length > 0 || !hasConnectedWorkspaceRepos;
  const reports: JobDescriptionMatchReport[] =
    evaluatedReports.length > 0
      ? evaluatedReports
      : hasConnectedWorkspaceRepos
      ? user?.jobMatchReports || []
      : [];
  const roleRecommendations: RoleRecommendationItem[] =
    evaluatedRoles.length > 0
      ? evaluatedRoles
      : hasConnectedWorkspaceRepos
      ? user?.roleRecommendations || []
      : [];

  const activeReport: JobDescriptionMatchReport | undefined =
    reports.find((r) => r.jobDescription.id === selectedJdId) || reports[0];

  const runLiveUrlApplicantEvaluation = async (
    urlToUse?: string,
    jdsToUse?: Array<{ rawText: string; title?: string }>
  ) => {
    const cleanUrl = (urlToUse ?? targetUrl).trim();
    if (!cleanUrl) {
      setEvalError('Please enter a public GitHub profile or repository URL.');
      return;
    }
    setIsEvaluatingUrl(true);
    setEvalError(null);
    try {
      const jdPayload = jdsToUse ?? localJds;
      const res = await apiFetch('/api/applicant/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          targetUrl: cleanUrl,
          jobDescriptions: jdPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to evaluate GitHub URL against job descriptions.');
      }
      setEvaluatedReports(data.jobMatchReports || []);
      setEvaluatedRoles(data.roleRecommendations || []);
      setEvaluatedUsername(data.candidateOverview?.username || data.username || cleanUrl);
      if (data.jobMatchReports?.[0]?.jobDescription?.id) {
        setSelectedJdId(data.jobMatchReports[0].jobDescription.id);
      }
    } catch (err: any) {
      setEvalError(err.message || 'Applicant evaluation failed.');
    } finally {
      setIsEvaluatingUrl(false);
    }
  };

  useEffect(() => {
    if (initialTargetUrl && initialTargetUrl.trim()) {
      setTargetUrl(initialTargetUrl);
      void runLiveUrlApplicantEvaluation(initialTargetUrl, localJds);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTargetUrl]);

  const handleUploadJdFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setNewJdText(content);
      if (!newJdTitle.trim()) {
        setNewJdTitle(file.name.replace(/\.(txt|md|json)$/i, '').replace(/[-_]/g, ' '));
      }
    } catch {
      // Ignore file error
    }
  };

  const handleCreateJd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJdText.trim()) return;
    setIsSavingJd(true);
    try {
      if (hasConnectedWorkspaceRepos && evaluatedReports.length === 0) {
        await onAddJobDescription(newJdText, newJdTitle.trim() || undefined);
      } else {
        const nextLocalJds = [
          ...localJds,
          { rawText: newJdText.trim(), title: newJdTitle.trim() || undefined },
        ];
        setLocalJds(nextLocalJds);
        if (targetUrl.trim()) {
          await runLiveUrlApplicantEvaluation(targetUrl, nextLocalJds);
        }
      }
      setNewJdTitle('');
      setNewJdText('');
      setShowAddForm(false);
    } finally {
      setIsSavingJd(false);
    }
  };

  const updateLocalOrSavedJdSkills = async (nextReq: string[], nextPref: string[]) => {
    if (!activeReport) return;
    if (hasConnectedWorkspaceRepos && evaluatedReports.length === 0) {
      await onUpdateJobDescription(activeReport.jobDescription.id, {
        requiredSkills: nextReq,
        preferredSkills: nextPref,
      });
    } else if (targetUrl.trim()) {
      const syntheticRawText = `Required Qualifications:\n${nextReq
        .map((s) => `- ${s}`)
        .join('\n')}\n\nPreferred Qualifications:\n${nextPref
        .map((s) => `- ${s}`)
        .join('\n')}`;
      const updatedLocalJds = localJds.map((item, idx) =>
        idx === 0 || item.title === activeReport.jobDescription.title
          ? { title: activeReport.jobDescription.title, rawText: syntheticRawText }
          : item
      );
      setLocalJds(updatedLocalJds);
      await runLiveUrlApplicantEvaluation(targetUrl, updatedLocalJds);
    }
  };

  const handleAddRequiredSkillToActive = async () => {
    if (!activeReport || !skillToAddReq) return;
    const currentReq = activeReport.jobDescription.requiredSkills;
    if (currentReq.includes(skillToAddReq)) return;
    const nextReq = [...currentReq, skillToAddReq];
    const nextPref = activeReport.jobDescription.preferredSkills.filter(
      (p) => p !== skillToAddReq
    );
    setSkillToAddReq('');
    await updateLocalOrSavedJdSkills(nextReq, nextPref);
  };

  const handleRemoveRequiredSkillFromActive = async (skill: string) => {
    if (!activeReport) return;
    const nextReq = activeReport.jobDescription.requiredSkills.filter((s) => s !== skill);
    const currentPref = activeReport.jobDescription.preferredSkills;
    await updateLocalOrSavedJdSkills(nextReq, currentPref);
  };

  const handleAddPreferredSkillToActive = async () => {
    if (!activeReport || !skillToAddPref) return;
    const currentPref = activeReport.jobDescription.preferredSkills;
    const currentReq = activeReport.jobDescription.requiredSkills;
    if (currentPref.includes(skillToAddPref) || currentReq.includes(skillToAddPref)) return;
    setSkillToAddPref('');
    await updateLocalOrSavedJdSkills(currentReq, [...currentPref, skillToAddPref]);
  };

  const handleRemovePreferredSkillFromActive = async (skill: string) => {
    if (!activeReport) return;
    const nextPref = activeReport.jobDescription.preferredSkills.filter((s) => s !== skill);
    const currentReq = activeReport.jobDescription.requiredSkills;
    await updateLocalOrSavedJdSkills(currentReq, nextPref);
  };

  const resolvedUsername = (evaluatedUsername || user?.githubUsername || '')
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^@/, '');

  return (
    <div className="space-y-8">
      {/* Header & Target GitHub Input */}
      <section className="wv-surface p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
              <span className="wv-badge-ink">Applicant Match</span>
              {resolvedUsername && <span>@{resolvedUsername}</span>}
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)]">
              Compare GitHub Evidence Against Job Descriptions
            </h1>
          </div>

          <div className="inline-flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setActiveMode('readiness')}
              className={`wv-cell px-3.5 py-2 text-xs inline-flex items-center gap-1.5 ${
                activeMode === 'readiness' ? 'wv-cell--active' : ''
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">Job Readiness ({reports.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('roles')}
              className={`wv-cell px-3.5 py-2 text-xs inline-flex items-center gap-1.5 ${
                activeMode === 'roles' ? 'wv-cell--active' : ''
              }`}
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="tabular-nums">
                Best-Matching Roles ({roleRecommendations.length})
              </span>
            </button>
          </div>
        </div>

        {/* Target URL Input Bar */}
        <div className="pt-4 border-t-2 border-[var(--color-rule)] flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1 min-w-0">
            <label
              htmlFor="applicant-github-url"
              className="block text-xs font-medium text-[var(--color-muted)] mb-1.5"
            >
              GitHub Profile or Repository URL to Evaluate
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--color-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="applicant-github-url"
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://github.com/username or https://github.com/owner/repository"
                className="wv-input"
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
          </div>
          <button
            type="button"
            disabled={isEvaluatingUrl}
            onClick={() => void runLiveUrlApplicantEvaluation()}
            className="wv-btn wv-btn--primary shrink-0"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isEvaluatingUrl
                ? 'Analyzing GitHub Evidence…'
                : 'Evaluate Against Job Descriptions'}
            </span>
          </button>
        </div>

        {evalError && (
          <div
            role="alert"
            className="p-3.5 bg-[var(--color-error-paper)] border-2 border-[var(--color-error)] text-xs text-[var(--color-error)] flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{evalError}</span>
          </div>
        )}
      </section>

      {/* Best-Matching Roles View */}
      {activeMode === 'roles' ? (
        <section className="wv-surface p-6 space-y-6">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--color-ink)]">
              Recommended Engineering Role Categories
            </h2>
            <p className="text-xs text-[var(--color-muted)] mt-0.5">
              Ranked by verified source files and attributed commits across original repositories.
            </p>
          </div>

          {roleRecommendations.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <EmptyInspectionIllustration />
              <p className="text-xs text-[var(--color-muted)]">
                Enter a GitHub profile or repository URL above and click{' '}
                <strong className="text-[var(--color-ink)]">
                  Evaluate Against Job Descriptions
                </strong>{' '}
                to discover suitable roles.
              </p>
            </div>
          ) : (
            <div className="divide-y-2 divide-[var(--color-rule)]">
              {roleRecommendations.map((role: RoleRecommendationItem, idx: number) => (
                <div
                  key={role.roleId}
                  className="py-6 first:pt-2 last:pb-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <div className="lg:col-span-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="wv-badge-ink tabular-nums">#{idx + 1}</span>
                      <span
                        className={
                          role.fitClassification === 'Strong Fit'
                            ? 'font-extrabold text-[var(--color-success)]'
                            : role.fitClassification === 'Moderate Fit'
                            ? 'font-semibold text-[var(--color-accent)]'
                            : 'font-semibold text-[var(--color-muted)]'
                        }
                      >
                        {role.fitClassification}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[var(--color-ink)]">
                      {role.roleTitle}
                    </h3>
                    <div className="pt-1 max-w-[220px]">
                      <EvidenceMeterBar
                        label="Role Fit"
                        score={role.alignmentScore}
                        max={100}
                        tone={
                          role.fitClassification === 'Strong Fit'
                            ? 'teal'
                            : role.fitClassification === 'Moderate Fit'
                            ? 'muted'
                            : 'amber'
                        }
                      />
                    </div>
                  </div>

                  <div className="lg:col-span-8 space-y-4 text-xs">
                    <p className="text-[var(--color-ink-2)] leading-relaxed">
                      {role.whyRecommended}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--color-rule)]">
                      <div>
                        <div className="font-semibold text-[var(--color-success)] mb-1.5">
                          Supported Skills
                        </div>
                        <ul className="space-y-1 text-[var(--color-ink-2)]">
                          {role.wellSupportedRequirements.map((w) => (
                            <li key={w} className="flex items-center gap-1.5">
                              <Check
                                className="w-3.5 h-3.5 text-[var(--color-success)] shrink-0"
                                aria-hidden="true"
                              />
                              <span>{w}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <div className="font-semibold text-[var(--color-ink)] mb-1.5">
                          Important Gaps &amp; Next Action
                        </div>
                        {role.importantGaps.length > 0 ? (
                          <ul className="space-y-1 text-[var(--color-muted)]">
                            {role.importantGaps.map((g) => (
                              <li key={g} className="flex items-start gap-1.5">
                                <AlertTriangle
                                  className="w-3.5 h-3.5 text-[var(--color-ink)] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{g}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-[var(--color-success)]">
                            All core skills for this role category are supported.
                          </div>
                        )}
                        {role.readinessImprovements[0] && (
                          <p className="mt-2 text-[var(--color-ink)] bg-[var(--color-warn-paper)] border border-[var(--color-rule)] px-3 py-2">
                            {role.readinessImprovements[0]}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="space-y-6">
          {/* Job Description Selector & Add JD Form */}
          <section className="wv-surface p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[var(--color-ink)]">
                  Compared Job Descriptions
                </h2>
                <p className="text-xs text-[var(--color-muted)]">
                  Select a job description to inspect your match score, supported skills, and gaps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="wv-btn wv-btn--compact shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showAddForm ? 'Close JD Form' : 'Add Job Description'}</span>
              </button>
            </div>

            {showAddForm && (
              <form onSubmit={handleCreateJd} className="wv-well p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[var(--color-ink)]">
                    New Job Description
                  </div>
                  <label className="text-xs font-semibold text-[var(--color-accent)] hover:underline cursor-pointer inline-flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload File (.txt / .md)</span>
                    <input
                      type="file"
                      accept=".txt,.md,.json"
                      onChange={handleUploadJdFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="applicant-new-jd-title"
                    className="block text-xs font-medium text-[var(--color-muted)] mb-1"
                  >
                    Job Title (Optional)
                  </label>
                  <input
                    id="applicant-new-jd-title"
                    type="text"
                    value={newJdTitle}
                    onChange={(e) => setNewJdTitle(e.target.value)}
                    placeholder="e.g., Full-Stack Platform Engineer"
                    className="wv-input wv-input--compact"
                  />
                </div>

                <div>
                  <label
                    htmlFor="applicant-new-jd-text"
                    className="block text-xs font-medium text-[var(--color-muted)] mb-1"
                  >
                    Job Description Text
                  </label>
                  <textarea
                    id="applicant-new-jd-text"
                    rows={4}
                    value={newJdText}
                    onChange={(e) => setNewJdText(e.target.value)}
                    placeholder="Paste required qualifications, preferred skills, and responsibilities…"
                    className="wv-input p-3 text-xs"
                    style={{ minHeight: '96px' }}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="wv-btn wv-btn--compact"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingJd || !newJdText.trim()}
                    className="wv-btn wv-btn--primary wv-btn--compact"
                  >
                    {isSavingJd ? 'Comparing…' : 'Extract & Compare'}
                  </button>
                </div>
              </form>
            )}

            {reports.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <EmptyInspectionIllustration />
                <p className="text-xs text-[var(--color-muted)] max-w-md mx-auto">
                  Enter your public GitHub URL above and click{' '}
                  <strong className="text-[var(--color-ink)]">
                    Evaluate Against Job Descriptions
                  </strong>{' '}
                  to generate your readiness report.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {reports.map((rep, index) => {
                  const isSelected = activeReport?.jobDescription.id === rep.jobDescription.id;
                  return (
                    <button
                      type="button"
                      key={rep.jobDescription.id}
                      onClick={() => setSelectedJdId(rep.jobDescription.id)}
                      className={`wv-cell p-4 text-left flex flex-col justify-between space-y-3 ${
                        isSelected ? 'wv-cell--active' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div>
                          <div
                            className={`text-xs font-medium tabular-nums ${
                              isSelected
                                ? 'text-[var(--color-plate-muted)]'
                                : 'text-[var(--color-muted)]'
                            }`}
                          >
                            Rank #{index + 1} / {rep.jobDescription.roleCategory}
                          </div>
                          <h3
                            className={`text-sm font-extrabold mt-0.5 ${
                              isSelected
                                ? 'text-[var(--color-plate-ink)]'
                                : 'text-[var(--color-ink)]'
                            }`}
                          >
                            {rep.jobDescription.title}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-base font-extrabold tabular-nums ${
                              isSelected
                                ? 'text-[var(--color-accent-2)]'
                                : 'text-[var(--color-accent)]'
                            }`}
                          >
                            {rep.matchScore}%
                          </span>
                          {reports.length > 1 && !usingLiveUrlEvaluation && (
                            <span
                              role="button"
                              tabIndex={0}
                              aria-label={`Delete ${rep.jobDescription.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                void onDeleteJobDescription(rep.jobDescription.id);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  void onDeleteJobDescription(rep.jobDescription.id);
                                }
                              }}
                              className={`p-1 ${
                                isSelected
                                  ? 'text-[var(--color-plate-muted)] hover:text-[var(--color-plate-ink)]'
                                  : 'text-[var(--color-muted)] hover:text-[var(--color-error)]'
                              }`}
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      </div>

                      <div
                        className={`flex items-center justify-between text-xs pt-2 border-t w-full ${
                          isSelected
                            ? 'border-[var(--color-plate-rule)] text-[var(--color-plate-muted)]'
                            : 'border-[var(--color-rule)] text-[var(--color-muted)]'
                        }`}
                      >
                        <span>{rep.guidanceClassification}</span>
                        <span className="tabular-nums">
                          {
                            rep.strongestMatchingAreas.filter(
                              (r) => r.requirementType === 'Required'
                            ).length
                          }
                          /{rep.jobDescription.requiredSkills.length} required supported
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Job Description Visual Comparison & Prioritized Findings */}
          {activeReport && (
            <section className="wv-surface p-6 space-y-8">
              {/* Top Visual Match Header + Best-Matching Role Highlight */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b-2 border-[var(--color-rule)]">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs">
                    <span
                      className={`px-2.5 py-0.5 font-semibold border-2 ${getGuidanceTone(
                        activeReport.guidanceClassification
                      )}`}
                    >
                      {activeReport.guidanceClassification}
                    </span>
                    {roleRecommendations[0] && (
                      <span className="text-[var(--color-muted)]">
                        Best-Matching Role:{' '}
                        <strong className="text-[var(--color-ink)] tabular-nums">
                          {roleRecommendations[0].roleTitle} (
                          {roleRecommendations[0].alignmentScore}%)
                        </strong>
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-extrabold text-[var(--color-ink)]">
                    {activeReport.jobDescription.title}
                  </h2>
                  <p className="text-xs text-[var(--color-ink-2)] leading-relaxed">
                    {activeReport.guidanceExplanation}
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowEditRequirements(!showEditRequirements)}
                      className="text-xs font-semibold text-[var(--color-accent)] hover:underline inline-flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {showEditRequirements
                          ? 'Hide Skill Editor'
                          : 'Customize Extracted Required & Preferred Skills'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Signage Score Plate + Coverage Bar + Sub-scores */}
                <div className="wv-well p-4 flex flex-col sm:flex-row items-center gap-6 shrink-0">
                  <div className="flex items-center gap-5">
                    <MatchScoreRing score={activeReport.matchScore} label="JD Match" />
                    <div className="w-36">
                      <RequirementCoverageDonut
                        strongCount={activeReport.strongestMatchingAreas.length}
                        partialCount={activeReport.partialMatches.length}
                        missingCount={activeReport.gapsToAddress.length}
                        title="Met"
                        showLegend={false}
                      />
                    </div>
                  </div>
                  <div className="space-y-2 w-44 text-xs">
                    <EvidenceMeterBar
                      label="Required Skills"
                      score={activeReport.scoreBreakdown.requiredSkillsPoints}
                      max={activeReport.scoreBreakdown.requiredSkillsMax}
                      tone="teal"
                    />
                    <EvidenceMeterBar
                      label="Preferred Skills"
                      score={activeReport.scoreBreakdown.preferredSkillsPoints}
                      max={activeReport.scoreBreakdown.preferredSkillsMax}
                      tone="muted"
                    />
                    <EvidenceMeterBar
                      label="Depth & Recency"
                      score={
                        activeReport.scoreBreakdown.projectRelevancePoints +
                        activeReport.scoreBreakdown.attributionReliabilityPoints
                      }
                      max={25}
                      tone="amber"
                    />
                  </div>
                </div>
              </div>

              {/* Visual Tech Stack Breakdown */}
              {activeReport.requirementEvaluations.length > 0 && (
                <div className="wv-well p-4">
                  <TechStackDistributionBar
                    items={activeReport.requirementEvaluations.map((r) => ({
                      name: r.skillName,
                      count: Math.max(10, r.skillEvidenceScore),
                    }))}
                    title="Required &amp; Preferred Skills Verification Profile"
                  />
                </div>
              )}

              {/* Optional Interactive Skill Requirement Editor */}
              {showEditRequirements && (
                <div className="wv-well p-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div>
                    <div className="font-extrabold text-[var(--color-ink)] mb-2 tabular-nums">
                      Required Skills ({activeReport.jobDescription.requiredSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {activeReport.jobDescription.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-1 bg-[var(--color-paper-3)] border border-[var(--color-ink)] inline-flex items-center gap-1.5"
                        >
                          <span>{sk}</span>
                          <button
                            type="button"
                            aria-label={`Remove required skill ${sk}`}
                            onClick={() => void handleRemoveRequiredSkillFromActive(sk)}
                            className="text-[var(--color-muted)] hover:text-[var(--color-error)]"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={skillToAddReq}
                        onChange={(e) => setSkillToAddReq(e.target.value)}
                        className="wv-input wv-input--compact flex-1"
                      >
                        <option value="">+ Add required skill…</option>
                        {supportedCatalog.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleAddRequiredSkillToActive()}
                        className="wv-btn wv-btn--primary wv-btn--compact shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="font-extrabold text-[var(--color-ink)] mb-2 tabular-nums">
                      Preferred Skills ({activeReport.jobDescription.preferredSkills.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {activeReport.jobDescription.preferredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-1 bg-[var(--color-paper-3)] border border-[var(--color-rule)] inline-flex items-center gap-1.5"
                        >
                          <span>{sk}</span>
                          <button
                            type="button"
                            aria-label={`Remove preferred skill ${sk}`}
                            onClick={() => void handleRemovePreferredSkillFromActive(sk)}
                            className="text-[var(--color-muted)] hover:text-[var(--color-error)]"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <select
                        value={skillToAddPref}
                        onChange={(e) => setSkillToAddPref(e.target.value)}
                        className="wv-input wv-input--compact flex-1"
                      >
                        <option value="">+ Add preferred skill…</option>
                        {supportedCatalog.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleAddPreferredSkillToActive()}
                        className="wv-btn wv-btn--compact shrink-0"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Prioritized 3-Column Open Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* 1. Strongest Supported Skills */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b-2 border-[var(--color-ink)]">
                    <h3 className="text-sm font-extrabold text-[var(--color-success)]">
                      Strongest Supported Skills
                    </h3>
                    <span className="text-xs font-semibold tabular-nums text-[var(--color-success)]">
                      {activeReport.strongestMatchingAreas.length}
                    </span>
                  </div>

                  {activeReport.strongestMatchingAreas.length === 0 ? (
                    <p className="text-xs text-[var(--color-muted)]">
                      No requirements currently reach strong multi-signal evidence.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--color-rule)]">
                      {activeReport.strongestMatchingAreas.map((item) => (
                        <div
                          key={`${item.requirementType}_${item.skillName}`}
                          className="py-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-semibold text-[var(--color-ink)]">
                              {item.skillName}{' '}
                              <span className="font-normal text-[var(--color-muted)]">
                                ({item.requirementType})
                              </span>
                            </span>
                            <span className="font-semibold tabular-nums text-[var(--color-success)]">
                              {item.skillEvidenceScore}/100
                            </span>
                          </div>
                          <EvidenceMeterBar
                            score={item.skillEvidenceScore}
                            max={100}
                            tone="teal"
                            showValue={false}
                          />
                          <p className="text-xs text-[var(--color-muted)]">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Important Gaps & Partial Signals */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b-2 border-[var(--color-ink)]">
                    <h3 className="text-sm font-extrabold text-[var(--color-ink)]">
                      Important Gaps &amp; Partial Signals
                    </h3>
                    <span className="text-xs font-semibold tabular-nums text-[var(--color-ink)]">
                      {activeReport.partialMatches.length + activeReport.gapsToAddress.length}
                    </span>
                  </div>

                  {activeReport.partialMatches.length === 0 &&
                  activeReport.gapsToAddress.length === 0 ? (
                    <p className="text-xs text-[var(--color-success)]">
                      All required and preferred skills have strong supporting evidence.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--color-rule)]">
                      {[...activeReport.partialMatches, ...activeReport.gapsToAddress].map(
                        (item) => (
                          <div
                            key={`${item.requirementType}_${item.skillName}`}
                            className="py-3 space-y-1"
                          >
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-semibold text-[var(--color-ink)]">
                                {item.skillName}{' '}
                                <span className="font-normal text-[var(--color-muted)]">
                                  ({item.requirementType})
                                </span>
                              </span>
                              <span className="wv-badge-amber">{item.evidenceState}</span>
                            </div>
                            <p className="text-xs text-[var(--color-muted)]">{item.explanation}</p>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Recommended Next Actions */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b-2 border-[var(--color-ink)]">
                    <h3 className="text-sm font-extrabold text-[var(--color-ink)]">
                      Recommended Next Actions
                    </h3>
                    <span className="text-xs font-semibold tabular-nums text-[var(--color-muted)]">
                      {activeReport.recommendedNextSteps.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {activeReport.recommendedNextSteps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 bg-[var(--color-warn-paper)] border-2 border-[var(--color-ink)] space-y-1 text-xs"
                      >
                        <div className="font-extrabold text-[var(--color-ink)]">
                          {step.targetArea}
                        </div>
                        <p className="font-medium text-[var(--color-ink)] leading-relaxed">
                          {step.action}
                        </p>
                        <p className="text-xs text-[var(--color-ink-2)]">{step.rationale}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Progressive Disclosure for Full Requirement-by-Requirement Table */}
              <div className="pt-4 border-t-2 border-[var(--color-rule)]">
                <button
                  type="button"
                  onClick={() =>
                    setShowFullRequirementTable(!showFullRequirementTable)
                  }
                  className="text-xs font-semibold text-[var(--color-accent)] hover:underline inline-flex items-center gap-1.5"
                >
                  <span>
                    {showFullRequirementTable
                      ? 'Hide Detailed Requirement Breakdown'
                      : `View All ${activeReport.requirementEvaluations.length} Requirement Evaluations & Source Links`}
                  </span>
                  {showFullRequirementTable ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                {showFullRequirementTable && (
                  <div className="mt-4 overflow-x-auto border-2 border-[var(--color-ink)]">
                    <table className="wv-table w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[var(--color-paper-2)]">
                          <th className="py-3 px-4">Requirement</th>
                          <th className="py-3 px-3">Type</th>
                          <th className="py-3 px-3">Evidence State</th>
                          <th className="py-3 px-3">Skill Score</th>
                          <th className="py-3 px-4">Supporting Repositories</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeReport.requirementEvaluations.map((req) => (
                          <tr key={`${req.requirementType}_${req.skillName}`}>
                            <td className="py-3 px-4 font-semibold text-[var(--color-ink)]">
                              {req.skillName}
                            </td>
                            <td className="py-3 px-3 text-[var(--color-muted)]">
                              {req.requirementType}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={
                                  req.evidenceState === 'Strong supporting evidence'
                                    ? 'font-semibold text-[var(--color-success)]'
                                    : req.evidenceState === 'Partial supporting evidence'
                                    ? 'font-semibold text-[var(--color-accent)]'
                                    : 'text-[var(--color-muted)]'
                                }
                              >
                                {req.evidenceState}
                              </span>
                            </td>
                            <td className="py-3 px-3 tabular-nums text-[var(--color-ink)]">
                              {req.skillEvidenceScore}/100
                            </td>
                            <td className="py-3 px-4 text-xs text-[var(--color-muted)]">
                              {req.supportingRepos.length > 0
                                ? req.supportingRepos
                                    .map(
                                      (r) =>
                                        `${r.repoName} (${r.matchingFilesCount}f, ${r.attributedCommitsCount}c)`
                                    )
                                    .join(', ')
                                : 'No public repo signal'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
