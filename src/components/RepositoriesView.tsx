import React, { useState, useMemo } from 'react';
import {
  ExternalLink,
  GitFork,
  FileCode2,
  Package,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { NormalizedRepository } from '../types/workverify';

interface RepositoriesViewProps {
  repositories: NormalizedRepository[];
  githubUsername: string;
}

export const RepositoriesView: React.FC<RepositoriesViewProps> = ({
  repositories,
  githubUsername,
}) => {
  const [repoFilter, setRepoFilter] = useState<'all' | 'original' | 'forked' | 'insufficient'>('all');
  const [expandedRepoId, setExpandedRepoId] = useState<string | null>(
    repositories[0]?.id || null
  );

  const filteredRepos = useMemo(() => {
    return repositories.filter((repo) => {
      if (repoFilter === 'original') return !repo.isFork && !repo.isEmptyOrInsufficient;
      if (repoFilter === 'forked') return repo.isFork;
      if (repoFilter === 'insufficient')
        return repo.isEmptyOrInsufficient || (!repo.isFork && repo.substantiveAttributedCommits === 0);
      return true;
    });
  }, [repositories, repoFilter]);

  const totalExcludedArtifacts = repositories.reduce(
    (acc, r) => acc + r.excludedVendorFilesCount,
    0
  );

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b-2 border-ink">
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold text-ink">
              Repository normalization and isolation
            </h1>
            <p className="text-xs text-muted max-w-3xl leading-relaxed">
              Normalized repositories for <strong className="text-ink">@{githubUsername}</strong>. Forked repos stay isolated and vendor folders (<code>node_modules</code>, <code>dist</code>, lockfiles) are excluded before scoring.
            </p>
          </div>

          <div className="inline-flex border-2 border-ink divide-x-2 divide-ink self-start overflow-x-auto">
            <button
              type="button"
              onClick={() => setRepoFilter('all')}
              className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                repoFilter === 'all'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              All ({repositories.length})
            </button>
            <button
              type="button"
              onClick={() => setRepoFilter('original')}
              className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                repoFilter === 'original'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Original verified
            </button>
            <button
              type="button"
              onClick={() => setRepoFilter('forked')}
              className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                repoFilter === 'forked'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Forks ({repositories.filter((r) => r.isFork).length})
            </button>
            <button
              type="button"
              onClick={() => setRepoFilter('insufficient')}
              className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                repoFilter === 'insufficient'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper-2'
              }`}
            >
              Limited / sandbox
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink text-xs">
          <div className="p-4">
            <span className="text-muted">Original source repos</span>
            <div className="mt-1 text-xl font-extrabold num text-ink">
              {repositories.filter((r) => !r.isFork).length}
            </div>
          </div>
          <div className="p-4">
            <span className="text-muted">Forked repos isolated</span>
            <div className="mt-1 text-xl font-extrabold num text-ink">
              {repositories.filter((r) => r.isFork).length}
            </div>
          </div>
          <div className="p-4">
            <span className="text-muted">Meaningful source files</span>
            <div className="mt-1 text-xl font-extrabold num text-ink">
              {repositories.reduce((acc, r) => acc + r.meaningfulFilePaths.length, 0)}
            </div>
          </div>
          <div className="p-4 wv-plate border-0">
            <span className="text-plate-muted">Vendor artifacts excluded</span>
            <div className="mt-1 text-xl wv-plate-figure">
              {totalExcludedArtifacts}
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {filteredRepos.map((repo) => {
          const isExpanded = expandedRepoId === repo.id;
          return (
            <article key={repo.id} className="wv-surface overflow-hidden">
              <div className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-base font-extrabold text-ink hover:text-accent hover:underline inline-flex items-center gap-1.5"
                      >
                        <span>{repo.fullName}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                      </a>

                      {repo.isFork ? (
                        <span className="wv-badge-amber">
                          <GitFork className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Forked repository (isolated)</span>
                        </span>
                      ) : repo.substantiveAttributedCommits === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-error-paper text-error border border-error text-xs font-medium">
                          <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Insufficient substantive commits</span>
                        </span>
                      ) : (
                        <span className="wv-badge-accent">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Original authored repository</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted">
                      {repo.description || 'No repository description provided.'}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-muted num">
                      <span>Primary: {repo.primaryLanguage || 'Unspecified'}</span>
                      <span>| {repo.meaningfulFilePaths.length} meaningful files</span>
                      <span>| {repo.excludedVendorFilesCount} excluded</span>
                      <span>
                        | {repo.candidateAttributedCommits}/{repo.totalCommitsSampled} attributed commits
                      </span>
                      <span>| Span: {repo.activitySpanDays}d</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedRepoId(isExpanded ? null : repo.id)}
                    className="wv-btn wv-btn--compact shrink-0 self-start"
                  >
                    <span>{isExpanded ? 'Hide evidence tree' : 'Inspect signals'}</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                <div className="mt-4 pt-4 border-t border-rule flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <span className="font-extrabold text-ink">Detected signals:</span>
                  {repo.detectedTechnologies.length === 0 ? (
                    <span className="text-muted">None detected</span>
                  ) : (
                    repo.detectedTechnologies.map((tech, idx) => (
                      <React.Fragment key={tech.skillName}>
                        {idx > 0 && <span className="text-muted" aria-hidden="true">/</span>}
                        <span className="text-ink">
                          <strong className="font-extrabold">{tech.skillName}</strong>{' '}
                          <span className="text-muted num">
                            ({tech.matchingSourceFiles.length} files, {tech.attributedCommitCount} commits
                            {tech.fromManifest ? ', manifest' : ''})
                          </span>
                        </span>
                      </React.Fragment>
                    ))
                  )}
                </div>

                {repo.dataQualityNotes.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-rule text-xs text-muted space-y-1">
                    {repo.dataQualityNotes.map((note, idx) => (
                      <div key={idx}>{note}</div>
                    ))}
                  </div>
                )}
              </div>

              {isExpanded && (
                <div className="border-t-2 border-ink bg-paper-2 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-extrabold text-ink flex items-center gap-1.5 mb-2">
                        <Package className="w-3.5 h-3.5 text-ink" aria-hidden="true" />
                        <span>Dependency manifests ({repo.manifests.length})</span>
                      </h4>
                      {repo.manifests.length === 0 ? (
                        <p className="text-muted">No root dependency manifest found.</p>
                      ) : (
                        <div className="space-y-2">
                          {repo.manifests.map((m) => (
                            <div key={m.fileName} className="wv-surface p-3">
                              <div className="font-extrabold text-ink">{m.fileName}</div>
                              <div className="mt-1 text-muted">
                                Dependencies:{' '}
                                {[...(m.dependencies || []), ...(m.devDependencies || [])].join(', ') ||
                                  'None'}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="font-extrabold text-ink flex items-center gap-1.5 mb-2">
                        <FileCode2 className="w-3.5 h-3.5 text-ink" aria-hidden="true" />
                        <span>Normalized source paths ({repo.meaningfulFilePaths.length})</span>
                      </h4>
                      <div className="wv-surface p-3 max-h-48 overflow-y-auto text-xs text-ink-2 space-y-1">
                        {repo.meaningfulFilePaths.map((fp) => (
                          <div key={fp} className="truncate">
                            {fp}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-extrabold text-ink mb-2">
                      Sampled commit attribution ({repo.commits.length})
                    </h4>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {repo.commits.map((commit) => (
                        <div key={commit.sha} className="wv-surface p-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <a
                              href={commit.htmlUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-extrabold text-accent hover:underline inline-flex items-center gap-1"
                            >
                              <span>{commit.sha.slice(0, 8)}</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                            <span
                              className={
                                commit.isCandidateAttributed ? 'wv-badge-accent' : 'wv-badge-amber'
                              }
                            >
                              {commit.isCandidateAttributed
                                ? `Attributed (@${commit.authorLogin})`
                                : `External (@${commit.authorLogin})`}
                            </span>
                          </div>
                          <p className="mt-1.5 text-ink font-medium">{commit.message}</p>
                          <div className="mt-1.5 text-xs text-muted num">
                            {commit.workCategory} | +{commit.additions} / -{commit.deletions} lines |{' '}
                            {commit.meaningfulFilesChanged.length} meaningful files | {commit.date.slice(0, 10)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
