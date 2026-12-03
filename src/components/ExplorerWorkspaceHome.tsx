import React, { useState } from 'react';
import {
  Compass,
  Search,
  Briefcase,
  ClipboardCheck,
  ArrowRight,
  Terminal,
  Users,
} from 'lucide-react';
import {
  UserProfileData,
  PublicAnalysisHistoryItem,
  PrimaryWorkspaceRole,
} from '../types/workverify';

interface ExplorerWorkspaceHomeProps {
  user: UserProfileData;
  publicAnalyses: PublicAnalysisHistoryItem[];
  onSwitchRole: (role: PrimaryWorkspaceRole) => Promise<void>;
  onNavigate: (path: string, optionalUrl?: string) => void;
}

export const ExplorerWorkspaceHome: React.FC<ExplorerWorkspaceHomeProps> = ({
  user,
  publicAnalyses,
  onSwitchRole,
  onNavigate,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const otherPrefs = user.onboarding?.otherPrefs || {
    primaryIntent: 'Inspect a public GitHub profile or repo',
    focusNotes: '',
  };

  const handleInspectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('/app/inspector', urlInput.trim());
  };

  return (
    <div className="space-y-8">
      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-ink">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Focus: {otherPrefs.primaryIntent}</span>
              {otherPrefs.focusNotes && <span>({otherPrefs.focusNotes})</span>}
            </div>
            <h1 className="text-2xl font-extrabold text-ink">
              Explore public GitHub evidence and benchmarks
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/onboarding')}
            className="wv-btn wv-btn--compact self-start"
          >
            Update focus
          </button>
        </div>

        <form onSubmit={handleInspectSubmit} className="space-y-2">
          <label
            htmlFor="explorer-url-input"
            className="block text-xs font-extrabold text-ink"
          >
            Inspect any public GitHub repository or developer profile
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="explorer-url-input"
                name="githubUrl"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://github.com/owner/repository"
                className="wv-input wv-input--compact pl-9"
              />
            </div>
            <button
              type="submit"
              className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
            >
              <span>Inspect evidence</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink bg-paper-3">
        <div className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Search className="w-5 h-5 text-accent" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-ink">
              Public GitHub URL inspector
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              Check five-signal skill scores, fork isolation, and commit authorship ratios.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/app/inspector')}
            className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1.5 self-start cursor-pointer bg-transparent border-0 p-0"
          >
            <span>Open inspector</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <Briefcase className="w-5 h-5 text-ink" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-ink">
              Job description benchmark
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              Compare any GitHub URL against job criteria to map verified skills and gaps.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/app/job-match')}
            className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1.5 self-start cursor-pointer bg-transparent border-0 p-0"
          >
            <span>Open job matcher</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <ClipboardCheck className="w-5 h-5 text-ink" aria-hidden="true" />
            <h2 className="text-base font-extrabold text-ink">
              Candidate evaluator
            </h2>
            <p className="text-xs text-muted leading-relaxed">
              Run structured technical evaluations with commit-grounded interview prompts.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/app/assess')}
            className="text-xs font-extrabold text-accent hover:underline inline-flex items-center gap-1.5 self-start cursor-pointer bg-transparent border-0 p-0"
          >
            <span>Open evaluator</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 wv-surface p-6 space-y-4">
          <h2 className="text-base font-extrabold text-ink">
            Recent public inspections ({publicAnalyses.length})
          </h2>
          {publicAnalyses.length === 0 ? (
            <p className="text-xs text-muted">
              No public URLs inspected in this session yet. Enter a GitHub URL above to begin.
            </p>
          ) : (
            <div className="divide-y divide-rule text-xs">
              {publicAnalyses.map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-extrabold text-ink">{item.summaryTitle}</div>
                    <div className="text-xs text-muted">
                      {item.targetType} | Top:{' '}
                      {item.topSkills.map((s) => s.skillName).join(', ') || 'None'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/app/inspector', item.targetUrl)}
                    className="wv-btn wv-btn--compact shrink-0"
                  >
                    Re-inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 wv-plate p-6 space-y-4 text-xs">
          <h2 className="text-base font-extrabold text-plate-ink">
            Switch workspace role
          </h2>
          <p className="text-plate-muted leading-relaxed">
            Connect your own GitHub repositories as a Developer or track candidate evaluations as a Recruiter.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void onSwitchRole('developer')}
              className="wv-btn wv-btn--compact wv-btn--primary"
            >
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Developer workspace</span>
            </button>
            <button
              type="button"
              onClick={() => void onSwitchRole('recruiter')}
              className="wv-btn wv-btn--compact border-plate-rule text-plate-ink hover:bg-plate-2"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Recruiter workspace</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
