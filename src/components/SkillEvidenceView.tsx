import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Check,
  AlertTriangle,
  HelpCircle,
  XCircle,
  ExternalLink,
  Plus,
  Trash2,
  Search,
  RefreshCw,
} from 'lucide-react';
import {
  UserProfileData,
  SkillAssessmentResult,
  SupportedSkillCatalogItem,
  EvidenceBand,
} from '../types/workverify';
import { EvidenceMeterBar } from './VisualAssets';

interface SkillEvidenceViewProps {
  user: UserProfileData;
  supportedCatalog: SupportedSkillCatalogItem[];
  onUpdateClaims: (skills: string[]) => Promise<void>;
  onSyncGitHub: (username?: string) => Promise<void>;
  onNavigateTab: (tab: 'evidence' | 'repositories' | 'contributions' | 'recruiter' | 'settings') => void;
  isSyncing: boolean;
}

export function renderBandIndicator(band: EvidenceBand) {
  switch (band) {
    case 'Strong Evidence':
      return (
        <span className="wv-badge-accent whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Strong evidence</span>
        </span>
      );
    case 'Moderate Evidence':
      return (
        <span className="wv-badge-ink whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Moderate evidence</span>
        </span>
      );
    case 'Weak Evidence':
      return (
        <span className="wv-badge-amber whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Weak evidence</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs bg-paper-2 border border-rule text-muted whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Insufficient evidence</span>
        </span>
      );
  }
}

export const SkillEvidenceView: React.FC<SkillEvidenceViewProps> = ({
  user,
  supportedCatalog,
  onUpdateClaims,
  onSyncGitHub,
  onNavigateTab,
  isSyncing,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'claimed' | 'strong' | 'insufficient'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [isUpdatingClaims, setIsUpdatingClaims] = useState(false);
  const [selectedSkillName, setSelectedSkillName] = useState<string>(
    user.skillAssessments[0]?.skillName || 'React'
  );

  const filteredAssessments = useMemo(() => {
    return user.skillAssessments.filter((item) => {
      if (filterMode === 'claimed' && !item.claimedByUser) return false;
      if (
        filterMode === 'strong' &&
        item.evidenceBand !== 'Strong Evidence' &&
        item.evidenceBand !== 'Moderate Evidence'
      ) {
        return false;
      }
      if (
        filterMode === 'insufficient' &&
        item.evidenceBand !== 'Insufficient Evidence' &&
        item.evidenceBand !== 'Weak Evidence'
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.skillName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.evidenceBand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [user.skillAssessments, filterMode, searchQuery]);

  const activeAssessment: SkillAssessmentResult | undefined = useMemo(() => {
    return (
      user.skillAssessments.find(
        (s) => s.skillName.toLowerCase() === selectedSkillName.toLowerCase()
      ) ||
      filteredAssessments[0] ||
      user.skillAssessments[0]
    );
  }, [user.skillAssessments, filteredAssessments, selectedSkillName]);

  const handleAddSkillClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSkillInput.trim();
    if (!trimmed) {
      setClaimError('Enter a technical skill or select one from the catalog before adding a claim.');
      return;
    }
    if (user.claimedSkills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setClaimError(`“${trimmed}” is already in your claimed skills list.`);
      return;
    }

    setClaimError(null);
    setIsUpdatingClaims(true);
    try {
      const nextClaims = [...user.claimedSkills, trimmed];
      await onUpdateClaims(nextClaims);
      setSelectedSkillName(trimmed);
      setNewSkillInput('');
    } finally {
      setIsUpdatingClaims(false);
    }
  };

  const handleRemoveSkillClaim = async (skillToRemove: string) => {
    setIsUpdatingClaims(true);
    try {
      const nextClaims = user.claimedSkills.filter(
        (s) => s.toLowerCase() !== skillToRemove.toLowerCase()
      );
      await onUpdateClaims(nextClaims);
    } finally {
      setIsUpdatingClaims(false);
    }
  };

  const handleQuickClaimToggle = async (skillName: string) => {
    const exists = user.claimedSkills.some(
      (s) => s.toLowerCase() === skillName.toLowerCase()
    );
    if (exists) {
      await handleRemoveSkillClaim(skillName);
    } else {
      setIsUpdatingClaims(true);
      try {
        await onUpdateClaims([...user.claimedSkills, skillName]);
        setSelectedSkillName(skillName);
      } finally {
        setIsUpdatingClaims(false);
      }
    }
  };

  const originalReposCount = user.normalizedRepositories.filter((r) => !r.isFork).length;
  const forkedReposCount = user.normalizedRepositories.filter((r) => r.isFork).length;
  const strongClaimsCount = user.skillAssessments.filter(
    (s) => s.claimedByUser && s.evidenceBand === 'Strong Evidence'
  ).length;
  const insufficientClaimsCount = user.skillAssessments.filter(
    (s) =>
      s.claimedByUser &&
      (s.evidenceBand === 'Insufficient Evidence' || s.evidenceBand === 'Weak Evidence')
  ).length;

  if (!user.githubConnected || user.normalizedRepositories.length === 0) {
    return (
      <div className="wv-surface p-8">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-xl font-extrabold text-ink">
            No GitHub evidence connected yet
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            Connect a GitHub account in Settings or inspect a public URL to examine skill evidence.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigateTab('settings')}
              className="wv-btn wv-btn--compact wv-btn--primary"
            >
              Configure GitHub connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b-2 border-ink">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="font-extrabold text-ink">{user.fullName}</span>
              <span className="text-accent font-extrabold">@{user.githubUsername}</span>
              <span>{user.roleTitle}</span>
              <span className="num">
                Assessed{' '}
                {user.lastAnalyzedAt
                  ? new Date(user.lastAnalyzedAt).toISOString().slice(0, 10)
                  : 'N/A'}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold text-ink">
              Skill claim and code evidence ledger
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSyncGitHub(user.githubUsername)}
              disabled={isSyncing}
              className="wv-btn wv-btn--compact"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Refreshing…' : 'Refresh evidence'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('recruiter')}
              className="wv-btn wv-btn--compact wv-btn--primary"
            >
              Open recruiter dossier
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink text-xs">
          <div className="p-4">
            <div className="text-muted">Claimed skills</div>
            <div className="mt-1 text-2xl font-extrabold num text-ink">
              {user.claimedSkills.length}
            </div>
            <div className="mt-1 text-muted num">
              {strongClaimsCount} strong, {insufficientClaimsCount} weak
            </div>
          </div>

          <div className="p-4">
            <div className="text-muted">Analyzed repositories</div>
            <div className="mt-1 text-2xl font-extrabold num text-ink">
              {user.normalizedRepositories.length}
            </div>
            <div className="mt-1 text-muted num">
              {originalReposCount} original, {forkedReposCount} forks isolated
            </div>
          </div>

          <div className="p-4">
            <div className="text-muted">Attributed commits</div>
            <div className="mt-1 text-2xl font-extrabold num text-ink">
              {user.normalizedRepositories.reduce(
                (acc, r) => acc + r.candidateAttributedCommits,
                0
              )}
            </div>
            <div className="mt-1 text-muted num">
              {user.normalizedRepositories.reduce(
                (acc, r) => acc + r.substantiveAttributedCommits,
                0
              )}{' '}
              substantive source commits
            </div>
          </div>

          <div className="p-4 wv-plate border-0">
            <div className="text-plate-muted">Profile visibility</div>
            <div className="mt-1 text-base font-extrabold text-plate-ink">
              {user.isPublicProfile ? 'Published link' : 'Private workspace'}
            </div>
            <div className="mt-1 text-plate-muted truncate">
              /profile/{user.profileSlug}
            </div>
          </div>
        </div>
      </section>

      <section className="wv-surface p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-ink">
              Claimed technical skills
            </h2>
            <p className="text-xs text-muted">
              Select or enter skills listed on your resume to verify repository support.
            </p>
          </div>

          <form onSubmit={handleAddSkillClaim} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="flex-1 lg:w-64">
              <label htmlFor="skill-claim-input" className="sr-only">
                Add claimed technical skill
              </label>
              <input
                id="skill-claim-input"
                name="skillName"
                type="text"
                list="supported-skills-datalist"
                value={newSkillInput}
                onChange={(e) => {
                  setNewSkillInput(e.target.value);
                  if (claimError) setClaimError(null);
                }}
                placeholder="React, Python, Node.js…"
                className="wv-input wv-input--compact"
              />
              <datalist id="supported-skills-datalist">
                {supportedCatalog.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.category}
                  </option>
                ))}
              </datalist>
            </div>
            <button
              type="submit"
              disabled={isUpdatingClaims}
              className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verify claim</span>
            </button>
          </form>
        </div>

        {claimError && (
          <p role="alert" className="text-xs font-extrabold text-error">
            {claimError}
          </p>
        )}

        <div className="pt-3 border-t border-rule flex flex-wrap items-center gap-2">
          {supportedCatalog.map((cat) => {
            const isClaimed = user.claimedSkills.some(
              (s) => s.toLowerCase() === cat.name.toLowerCase()
            );
            return (
              <button
                key={cat.name}
                type="button"
                disabled={isUpdatingClaims}
                onClick={() => handleQuickClaimToggle(cat.name)}
                aria-pressed={isClaimed}
                className={`px-2.5 py-1.5 wv-cell text-xs inline-flex items-center gap-1.5 ${
                  isClaimed ? 'wv-cell--active' : ''
                }`}
              >
                {isClaimed ? (
                  <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                ) : (
                  <Plus className="w-3 h-3 shrink-0" aria-hidden="true" />
                )}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 wv-surface overflow-hidden">
          <div className="p-4 border-b-2 border-ink flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-paper-2">
            <div className="inline-flex border-2 border-ink divide-x-2 divide-ink overflow-x-auto">
              {(
                [
                  ['all', `All (${user.skillAssessments.length})`],
                  ['claimed', `Claimed (${user.claimedSkills.length})`],
                  ['strong', 'Strong / moderate'],
                  ['insufficient', 'Weak / none'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setFilterMode(mode)}
                  className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    filterMode === mode
                      ? 'bg-plate text-plate-ink font-extrabold'
                      : 'bg-paper-3 text-ink font-medium hover:bg-paper'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-48">
              <Search
                className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter assessed skills"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter skills…"
                className="wv-input wv-input--compact pl-8"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full wv-table text-left border-collapse">
              <thead>
                <tr className="bg-paper-2 text-xs">
                  <th className="py-3 px-4">Skill and claim</th>
                  <th className="py-3 px-2.5">Evidence band</th>
                  <th className="py-3 px-2.5 text-right">Score</th>
                  <th className="py-3 px-2.5 text-right">Repos / commits</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {filteredAssessments.map((item) => {
                  const isSelected =
                    activeAssessment?.skillName.toLowerCase() === item.skillName.toLowerCase();
                  const originalRepoMatches = item.supportingRepos.filter((r) => !r.isFork).length;
                  const totalCommits = item.supportingRepos.reduce(
                    (acc, r) => acc + r.attributedCommitsCount,
                    0
                  );

                  return (
                    <tr
                      key={item.skillName}
                      onClick={() => setSelectedSkillName(item.skillName)}
                      className={`cursor-pointer ${
                        isSelected ? 'bg-paper-2' : 'hover:bg-paper'
                      }`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-extrabold text-ink">{item.skillName}</div>
                        <div className="mt-0.5 text-xs text-muted">
                          {item.category} | {item.claimedByUser ? 'Claimed' : 'Detected'}
                        </div>
                      </td>
                      <td className="py-3.5 px-2.5 whitespace-nowrap">
                        {renderBandIndicator(item.evidenceBand)}
                      </td>
                      <td className="py-3.5 px-2.5 text-right num font-extrabold text-ink whitespace-nowrap">
                        {item.evidenceScore}/100
                      </td>
                      <td className="py-3.5 px-2.5 text-right num text-muted whitespace-nowrap">
                        {originalRepoMatches}r / {totalCommits}c
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSkillName(item.skillName);
                            }}
                            className="wv-btn wv-btn--compact"
                          >
                            Inspect
                          </button>
                          {item.claimedByUser && (
                            <button
                              type="button"
                              aria-label={`Remove claimed skill ${item.skillName}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRemoveSkillClaim(item.skillName);
                              }}
                              className="p-1.5 text-muted hover:text-error cursor-pointer bg-transparent border-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 wv-surface p-6 space-y-6">
          {activeAssessment ? (
            <>
              <div className="pb-4 border-b-2 border-ink space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    {activeAssessment.category} |{' '}
                    {activeAssessment.claimedByUser ? 'Claimed' : 'Detected'}
                  </span>
                  <span className="font-extrabold text-accent num">
                    Score: {activeAssessment.evidenceScore}/100
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-xl font-extrabold text-ink">
                    {activeAssessment.skillName}
                  </h3>
                  {renderBandIndicator(activeAssessment.evidenceBand)}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-extrabold text-ink">
                  <span>Five-signal evidence breakdown</span>
                  <span className="num text-muted">
                    {activeAssessment.breakdown.totalScore} / 100 pts
                  </span>
                </div>
                <div className="space-y-2.5">
                  <EvidenceMeterBar
                    label="1. Manifest metadata"
                    score={activeAssessment.breakdown.manifestSignal}
                    max={15}
                    tone="muted"
                  />
                  <EvidenceMeterBar
                    label="2. Non-vendor source files"
                    score={activeAssessment.breakdown.sourceFilesSignal}
                    max={25}
                    tone="teal"
                  />
                  <EvidenceMeterBar
                    label="3. Attributed commits"
                    score={activeAssessment.breakdown.attributedWorkSignal}
                    max={30}
                    tone="teal"
                  />
                  <EvidenceMeterBar
                    label="4. Multi-repo consistency"
                    score={activeAssessment.breakdown.multiRepoConsistency}
                    max={15}
                    tone="muted"
                  />
                  <EvidenceMeterBar
                    label="5. Activity span and recency"
                    score={activeAssessment.breakdown.recencyAndContinuity}
                    max={15}
                    tone="amber"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-rule space-y-4 text-xs">
                {activeAssessment.positiveSignals.length > 0 && (
                  <div>
                    <h4 className="font-extrabold text-ink mb-2">Supporting evidence</h4>
                    <ul className="space-y-1.5 text-ink-2 list-none m-0 p-0">
                      {activeAssessment.positiveSignals.map((sig, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-success shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activeAssessment.missingOrWeakSignals.length > 0 && (
                  <div>
                    <h4 className="font-extrabold text-ink mb-2">Missing or weak signals</h4>
                    <ul className="space-y-1.5 text-muted list-none m-0 p-0">
                      {activeAssessment.missingOrWeakSignals.map((sig, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-ink shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-rule text-xs">
                <h4 className="font-extrabold text-ink mb-2.5">
                  Supporting repositories ({activeAssessment.supportingRepos.length})
                </h4>
                {activeAssessment.supportingRepos.length === 0 ? (
                  <p className="text-muted">
                    No repositories in this profile contain signals for {activeAssessment.skillName}.
                  </p>
                ) : (
                  <div className="divide-y divide-rule">
                    {activeAssessment.supportingRepos.map((repo) => (
                      <div key={repo.fullName} className="py-2.5">
                        <div className="flex items-center gap-2">
                          <a
                            href={repo.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-extrabold text-accent hover:underline inline-flex items-center gap-1"
                          >
                            <span>{repo.repoName}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                          {repo.isFork && (
                            <span className="wv-badge-amber">Forked (isolated)</span>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-muted num">
                          {repo.matchingFilesCount > 0
                            ? `${repo.matchingFilesCount} code files`
                            : repo.manifestNames.length > 0
                            ? `manifest: ${repo.manifestNames[0]}`
                            : '0 code files'}{' '}
                          | {repo.attributedCommitsCount} commits
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {activeAssessment.supportingCommits.length > 0 && (
                <div className="pt-4 border-t border-rule text-xs">
                  <h4 className="font-extrabold text-ink mb-2">Attributed commits</h4>
                  <div className="space-y-2">
                    {activeAssessment.supportingCommits.slice(0, 4).map((c) => (
                      <div key={c.sha} className="wv-well p-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-muted num">
                          <a
                            href={c.htmlUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-extrabold text-accent hover:underline inline-flex items-center gap-1"
                          >
                            <span>{c.shortSha}</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                          <span>
                            {c.repoName} | {c.date.slice(0, 10)}
                          </span>
                        </div>
                        <p className="mt-1 text-ink truncate">{c.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-rule">
                <h4 className="text-xs font-extrabold text-muted flex items-center gap-1.5 mb-1">
                  <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Scope and boundaries</span>
                </h4>
                <p className="text-xs text-muted leading-relaxed">
                  {activeAssessment.limitations[0]}
                </p>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
