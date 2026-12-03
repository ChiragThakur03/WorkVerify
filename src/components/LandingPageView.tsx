import React, { useState } from 'react';
import { HeroEvidenceIllustration } from './VisualAssets';
import { ThemeToggleButton } from './ThemeToggleButton';
import { AppTheme } from '../lib/themeManager';

interface LandingPageViewProps {
  onNavigate: (path: string) => void;
  onAnalyzeUrl?: (url: string) => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const FAQS = [
  {
    q: 'How does WorkVerify score a GitHub URL?',
    a: 'Five weighted signals combine per skill: package manifests (15), non-vendor source files (25), authored commit patches (30), multi-repo spread (15), and active date span (15).',
  },
  {
    q: 'What happens to forked repositories and lockfiles?',
    a: 'Forks stay isolated from candidate ownership totals unless commits match the target author. Lockfiles, node_modules, build artifacts, and minified bundles are stripped before analysis.',
  },
  {
    q: 'Can recruiters inspect a developer without an account?',
    a: 'Yes. The public URL inspector runs on any public GitHub profile or repository URL immediately, and developers decide later whether to publish a workspace profile.',
  },
  {
    q: 'Does WorkVerify measure private company repositories?',
    a: 'Public URLs inspect only public GitHub trees and commit metadata. Signed-in developers can connect OAuth selectively and disconnect or delete local records anytime.',
  },
];

export const LandingPageView: React.FC<LandingPageViewProps> = ({
  onNavigate,
  onAnalyzeUrl,
  theme,
  onToggleTheme,
}) => {
  const [heroUrl, setHeroUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [perspectiveTab, setPerspectiveTab] = useState<'developer' | 'recruiter'>('developer');
  const [activeTourStage, setActiveTourStage] = useState<0 | 1 | 2>(0);
  const [showBoundaries, setShowBoundaries] = useState(false);

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = heroUrl.trim();
    if (!cleaned) {
      setUrlError('Enter a public GitHub profile or repository link first.');
      return;
    }
    setUrlError('');
    if (onAnalyzeUrl) {
      onAnalyzeUrl(cleaned);
    } else {
      onNavigate('/analyze');
    }
  };

  const scrollToSection = (
    e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    sectionId: string
  ) => {
    e.preventDefault();
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${sectionId}`);
    }
  };

  const tourStages = [
    {
      num: '01',
      title: 'Isolate authored code',
      summary: 'Filters out forked boilerplate, lockfiles, and single-line spam edits.',
      metricLabel: 'Exclusion filter',
      metricValue: 'Locks & forks isolated',
      detailLine: 'package-lock.json, yarn.lock, /dist trees omitted',
    },
    {
      num: '02',
      title: 'Attribute real commits',
      summary: 'Matches git commit author metadata directly against repository files.',
      metricLabel: 'Authorship check',
      metricValue: 'Commit email + diff size',
      detailLine: 'Separates core builders from fork maintainers',
    },
    {
      num: '03',
      title: 'Match job criteria',
      summary: 'Scores required and preferred stack skills across non-forked projects.',
      metricLabel: 'Scoring split',
      metricValue: '60 req + 15 pref + 25 depth',
      detailLine: 'Generates targeted technical interview prompts',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 z-50 px-4 py-2 bg-plate text-plate-ink border-2 border-ink font-extrabold text-xs"
      >
        Skip to content
      </a>

      {/* Floating Pill Nav (drawn nav shape) */}
      <header className="sticky top-0 z-30 py-4">
        <div className="container">
          <div className="flex items-center justify-between gap-4 px-5 py-2.5 bg-paper-3 border-2 border-ink rounded-full">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              aria-label="WorkVerify home"
              className="flex items-center gap-2.5 text-base font-extrabold text-ink whitespace-nowrap shrink-0 no-underline"
            >
              <span className="w-7 h-7 bg-plate text-plate-ink inline-flex items-center justify-center font-extrabold text-xs">
                W
              </span>
              <span>WorkVerify</span>
            </a>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-xs font-medium text-ink-2"
            >
              <a
                href="#who-it-is-for"
                onClick={(e) => scrollToSection(e, 'who-it-is-for')}
                className="hover:text-accent no-underline whitespace-nowrap shrink-0"
              >
                Who it serves
              </a>
              <a
                href="#how-it-works"
                onClick={(e) => scrollToSection(e, 'how-it-works')}
                className="hover:text-accent no-underline whitespace-nowrap shrink-0"
              >
                How it works
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/analyze')}
                className="hover:text-accent whitespace-nowrap shrink-0 cursor-pointer bg-transparent border-0 p-0 text-inherit"
              >
                Public inspector
              </button>
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggleButton theme={theme} onToggle={onToggleTheme} compact />
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="wv-btn wv-btn--compact whitespace-nowrap"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/signup')}
                className="wv-btn wv-btn--compact whitespace-nowrap"
              >
                Start free
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* 1. Counter Hero (visible within 1280x800, 7 words h1, 12 words lead) */}
        <section className="py-10 sm:py-16 border-b-2 border-ink">
          <div className="container">
            <div className="wv-hero-split">
              <div className="space-y-6">
                <h1 className="text-ink">
                  Proof of real software work.
                </h1>

                <p className="lead text-ink-2">
                  Verify developer skills directly from GitHub repositories, authored commits, and manifests.
                </p>

                <form onSubmit={handleHeroSubmit} noValidate className="space-y-2 max-w-xl pt-1">
                  <label
                    htmlFor="landing-public-url-input"
                    className="block text-xs font-medium text-muted"
                  >
                    Inspect any public GitHub repository or profile URL
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="landing-public-url-input"
                      name="githubUrl"
                      type="text"
                      value={heroUrl}
                      onChange={(e) => setHeroUrl(e.target.value)}
                      onInput={() => urlError && setUrlError('')}
                      placeholder="https://github.com/owner/repo"
                      aria-invalid={Boolean(urlError)}
                      aria-describedby="hero-url-help"
                      className="wv-input flex-1"
                    />
                    <button
                      type="submit"
                      className="wv-btn wv-btn--primary shrink-0"
                    >
                      Inspect URL
                    </button>
                  </div>
                  <p
                    id="hero-url-help"
                    aria-live="polite"
                    className={`text-xs min-h-[1lh] ${urlError ? 'text-error font-medium' : 'text-muted'}`}
                  >
                    {urlError || 'Public GitHub links require no login or token.'}
                  </p>
                </form>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigate('/signup')}
                    className="wv-btn"
                  >
                    Create workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/analyze')}
                    className="wv-btn"
                  >
                    Open example audit
                  </button>
                </div>
              </div>

              <div
                data-slot="hero"
                data-kind="product"
                data-alt="Live repository inspection ledger showing skill attribution and commit proof"
              >
                <HeroEvidenceIllustration />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Switcher: Developer Proof vs Hiring Audit */}
        <section id="who-it-is-for" className="py-20 bg-paper-2 border-b-2 border-ink scroll-mt-24">
          <div className="container space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3">
                <h2>Two views from one scan.</h2>
                <p className="lead text-muted">
                  Developers prove original code while recruiters verify role alignment.
                </p>
              </div>

              <div
                className="inline-flex border-2 border-ink divide-x-2 divide-ink self-start shrink-0"
                role="tablist"
                aria-label="Workspace perspective"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={perspectiveTab === 'developer'}
                  onClick={() => setPerspectiveTab('developer')}
                  className={`px-4 py-2.5 text-xs font-extrabold cursor-pointer ${
                    perspectiveTab === 'developer'
                      ? 'bg-plate text-plate-ink'
                      : 'bg-paper-3 text-ink hover:bg-paper'
                  }`}
                >
                  Developer workspace
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={perspectiveTab === 'recruiter'}
                  onClick={() => setPerspectiveTab('recruiter')}
                  className={`px-4 py-2.5 text-xs font-extrabold cursor-pointer ${
                    perspectiveTab === 'recruiter'
                      ? 'bg-plate text-plate-ink'
                      : 'bg-paper-3 text-ink hover:bg-paper'
                  }`}
                >
                  Hiring assessment
                </button>
              </div>
            </div>

            {perspectiveTab === 'developer' ? (
              <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink bg-paper-3">
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Skill evidence breakdown</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Every skill traces directly to package declarations, source paths, and authored patches.
                  </p>
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Job match readiness</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Paste a job description to rank strong evidence against missing engineering signals.
                  </p>
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Private until published</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Workspaces start private and publish only when you copy a shareable recruiter link.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 border-2 border-ink divide-y md:divide-y-0 md:divide-x-2 divide-ink bg-paper-3">
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Fork and template isolation</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Borrowed repositories stay separated so cloned tutorials never inflate candidate scores.
                  </p>
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Weighted 100-point rubric</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Evaluates required skills (60), preferred skills (15), and commit depth (25).
                  </p>
                </div>
                <div className="p-6 space-y-2">
                  <h3 className="text-base font-extrabold text-ink">Code-grounded questions</h3>
                  <p className="text-xs text-muted leading-relaxed">
                    Derives technical interview prompts from the candidate’s actual files and commits.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Pinned Workbench Tour */}
        <section id="how-it-works" className="py-24 scroll-mt-24">
          <div className="container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
                <h2>Inspect code in three passes.</h2>
                <p className="lead text-muted">
                  Each URL passes repository normalization, authorship checks, and rubric mapping.
                </p>

                <div className="wv-plate p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-plate-rule pb-3">
                    <span className="text-xs text-plate-muted">
                      Active inspection stage
                    </span>
                    <span className="wv-badge-amber">
                      Pass {tourStages[activeTourStage].num}
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-plate-ink">
                    {tourStages[activeTourStage].title}
                  </div>
                  <div className="pt-2 space-y-1">
                    <div className="text-xs text-plate-muted">
                      {tourStages[activeTourStage].metricLabel}
                    </div>
                    <div className="wv-plate-figure text-lg">
                      {tourStages[activeTourStage].metricValue}
                    </div>
                    <div className="text-xs text-plate-muted pt-1">
                      {tourStages[activeTourStage].detailLine}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <ol className="divide-y-2 divide-ink border-t-2 border-b-2 border-ink list-none m-0 p-0">
                  {tourStages.map((stage, idx) => {
                    const isSelected = activeTourStage === idx;
                    return (
                      <li key={stage.num}>
                        <button
                          type="button"
                          onClick={() => setActiveTourStage(idx as 0 | 1 | 2)}
                          className={`w-full text-left py-7 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer ${
                            isSelected ? 'bg-paper-3' : 'hover:bg-paper-2'
                          }`}
                        >
                          <div className="flex items-baseline gap-5">
                            <span className="text-2xl font-extrabold num text-accent shrink-0">
                              {stage.num}
                            </span>
                            <div className="space-y-1">
                              <h3 className="text-lg font-extrabold text-ink">{stage.title}</h3>
                              <p className="text-xs text-muted">{stage.summary}</p>
                            </div>
                          </div>
                          <span className="text-xs font-extrabold text-ink shrink-0">
                            {isSelected ? 'Viewing' : 'Inspect pass'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Spec Table: Signal & Noise Separation */}
        <section id="signals-table" className="py-24 bg-paper-2 border-t-2 border-b-2 border-ink scroll-mt-24">
          <div className="container space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-6">
                <h2>What counts as real proof.</h2>
              </div>
              <div className="lg:col-span-6">
                <p className="lead text-muted">
                  Deterministic gates stop shallow clones and config bloat from scoring high.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto bg-paper-3 border-2 border-ink p-4 sm:p-6">
              <table className="w-full wv-table text-xs">
                <thead>
                  <tr>
                    <th className="py-3 pr-4">Artifact or commit</th>
                    <th className="py-3 px-4">Evaluation treatment</th>
                    <th className="py-3 pl-4 text-right">Maximum points</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-4 pr-4 font-extrabold text-ink">Substantive author commits</td>
                    <td className="py-4 px-4 text-muted">Counted across non-forked source files</td>
                    <td className="py-4 pl-4 text-right font-extrabold num text-ink">30 pts</td>
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-extrabold text-ink">Non-vendor implementation files</td>
                    <td className="py-4 px-4 text-muted">Mapped per skill across original trees</td>
                    <td className="py-4 pl-4 text-right font-extrabold num text-ink">25 pts</td>
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-extrabold text-ink">Dependency manifests</td>
                    <td className="py-4 px-4 text-muted">Supporting signal only, capped without code</td>
                    <td className="py-4 pl-4 text-right font-extrabold num text-ink">15 pts</td>
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-extrabold text-ink">Forked repo without own commits</td>
                    <td className="py-4 px-4 text-muted">Isolated and excluded from skill totals</td>
                    <td className="py-4 pl-4 text-right font-extrabold num text-ink">0 pts</td>
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-extrabold text-ink">Lockfiles, builds, minified bundles</td>
                    <td className="py-4 px-4 text-muted">Filtered out before scanning technologies</td>
                    <td className="py-4 pl-4 text-right font-extrabold num text-ink">Excluded</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowBoundaries(!showBoundaries)}
                className="wv-btn wv-btn--compact whitespace-nowrap"
              >
                {showBoundaries ? 'Hide verification boundaries' : 'View verification boundaries'}
              </button>
              {showBoundaries && (
                <div className="p-4 bg-paper-3 border-2 border-ink text-xs text-muted leading-relaxed">
                  Public URL inspection reads public repository trees and commit logs without OAuth.
                  Private corporate repositories are excluded unless a developer connects selectively.
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. Conversational FAQ Rows */}
        <section className="py-24">
          <div className="container">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4 space-y-3">
                <h2>Direct answers.</h2>
                <p className="text-xs text-muted">
                  How authorship isolation and scoring work across workspaces.
                </p>
              </div>
              <div className="lg:col-span-8 divide-y divide-rule border-t-2 border-b-2 border-ink">
                {FAQS.map((item) => (
                  <div key={item.q} className="py-6 space-y-2">
                    <h3 className="text-base font-extrabold text-ink">{item.q}</h3>
                    <p className="text-xs text-muted leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer: Index Columns on dark Wayfind ink plate */}
      <footer className="wv-plate border-t-2 border-ink py-16">
        <div className="container space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-plate-rule">
            <div className="md:col-span-5 space-y-3">
              <div className="text-xl font-extrabold text-plate-ink">WorkVerify</div>
              <p className="text-xs text-plate-muted max-w-sm">
                Technical skill verification anchored to authored GitHub repositories and commits.
              </p>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
              <div className="space-y-2.5">
                <div className="font-extrabold text-plate-ink">Public tools</div>
                <ul className="space-y-2 list-none m-0 p-0 text-plate-muted">
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('/analyze')}
                      className="hover:text-plate-ink cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      Public URL inspector
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('/applicant')}
                      className="hover:text-plate-ink cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      Job match check
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('/recruiter/assessment')}
                      className="hover:text-plate-ink cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      Candidate assessment
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="font-extrabold text-plate-ink">Account</div>
                <ul className="space-y-2 list-none m-0 p-0 text-plate-muted">
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('/signup')}
                      className="hover:text-plate-ink cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      Create workspace
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('/login')}
                      className="hover:text-plate-ink cursor-pointer bg-transparent border-0 p-0 text-left"
                    >
                      Sign in
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="font-extrabold text-plate-ink">Verification</div>
                <ul className="space-y-2 list-none m-0 p-0 text-plate-muted">
                  <li>
                    <a
                      href="#how-it-works"
                      onClick={(e) => scrollToSection(e, 'how-it-works')}
                      className="hover:text-plate-ink no-underline"
                    >
                      How it works
                    </a>
                  </li>
                  <li>
                    <a
                      href="#who-it-is-for"
                      onClick={(e) => scrollToSection(e, 'who-it-is-for')}
                      className="hover:text-plate-ink no-underline"
                    >
                      Who it is for
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-plate-muted">
            <span>WorkVerify skill evidence platform</span>
            <span>Private workspaces by default</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
