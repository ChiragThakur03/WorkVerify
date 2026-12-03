import React, { useState, useMemo } from 'react';
import { ExternalLink, GitCommit, GitPullRequest, Info } from 'lucide-react';
import { NormalizedRepository, WorkCategory } from '../types/workverify';

interface ContributionsViewProps {
  repositories: NormalizedRepository[];
  githubUsername: string;
}

const WORK_CATEGORIES: WorkCategory[] = [
  'Feature Development',
  'Bug Fixing',
  'Testing & Quality',
  'Documentation',
  'Maintenance & Config',
];

export const ContributionsView: React.FC<ContributionsViewProps> = ({
  repositories,
  githubUsername,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | WorkCategory>('all');
  const [onlySubstantive, setOnlySubstantive] = useState(false);

  const allCommits = useMemo(() => {
    const list: {
      repoName: string;
      isFork: boolean;
      sha: string;
      message: string;
      date: string;
      authorLogin: string;
      htmlUrl: string;
      additions: number;
      deletions: number;
      isCandidateAttributed: boolean;
      isSubstantiveChange: boolean;
      workCategory: WorkCategory;
      meaningfulFilesChanged: string[];
    }[] = [];

    for (const repo of repositories) {
      for (const c of repo.commits) {
        list.push({
          repoName: repo.name,
          isFork: repo.isFork,
          sha: c.sha,
          message: c.message,
          date: c.date,
          authorLogin: c.authorLogin,
          htmlUrl: c.htmlUrl,
          additions: c.additions,
          deletions: c.deletions,
          isCandidateAttributed: c.isCandidateAttributed,
          isSubstantiveChange: c.isSubstantiveChange,
          workCategory: c.workCategory,
          meaningfulFilesChanged: c.meaningfulFilesChanged,
        });
      }
    }
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [repositories]);

  const allPullRequests = useMemo(() => {
    const prs: {
      repoName: string;
      number: number;
      title: string;
      state: string;
      createdAt: string;
      mergedAt?: string | null;
      authorLogin: string;
      htmlUrl: string;
    }[] = [];

    for (const repo of repositories) {
      for (const pr of repo.pullRequests || []) {
        prs.push({
          repoName: repo.name,
          number: pr.number,
          title: pr.title,
          state: pr.state,
          createdAt: pr.createdAt,
          mergedAt: pr.mergedAt,
          authorLogin: pr.authorLogin,
          htmlUrl: pr.htmlUrl,
        });
      }
    }
    return prs;
  }, [repositories]);

  const categoryTotals = useMemo(() => {
    const totals: Record<WorkCategory, number> = {
      'Feature Development': 0,
      'Bug Fixing': 0,
      'Testing & Quality': 0,
      Documentation: 0,
      'Maintenance & Config': 0,
    };
    for (const c of allCommits) {
      if (c.isCandidateAttributed) {
        totals[c.workCategory] = (totals[c.workCategory] || 0) + 1;
      }
    }
    return totals;
  }, [allCommits]);

  const filteredCommits = useMemo(() => {
    return allCommits.filter((c) => {
      if (selectedCategory !== 'all' && c.workCategory !== selectedCategory) return false;
      if (onlySubstantive && !c.isSubstantiveChange) return false;
      return true;
    });
  }, [allCommits, selectedCategory, onlySubstantive]);

  const totalAttributed = allCommits.filter((c) => c.isCandidateAttributed).length;
  const totalSubstantive = allCommits.filter((c) => c.isSubstantiveChange).length;

  return (
    <div className="space-y-6">
      <section className="wv-surface p-6 space-y-6">
        <div className="pb-5 border-b-2 border-ink space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink">
            Contribution and commit attribution analysis
          </h1>
          <p className="text-xs text-muted max-w-3xl leading-relaxed">
            Evaluates commit authorship, file-level changes, work types, and temporal span for{' '}
            <strong className="text-ink">@{githubUsername}</strong>. Many tiny edits never inflate scores.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink bg-paper-3">
          {WORK_CATEGORIES.map((cat) => {
            const count = categoryTotals[cat] || 0;
            const pct = totalAttributed > 0 ? Math.round((count / totalAttributed) * 100) : 0;
            return (
              <div key={cat} className="p-4">
                <div className="text-xs text-muted">{cat}</div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-xl font-extrabold num text-ink">{count}</span>
                  <span className="text-xs num text-muted">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="wv-plate p-4 flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-accent-2 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="text-plate-ink">
            Out of <strong className="wv-plate-figure">{allCommits.length}</strong> sampled commits,{' '}
            <strong className="wv-plate-figure">{totalAttributed}</strong> belong to @{githubUsername}, and{' '}
            <strong className="wv-plate-figure">{totalSubstantive}</strong> are substantive source edits (8+ lines outside docs).
          </span>
        </div>
      </section>

      {allPullRequests.length > 0 && (
        <section className="wv-surface p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
            <GitPullRequest className="w-4 h-4 text-accent" aria-hidden="true" />
            <span>Verified pull request activity ({allPullRequests.length})</span>
          </h2>
          <div className="divide-y divide-rule border-2 border-ink text-xs">
            {allPullRequests.map((pr) => (
              <div
                key={`${pr.repoName}_${pr.number}`}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <a
                  href={pr.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-extrabold text-ink hover:text-accent hover:underline inline-flex items-center gap-1.5"
                >
                  <span>
                    {pr.repoName} #{pr.number}: {pr.title}
                  </span>
                  <ExternalLink className="w-3 h-3 text-muted shrink-0" aria-hidden="true" />
                </a>
                <div className="num text-muted shrink-0">
                  State: {pr.state} | {pr.createdAt.slice(0, 10)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="wv-surface overflow-hidden">
        <div className="p-4 border-b-2 border-ink bg-paper-2 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex border-2 border-ink divide-x-2 divide-ink overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-plate text-plate-ink font-extrabold'
                  : 'bg-paper-3 text-ink font-medium hover:bg-paper'
              }`}
            >
              All ({allCommits.length})
            </button>
            {WORK_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-plate text-plate-ink font-extrabold'
                    : 'bg-paper-3 text-ink font-medium hover:bg-paper'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-ink cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={onlySubstantive}
              onChange={(e) => setOnlySubstantive(e.target.checked)}
              className="w-4 h-4 accent-accent"
            />
            <span>Substantive commits only (8+ lines, non-docs)</span>
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full w-table wv-table text-left border-collapse">
            <thead>
              <tr className="bg-paper-2 text-xs">
                <th className="py-3 px-4">Commit and message</th>
                <th className="py-3 px-3">Repository</th>
                <th className="py-3 px-3">Attribution</th>
                <th className="py-3 px-3">Classification</th>
                <th className="py-3 px-3 text-right">Delta</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {filteredCommits.map((commit) => (
                <tr key={`${commit.repoName}_${commit.sha}`} className="hover:bg-paper">
                  <td className="py-3.5 px-4 max-w-md">
                    <div className="flex items-center gap-2">
                      <GitCommit className="w-3.5 h-3.5 text-muted shrink-0" aria-hidden="true" />
                      <a
                        href={commit.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-extrabold text-accent hover:underline inline-flex items-center gap-1"
                      >
                        <span>{commit.sha.slice(0, 7)}</span>
                        <ExternalLink className="w-3 h-3 text-muted" aria-hidden="true" />
                      </a>
                      <span className="text-ink font-medium truncate">
                        {commit.message}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-muted truncate">
                      Files: {commit.meaningfulFilesChanged.join(', ') || 'No non-vendor source files'}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-ink whitespace-nowrap">
                    {commit.repoName}
                    {commit.isFork && <span className="text-muted"> (fork)</span>}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {commit.isCandidateAttributed ? (
                      <span className="wv-badge-accent">Candidate (@{commit.authorLogin})</span>
                    ) : (
                      <span className="wv-badge-amber">Upstream (@{commit.authorLogin})</span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-ink whitespace-nowrap">
                    <span>{commit.workCategory}</span>
                    {!commit.isSubstantiveChange && commit.isCandidateAttributed && (
                      <span className="text-muted"> | minor</span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-right num whitespace-nowrap">
                    <span className="text-success font-extrabold">+{commit.additions}</span>{' '}
                    <span className="text-muted">/</span>{' '}
                    <span className="text-error font-extrabold">-{commit.deletions}</span>
                  </td>
                  <td className="py-3.5 px-4 text-right num text-muted whitespace-nowrap">
                    {commit.date.slice(0, 10)}
                  </td>
                </tr>
              ))}
              {filteredCommits.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-xs text-muted">
                    No commits match the selected category filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
