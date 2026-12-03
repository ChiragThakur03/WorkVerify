import React, { useState } from 'react';
import {
  Search,
  GitBranch,
  ClipboardCheck,
  AlertTriangle,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { UserProfileData } from '../types/workverify';
import { EmptyInspectionIllustration } from './VisualAssets';

interface WorkspaceEmptyStateViewProps {
  user: UserProfileData;
  isSyncing: boolean;
  onSyncGitHub: (usernameOrUrl: string) => Promise<void>;
  onNavigate: (path: string) => void;
}

export const WorkspaceEmptyStateView: React.FC<WorkspaceEmptyStateViewProps> = ({
  user,
  isSyncing,
  onSyncGitHub,
  onNavigate,
}) => {
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [githubInput, setGithubInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = githubInput.trim();
    if (!cleaned) {
      setErrorMsg('Please enter a public GitHub username or repository URL.');
      return;
    }
    setErrorMsg(null);
    try {
      await onSyncGitHub(cleaned);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not collect GitHub data.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6">
      <section className="wv-surface p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b-2 border-ink">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Private workspace without synced repositories</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink">
              Welcome to WorkVerify, {user.fullName}
            </h1>

            <p className="text-sm text-muted leading-relaxed">
              Analyze real repositories to compute skill evidence scores. Choose an action below to start.
            </p>
          </div>

          <div className="shrink-0">
            <EmptyInspectionIllustration />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink">
          <button
            type="button"
            onClick={() => onNavigate('/app/inspector')}
            className="p-5 text-left bg-paper-3 hover:bg-paper-2 flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div className="space-y-2">
              <Search className="w-5 h-5 text-accent" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-ink">
                Inspect public GitHub URL
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Analyze any public repository or developer profile without linking it as yours.
              </p>
            </div>
            <span className="text-xs font-extrabold text-accent inline-flex items-center gap-1.5">
              <span>Open URL inspector</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowConnectForm(true)}
            className="p-5 text-left bg-paper-3 hover:bg-paper-2 flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div className="space-y-2">
              <GitBranch className="w-5 h-5 text-ink" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-ink">
                Connect my GitHub account
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Import your public GitHub repositories and commit records into this workspace.
              </p>
            </div>
            <span className="text-xs font-extrabold text-accent inline-flex items-center gap-1.5">
              <span>Connect GitHub</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/app/job-match')}
            className="p-5 text-left bg-paper-3 hover:bg-paper-2 flex flex-col justify-between space-y-4 cursor-pointer"
          >
            <div className="space-y-2">
              <ClipboardCheck className="w-5 h-5 text-ink" aria-hidden="true" />
              <h2 className="text-sm font-extrabold text-ink">
                Evaluate against a role
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Compare any GitHub URL against required and preferred skills in a job description.
              </p>
            </div>
            <span className="text-xs font-extrabold text-accent inline-flex items-center gap-1.5">
              <span>Open job match</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </button>
        </div>

        {showConnectForm && (
          <form onSubmit={handleConnectSubmit} className="wv-well p-5 space-y-4">
            <div>
              <label
                htmlFor="empty-workspace-gh-input"
                className="block text-xs font-extrabold text-ink mb-2"
              >
                Public GitHub username or profile URL
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="empty-workspace-gh-input"
                  name="githubUsername"
                  type="text"
                  value={githubInput}
                  onChange={(e) => setGithubInput(e.target.value)}
                  placeholder="https://github.com/octocat"
                  className="wv-input wv-input--compact flex-1"
                />
                <button
                  type="submit"
                  disabled={isSyncing}
                  className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
                >
                  {isSyncing ? 'Fetching GitHub data…' : 'Import repositories'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 bg-error-paper border-2 border-error text-xs text-ink flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-error" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
};
