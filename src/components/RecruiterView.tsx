import React, { useState } from 'react';
import {
  ExternalLink,
  ShieldAlert,
  Share2,
  Lock,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { UserProfileData } from '../types/workverify';
import { renderBandIndicator } from './SkillEvidenceView';

interface RecruiterViewProps {
  user: UserProfileData;
  onTogglePublicProfile: (nextPublic: boolean) => Promise<void>;
}

export const RecruiterView: React.FC<RecruiterViewProps> = ({
  user,
  onTogglePublicProfile,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [bandFilter, setBandFilter] = useState<'all' | 'claimed' | 'strong' | 'gaps'>('all');

  const shareUrl = `${window.location.origin}/profile/${encodeURIComponent(
    user.profileSlug
  )}`;

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleVisibilityToggle = async () => {
    setIsToggling(true);
    try {
      await onTogglePublicProfile(!user.isPublicProfile);
    } finally {
      setIsToggling(false);
    }
  };

  const filteredSkills = user.skillAssessments.filter((s) => {
    if (bandFilter === 'claimed') return s.claimedByUser;
    if (bandFilter === 'strong')
      return s.evidenceBand === 'Strong Evidence' || s.evidenceBand === 'Moderate Evidence';
    if (bandFilter === 'gaps')
      return s.evidenceBand === 'Insufficient Evidence' || s.evidenceBand === 'Weak Evidence';
    return true;
  });

  const originalRepos = user.normalizedRepositories.filter((r) => !r.isFork);
  const forkedRepos = user.normalizedRepositories.filter((r) => r.isFork);

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
              {user.isPublicProfile ? (
                <>
                  <Share2 className="w-4 h-4 text-accent" aria-hidden="true" />
                  <span>Public shareable recruiter profile active</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-ink" aria-hidden="true" />
                  <span>Profile currently private</span>
                </>
              )}
            </div>
            <p className="text-xs text-muted max-w-2xl leading-relaxed">
              Profiles start private. When published, hiring teams with your URL can inspect verified skills, repository links, and evidence boundaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {user.isPublicProfile && (
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="wv-btn wv-btn--compact"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                    <span>Copied URL</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy share link</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              disabled={isToggling}
              onClick={handleVisibilityToggle}
              className={`wv-btn wv-btn--compact ${
                user.isPublicProfile ? '' : 'wv-btn--primary'
              }`}
            >
              {user.isPublicProfile ? 'Make profile private' : 'Publish shareable profile'}
            </button>
          </div>
        </div>
      </section>

      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-6 border-b-2 border-ink">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-ink">{user.fullName}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span>{user.roleTitle}</span>
              <span>|</span>
              {user.githubUsername ? (
                <a
                  href={user.githubProfileUrl || `https://github.com/${user.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-extrabold text-accent hover:underline inline-flex items-center gap-1"
                >
                  <span>github.com/{user.githubUsername}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ) : (
                <span>No GitHub connected</span>
              )}
              <span>|</span>
              <span className="num">
                Assessed: {user.lastAnalyzedAt ? user.lastAnalyzedAt.slice(0, 10) : 'Not assessed'}
              </span>
            </div>
            {user.bio && <p className="text-sm text-ink-2 max-w-3xl">{user.bio}</p>}
          </div>

          <div className="grid grid-cols-3 border-2 border-ink divide-x-2 divide-ink wv-plate shrink-0 text-xs">
            <div className="p-4">
              <div className="text-plate-muted">Original repos</div>
              <div className="mt-1 text-xl wv-plate-figure">{originalRepos.length}</div>
            </div>
            <div className="p-4">
              <div className="text-plate-muted">Forks isolated</div>
              <div className="mt-1 text-xl wv-plate-figure">{forkedRepos.length}</div>
            </div>
            <div className="p-4">
              <div className="text-plate-muted">Substantive commits</div>
              <div className="mt-1 text-xl wv-plate-figure">
                {originalRepos.reduce((acc, r) => acc + r.substantiveAttributedCommits, 0)}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-ink">
            Claimed skills vs. verifiable repository evidence
          </h2>
          <div className="inline-flex border-2 border-ink divide-x-2 divide-ink self-start overflow-x-auto">
            <button
              type="button"
              onClick={() => setBandFilter('all')}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                bandFilter === 'all'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              All ({user.skillAssessments.length})
            </button>
            <button
              type="button"
              onClick={() => setBandFilter('claimed')}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                bandFilter === 'claimed'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Claimed ({user.claimedSkills.length})
            </button>
            <button
              type="button"
              onClick={() => setBandFilter('strong')}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                bandFilter === 'strong'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Strong / moderate
            </button>
            <button
              type="button"
              onClick={() => setBandFilter('gaps')}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                bandFilter === 'gaps'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Weak / uncorroborated
            </button>
          </div>
        </div>

        <div className="divide-y-2 divide-ink border-2 border-ink">
          {filteredSkills.map((skill) => (
            <div key={skill.skillName} className="p-5 space-y-3 bg-paper-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-base font-extrabold text-ink">{skill.skillName}</span>
                  <span className="text-xs text-muted">
                    | {skill.claimedByUser ? 'Candidate claimed' : 'System detected'}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  {renderBandIndicator(skill.evidenceBand)}
                  <span className="num font-extrabold text-ink">
                    Score: {skill.evidenceScore}/100
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <div className="font-extrabold text-ink mb-1">Established signals</div>
                  {skill.positiveSignals.length > 0 ? (
                    <ul className="space-y-1 text-ink-2 list-none m-0 p-0">
                      {skill.positiveSignals.map((sig, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-success shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">
                      No substantive candidate-attributed source evidence established in original repositories.
                    </p>
                  )}
                </div>

                <div>
                  <div className="font-extrabold text-ink mb-1">Missing evidence and boundaries</div>
                  {skill.missingOrWeakSignals.length > 0 ? (
                    <ul className="space-y-1 text-error list-none m-0 p-0">
                      {skill.missingOrWeakSignals.map((sig, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertTriangle
                            className="w-3.5 h-3.5 text-error shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{sig}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">
                      Corroborated across repository manifests, source files, and attributed commit history.
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                <span className="font-extrabold text-ink">Source proof:</span>
                {skill.supportingRepos.map((r) => (
                  <a
                    key={r.fullName}
                    href={r.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent font-medium hover:underline inline-flex items-center gap-1"
                  >
                    <span>
                      {r.repoName}
                      {r.isFork ? ' (fork)' : ''}
                    </span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
                {skill.supportingCommits.slice(0, 3).map((c) => (
                  <a
                    key={c.sha}
                    href={c.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink-2 hover:text-accent hover:underline inline-flex items-center gap-1"
                  >
                    <span>commit:{c.shortSha}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="wv-well p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-ink">
            <ShieldAlert className="w-4 h-4 text-ink" aria-hidden="true" />
            <span>Verification scope and limitations</span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            WorkVerify connects claimed technical skills to public GitHub signals. Public data cannot measure private enterprise code or internal team workflows.
          </p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-muted pt-1 list-none m-0 p-0">
            <li>
              <strong>Attribution and shared repos:</strong> Local git author config can vary in pair-programming sessions.
            </li>
            <li>
              <strong>Private enterprise work:</strong> Internal company repositories are excluded from public inspection.
            </li>
            <li>
              <strong>Evidence strength is not proficiency %:</strong> Score 85/100 means strong multi-repo code evidence, not “85% mastery”.
            </li>
            <li>
              <strong>Human judgment stays central:</strong> Designed to structure technical interviews, never automate rejections.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
};
