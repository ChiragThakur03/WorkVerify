import React, { useEffect, useState } from 'react';
import {
  Lock,
  ShieldCheck,
  ExternalLink,
  FolderGit2,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import { UserProfileData } from '../types/workverify';
import { renderBandIndicator } from './SkillEvidenceView';
import { apiFetch } from '../lib/apiClient';
import {
  MatchScoreRing,
  TechStackDistributionBar,
} from './VisualAssets';

interface SharedProfilePageViewProps {
  slug: string;
  onNavigate: (path: string) => void;
  onEvaluateCandidateInRecruiter: (targetUrl: string) => void;
}

export const SharedProfilePageView: React.FC<SharedProfilePageViewProps> = ({
  slug,
  onNavigate,
  onEvaluateCandidateInRecruiter,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState<'FOUND_PUBLIC' | 'PRIVATE_PROFILE' | 'NOT_FOUND' | 'ERROR'>(
    'NOT_FOUND'
  );
  const [errorMessage, setErrorMessage] = useState('');
  const [profile, setProfile] = useState<UserProfileData | null>(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setIsLoading(true);
      try {
        const res = await apiFetch(`/api/recruiter/profile/${encodeURIComponent(slug)}`);
        const data = await res.json();
        if (!active) return;

        if (res.status === 403 || data.status === 'PRIVATE_PROFILE') {
          setStatus('PRIVATE_PROFILE');
          setErrorMessage(
            data.error ||
              'This WorkVerify profile is set to Private by its owner and cannot be accessed externally.'
          );
          setProfile(null);
        } else if (!res.ok || !data.profile) {
          setStatus('NOT_FOUND');
          setErrorMessage(data.error || 'No published WorkVerify profile exists at this URL.');
          setProfile(null);
        } else {
          setStatus('FOUND_PUBLIC');
          setProfile(data.profile);
        }
      } catch (err: any) {
        if (!active) return;
        setStatus('ERROR');
        setErrorMessage(err.message || 'Failed to load shared profile.');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void loadProfile();
    return () => {
      active = false;
    };
  }, [slug]);

  if (isLoading) {
    return (
      <div className="wv-surface p-8 space-y-4">
        <div className="h-6 w-64 bg-paper-2" />
        <div className="h-4 w-96 bg-paper-2" />
      </div>
    );
  }

  if (status !== 'FOUND_PUBLIC' || !profile) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="wv-surface p-8 text-center space-y-5">
          <div className="w-12 h-12 bg-plate text-plate-ink border-2 border-ink flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-extrabold text-ink mx-auto">
            {status === 'PRIVATE_PROFILE'
              ? 'This profile is private'
              : 'Profile not found or unpublished'}
          </h1>
          <p className="text-xs text-muted leading-relaxed max-w-md mx-auto">{errorMessage}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/analyze')}
              className="wv-btn wv-btn--compact wv-btn--primary whitespace-nowrap"
            >
              Inspect public GitHub URL
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="wv-btn wv-btn--compact whitespace-nowrap"
            >
              Return home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const originalRepos = profile.normalizedRepositories.filter((r) => !r.isFork);
  const forkedRepos = profile.normalizedRepositories.filter((r) => r.isFork);
  const totalSkills = profile.skillAssessments.length;
  const verifiedSkills = profile.skillAssessments.filter(
    (s) =>
      s.evidenceBand === 'Strong Evidence' ||
      s.evidenceBand === 'Moderate Evidence'
  ).length;
  const developingSkills = profile.skillAssessments.filter(
    (s) => s.evidenceBand === 'Weak Evidence'
  ).length;
  const avgScore =
    totalSkills > 0
      ? Math.round(
          profile.skillAssessments.reduce((acc, s) => acc + s.evidenceScore, 0) /
            totalSkills
        )
      : 0;

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-ink">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-extrabold text-ink">{profile.fullName}</h1>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 wv-badge-accent">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Verified public dossier</span>
              </span>
              <span>
                {profile.roleTitle} | GitHub handle: <strong className="text-ink">@{profile.githubUsername}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile.githubProfileUrl && (
              <a
                href={profile.githubProfileUrl}
                target="_blank"
                rel="noreferrer"
                className="wv-btn wv-btn--compact no-underline whitespace-nowrap"
              >
                <span>GitHub profile</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
            {profile.githubUsername && (
              <button
                type="button"
                onClick={() =>
                  onEvaluateCandidateInRecruiter(
                    `https://github.com/${profile.githubUsername}`
                  )
                }
                className="wv-btn wv-btn--compact wv-btn--primary whitespace-nowrap"
              >
                <span>Evaluate against job description</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 wv-well p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-ink">Codebase ownership</span>
              <span className="font-extrabold text-accent num">
                {originalRepos.length} original / {forkedRepos.length} forks
              </span>
            </div>
            <div className="w-full h-3.5 border-2 border-ink bg-paper-3 flex overflow-hidden">
              <div
                title="Original repositories"
                style={{
                  width: `${
                    profile.normalizedRepositories.length > 0
                      ? (originalRepos.length / profile.normalizedRepositories.length) * 100
                      : 100
                  }%`,
                }}
                className="bg-accent h-full"
              />
              <div
                title="Forked repositories"
                style={{
                  width: `${
                    profile.normalizedRepositories.length > 0
                      ? (forkedRepos.length / profile.normalizedRepositories.length) * 100
                      : 0
                  }%`,
                }}
                className="bg-accent-2 border-l border-ink h-full"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-accent border border-ink" />
                <span>Original ({originalRepos.length})</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-accent-2 border border-ink" />
                <span>Isolated forks ({forkedRepos.length})</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-3 wv-well p-4 flex items-center justify-between gap-3">
            <MatchScoreRing
              score={verifiedSkills > 0 ? Math.round((verifiedSkills / totalSkills) * 100) : avgScore}
              size={76}
              label={verifiedSkills > 0 ? 'Verified' : 'Avg score'}
            />
            <div className="space-y-1 text-xs">
              <div className="font-extrabold text-ink">
                {verifiedSkills > 0 ? 'Verified skills' : 'Skill evidence'}
              </div>
              <div className="text-sm font-extrabold text-ink num">
                {verifiedSkills > 0 ? `${verifiedSkills} / ${totalSkills}` : `0 / ${totalSkills}`}
              </div>
              <div className="text-xs text-muted">
                {verifiedSkills > 0
                  ? 'Strong or moderate'
                  : developingSkills > 0
                  ? `${developingSkills} developing (<50 pts)`
                  : 'Needs authored code'}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 wv-plate p-4 flex flex-col justify-between gap-3">
            <div className="text-xs font-extrabold text-plate-ink">Engineering integrity</div>
            <div className="grid grid-cols-2 border border-plate-rule divide-x divide-plate-rule text-xs">
              <div className="p-2.5">
                <div className="text-plate-muted">Attributed commits</div>
                <div className="wv-plate-figure text-lg mt-0.5">
                  {profile.normalizedRepositories.reduce(
                    (acc, r) => acc + r.candidateAttributedCommits,
                    0
                  )}
                </div>
              </div>
              <div className="p-2.5">
                <div className="text-plate-muted">Test suites</div>
                <div className="font-extrabold text-plate-ink mt-1">
                  {profile.normalizedRepositories.some((r) =>
                    r.meaningfulFilePaths.some((f) => /test|spec/i.test(f))
                  )
                    ? 'Present'
                    : 'None detected'}
                </div>
              </div>
            </div>
            <div className="text-xs text-plate-muted">
              Verified from public GitHub commit history
            </div>
          </div>
        </div>

        {profile.skillAssessments.length > 0 && (
          <div className="wv-well p-4">
            <TechStackDistributionBar
              items={profile.skillAssessments.slice(0, 7).map((s) => ({
                name: s.skillName,
                count: s.evidenceScore,
              }))}
              title="Verified technology stack"
            />
          </div>
        )}
      </section>

      <section className="wv-surface p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-ink">
          <div>
            <h2 className="text-lg font-extrabold text-ink">
              Verified skill evidence matrix
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Multi-signal scorecards from source files, manifests, and commit authorship.
            </p>
          </div>
          <span className="wv-badge-ink num">
            {profile.skillAssessments.length} skills analyzed
          </span>
        </div>

        {profile.skillAssessments.length === 0 ? (
          <div className="wv-well p-4 text-xs text-muted">
            No repository skill assessments have been recorded for this profile yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-2 border-ink divide-y sm:divide-y-0 sm:gap-0 bg-paper-3">
            {profile.skillAssessments.map((s) => (
              <div
                key={s.skillName}
                className="p-5 border-b border-r border-rule flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">{s.category}</span>
                    {renderBandIndicator(s.evidenceBand)}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-ink truncate">
                        {s.skillName}
                      </h3>
                      <p className="text-xs text-muted line-clamp-1 mt-0.5">
                        {s.positiveSignals[0] || 'Observed in public code evidence.'}
                      </p>
                    </div>
                    <MatchScoreRing score={s.evidenceScore} size={52} />
                  </div>
                </div>

                <div className="pt-3 border-t border-rule flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  {s.supportingRepos.map((sr) => (
                    <span
                      key={sr.repoName}
                      className="px-2 py-0.5 bg-paper-2 border border-rule text-ink inline-flex items-center gap-1"
                    >
                      <FolderGit2 className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {sr.repoName} ({sr.attributedCommitsCount}c)
                      </span>
                    </span>
                  ))}
                  {s.supportingRepos.length === 0 && (
                    <span>No public repos</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="p-4 bg-warn-paper border-2 border-ink flex items-start gap-2.5 text-xs text-ink">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong>Evidence limitations disclosure: </strong>
          This profile reflects public GitHub repositories and sampled commit metadata at the time of analysis. Private enterprise work is omitted.
        </div>
      </section>
    </div>
  );
};
