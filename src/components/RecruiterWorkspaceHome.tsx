import React, { useState } from 'react';
import {
  ClipboardCheck,
  Search,
  Trash2,
  ArrowRight,
  SlidersHorizontal,
  FolderGit2,
  Briefcase,
  Play,
} from 'lucide-react';
import {
  UserProfileData,
  SavedRecruiterAssessmentItem,
  ExtractedJobDescription,
} from '../types/workverify';

interface RecruiterWorkspaceHomeProps {
  user: UserProfileData;
  recruiterAssessments: SavedRecruiterAssessmentItem[];
  savedJobDescriptions: ExtractedJobDescription[];
  onDeleteAssessment: (id: string) => Promise<void>;
  onSelectSavedAssessment: (item: SavedRecruiterAssessmentItem) => void;
  onNavigate: (path: string, optionalTargetUrl?: string) => void;
}

export const RecruiterWorkspaceHome: React.FC<RecruiterWorkspaceHomeProps> = ({
  user,
  recruiterAssessments,
  savedJobDescriptions,
  onDeleteAssessment,
  onSelectSavedAssessment,
  onNavigate,
}) => {
  const [quickCandidateUrl, setQuickCandidateUrl] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const recPrefs = user.onboarding?.recruiterPrefs || {
    hiringContext: 'Hiring Manager',
    hiringRoles: ['Full-Stack', 'Backend'],
    evaluationPriority: 'Required skills & code ownership',
  };

  const filteredAssessments = recruiterAssessments.filter((item) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      item.candidateUsername.toLowerCase().includes(q) ||
      item.candidateDisplayName.toLowerCase().includes(q) ||
      item.jobTitle.toLowerCase().includes(q) ||
      item.guidanceClassification.toLowerCase().includes(q)
    );
  });

  const handleQuickStartSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('/app/assess', quickCandidateUrl.trim());
  };

  return (
    <div className="space-y-8">
      <section className="wv-surface p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b-2 border-ink">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="font-extrabold text-ink">{recPrefs.hiringContext}</span>
              <span>| Roles: {recPrefs.hiringRoles.join(', ')}</span>
              <span>| Priority: {recPrefs.evaluationPriority}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-ink">
              Candidate technical evidence and role alignment
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/onboarding')}
              className="wv-btn wv-btn--compact"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Hiring preferences</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/app/assess')}
              className="wv-btn wv-btn--compact wv-btn--primary"
            >
              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New assessment</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleQuickStartSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1">
              <label
                htmlFor="recruiter-home-quick-url"
                className="block text-xs font-extrabold text-ink mb-1.5"
              >
                Candidate public GitHub profile or repository URL
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="recruiter-home-quick-url"
                  name="candidateUrl"
                  type="text"
                  value={quickCandidateUrl}
                  onChange={(e) => setQuickCandidateUrl(e.target.value)}
                  placeholder="https://github.com/candidate-username"
                  className="wv-input wv-input--compact pl-9"
                />
              </div>
            </div>
            <button
              type="submit"
              className="wv-btn wv-btn--compact wv-btn--primary shrink-0"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Configure job and evaluate</span>
            </button>
          </div>
          <p className="text-xs text-muted">
            Separates <strong>Technical Evidence Strength</strong> (authored code and commits) from{' '}
            <strong>Job Match Score</strong> (specific role requirements).
          </p>
        </form>
      </section>

      <section className="wv-surface overflow-hidden">
        <div className="p-6 border-b-2 border-ink flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-paper-2">
          <div>
            <h2 className="text-base font-extrabold text-ink">
              Saved candidate assessments ({recruiterAssessments.length})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Compare evidence strength against job match and inspect grounded interview questions.
            </p>
          </div>

          {recruiterAssessments.length > 0 && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Filter saved candidate assessments"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter candidates…"
                className="wv-input wv-input--compact pl-8"
              />
            </div>
          )}
        </div>

        {filteredAssessments.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-extrabold text-ink">
              {recruiterAssessments.length === 0
                ? 'No candidate assessments saved yet'
                : 'No candidate assessments match your filter'}
            </p>
            <p className="text-xs text-muted max-w-md mx-auto">
              Evaluate a candidate against a job description to save verified strengths, evidence gaps, and interview questions.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/app/assess')}
                className="wv-btn wv-btn--compact wv-btn--primary"
              >
                <span>Start first assessment</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full wv-table text-left border-collapse text-xs">
              <thead>
                <tr className="bg-paper-2">
                  <th className="py-3 px-5">Candidate / target</th>
                  <th className="py-3 px-3">Evaluated role</th>
                  <th className="py-3 px-3 text-right">Evidence strength</th>
                  <th className="py-3 px-3 text-right">JD match</th>
                  <th className="py-3 px-3">Classification</th>
                  <th className="py-3 px-3">Evaluated</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssessments.map((item) => (
                  <tr key={item.id} className="hover:bg-paper">
                    <td className="py-3.5 px-5">
                      <div className="font-extrabold text-ink">{item.candidateDisplayName}</div>
                      <div className="text-xs text-accent">
                        @{item.candidateUsername} | {item.targetType}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-ink">{item.jobTitle}</div>
                      <div className="text-xs text-muted">{item.roleCategory}</div>
                    </td>
                    <td className="py-3.5 px-3 text-right num font-extrabold text-ink">
                      {item.evidenceStrengthScore}/100
                    </td>
                    <td className="py-3.5 px-3 text-right num font-extrabold text-accent">
                      {item.jdMatchScore}/100
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={
                          item.guidanceClassification === 'Strong Evidence Match'
                            ? 'wv-badge-accent'
                            : item.guidanceClassification === 'Partial Evidence Match'
                            ? 'wv-badge-ink'
                            : 'wv-badge-amber'
                        }
                      >
                        {item.guidanceClassification}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 num text-muted">
                      {item.createdAt.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectSavedAssessment(item)}
                          className="wv-btn wv-btn--compact"
                        >
                          Open report
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete assessment for ${item.candidateUsername}`}
                          onClick={() => void onDeleteAssessment(item.id)}
                          className="p-1.5 text-muted hover:text-error cursor-pointer bg-transparent border-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="wv-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-accent" aria-hidden="true" />
              <span>Saved job requisitions ({savedJobDescriptions.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/app/jobs')}
              className="text-xs font-extrabold text-accent hover:underline cursor-pointer bg-transparent border-0 p-0"
            >
              Manage requisitions
            </button>
          </div>
          {savedJobDescriptions.length === 0 ? (
            <p className="text-xs text-muted">
              Save your team’s job descriptions in Requisitions to reuse required and preferred skill weights.
            </p>
          ) : (
            <div className="divide-y divide-rule text-xs">
              {savedJobDescriptions.slice(0, 3).map((jd) => (
                <div key={jd.id} className="py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-extrabold text-ink">{jd.title}</div>
                    <div className="text-xs text-muted">
                      Required: {jd.requiredSkills.slice(0, 4).join(', ') || 'None'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/app/assess')}
                    className="wv-btn wv-btn--compact shrink-0"
                  >
                    Evaluate
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="wv-plate p-6 space-y-3 text-xs flex flex-col justify-between">
          <div className="space-y-2">
            <div className="font-extrabold text-plate-ink flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-accent-2" aria-hidden="true" />
              <span>Public repository and profile lookup</span>
            </div>
            <p className="text-plate-muted leading-relaxed">
              Inspect a candidate’s repository tree or commit attribution ratio without selecting a job description first.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/app/inspector')}
              className="wv-btn wv-btn--compact border-plate-rule text-plate-ink hover:bg-plate-2"
            >
              <span>Open public inspector</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
