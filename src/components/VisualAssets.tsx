import React from 'react';
import {
  FlaskConical,
  GitBranch,
  ShieldCheck,
  Box,
  FileCode,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

/**
 * 1. Sample Product Inspection Board (for Landing Hero data-slot="hero")
 * Styled strictly in Wayfind dark signage plates with square 2px ink borders
 * and tabular amber figures on ink. No fake browser chrome.
 */
export const HeroEvidenceIllustration: React.FC = () => (
  <div className="wv-plate p-6 space-y-5 select-none">
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-plate-rule">
      <div>
        <div className="text-xs text-plate-muted">Sample repository audit</div>
        <div className="text-lg font-extrabold text-plate-ink mt-1">
          example-org / telemetry-api
        </div>
      </div>
      <span className="wv-badge-accent">Sample output</span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-3 border border-plate-rule divide-y sm:divide-y-0 sm:divide-x divide-plate-rule">
      <div className="p-3">
        <div className="text-xs text-plate-muted">Authored commits</div>
        <div className="wv-plate-figure text-2xl mt-1">842 / 920</div>
      </div>
      <div className="p-3">
        <div className="text-xs text-plate-muted">Repository status</div>
        <div className="text-lg font-extrabold text-plate-ink mt-1">Original tree</div>
      </div>
      <div className="p-3">
        <div className="text-xs text-plate-muted">Vendor noise</div>
        <div className="wv-plate-figure text-2xl mt-1">0 files</div>
      </div>
    </div>

    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-plate-muted">
        <span>Skill verification ledger</span>
        <span>4 sample technologies</span>
      </div>

      <div className="divide-y divide-plate-rule border-t border-b border-plate-rule">
        {[
          {
            name: 'TypeScript',
            evidence: '48 source files | 842 authored commits',
            band: 'Strong Evidence',
            score: 94,
          },
          {
            name: 'React',
            evidence: '31 component files | 512 authored commits',
            band: 'Strong Evidence',
            score: 88,
          },
          {
            name: 'PostgreSQL & SQL',
            evidence: '18 migration files | 118 authored commits',
            band: 'Moderate Evidence',
            score: 76,
          },
          {
            name: 'Docker & CI/CD',
            evidence: '2 container configs | workflow present',
            band: 'Moderate Evidence',
            score: 64,
          },
        ].map((row) => (
          <div
            key={row.name}
            className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-plate-ink">{row.name}</div>
              <div className="text-xs text-plate-muted truncate">{row.evidence}</div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <span className="text-xs text-plate-ink border border-plate-rule px-2 py-0.5">
                {row.band}
              </span>
              <span className="wv-plate-figure text-lg w-16 text-right">
                {row.score}/100
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>

    <div className="flex items-center justify-between text-xs text-plate-muted pt-1">
      <span>Five-signal commit attribution</span>
      <span>Sample layout preview</span>
    </div>
  </div>
);

/**
 * 2. Sequential 4-Stage Flow List (real <ol>, Wayfind joined bordered cells)
 */
export const PipelineFlowIllustration: React.FC = () => (
  <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink bg-paper-3 list-none m-0 p-0">
    {[
      {
        title: 'Inspect public URL',
        detail: 'Paste any public GitHub profile or repository link.',
      },
      {
        title: 'Isolate noise',
        detail: 'Excludes forked repos, lockfiles, and vendor directories.',
      },
      {
        title: 'Attribute commits',
        detail: 'Verifies patches authored by the candidate email.',
      },
      {
        title: 'Score role fit',
        detail: 'Maps verified code signals directly against job criteria.',
      },
    ].map((item, idx) => (
      <li key={item.title} className="p-6 flex flex-col justify-between gap-4">
        <span className="text-2xl font-extrabold text-ink num">0{idx + 1}</span>
        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold text-ink">{item.title}</h3>
          <p className="text-xs text-muted leading-relaxed">{item.detail}</p>
        </div>
      </li>
    ))}
  </ol>
);

/**
 * 3. Minimal Wayfind Empty-State Marker
 */
export const EmptyInspectionIllustration: React.FC = () => (
  <div className="p-4 border-2 border-ink bg-paper-2 inline-flex flex-col items-center justify-center gap-2 select-none">
    <FileCode className="w-6 h-6 text-ink" aria-hidden="true" />
    <span className="text-xs font-medium text-ink">Awaiting source URL</span>
  </div>
);

/**
 * 4. Wayfind Square Horizontal Meter Bar
 */
export const EvidenceMeterBar: React.FC<{
  score: number;
  max?: number;
  label?: string;
  tone?: 'teal' | 'muted' | 'amber' | 'neutral';
  band?: string;
  showValue?: boolean;
}> = ({ score, max = 100, label, tone, band, showValue = true }) => {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((score / safeMax) * 100)));

  let barFill = 'bg-muted';
  if (tone === 'teal') {
    barFill = 'bg-accent';
  } else if (tone === 'muted') {
    barFill = 'bg-ink';
  } else if (tone === 'amber') {
    barFill = 'bg-accent-2';
  } else if (tone === 'neutral') {
    barFill = 'bg-muted';
  } else {
    const isStrong = band === 'Strong Evidence' || (!band && pct >= 75);
    const isModerate = band === 'Moderate Evidence' || (!band && pct >= 50 && pct < 75);
    const isWeak = band === 'Weak Evidence' || (!band && pct >= 25 && pct < 50);
    barFill = isStrong
      ? 'bg-accent'
      : isModerate
      ? 'bg-ink'
      : isWeak
      ? 'bg-accent-2'
      : 'bg-muted';
  }

  if (label) {
    return (
      <div className="space-y-1.5 w-full">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-ink-2 font-medium truncate">{label}</span>
          {showValue && (
            <span className="font-extrabold num text-ink shrink-0">
              {score}/{safeMax}
            </span>
          )}
        </div>
        <div className="w-full h-2.5 border border-ink bg-paper-2 overflow-hidden">
          <div className={`h-full ${barFill}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 h-2 border border-ink bg-paper-2 overflow-hidden">
        <div className={`h-full ${barFill}`} style={{ width: `${pct}%` }} />
      </div>
      {showValue && (
        <span className="text-xs font-medium num text-ink w-14 text-right shrink-0">
          {score}/{safeMax}
        </span>
      )}
    </div>
  );
};

/**
 * 5. Wayfind Figure Plate ("A figure as a sign")
 * Replaces generated circular SVG rings with Wayfind's iconic 2px ink signage plate
 * holding bold tabular amber numerals on dark ink.
 */
export const MatchScoreRing: React.FC<{
  score: number;
  size?: number;
  label?: string;
  strokeWidth?: number;
  sublabel?: string;
  customColor?: string;
}> = ({ score, size = 80, label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const isCompact = size < 70;

  return (
    <div
      className={`wv-plate inline-flex flex-col items-center justify-center shrink-0 text-center ${
        isCompact ? 'px-2.5 py-2 min-w-16' : 'px-4 py-3 min-w-24'
      }`}
    >
      <span
        className={`wv-plate-figure leading-none ${
          size >= 100 ? 'text-3xl' : isCompact ? 'text-base' : 'text-2xl'
        }`}
      >
        {clamped}
      </span>
      <span className="text-xs text-plate-muted mt-1 leading-none">
        {label || '/ 100'}
      </span>
      {sublabel && (
        <span className="text-xs text-plate-ink mt-1 truncate max-w-full">
          {sublabel}
        </span>
      )}
    </div>
  );
};

/**
 * 6. Wayfind Requirement Coverage Stacked Bar (data-viz.md: parts of a whole -> stacked bar)
 */
export const RequirementCoverageDonut: React.FC<{
  strongCount: number;
  partialCount: number;
  missingCount: number;
  size?: number;
  title?: string;
  showLegend?: boolean;
}> = ({
  strongCount,
  partialCount,
  missingCount,
  title = 'Coverage',
  showLegend = true,
}) => {
  const total = strongCount + partialCount + missingCount;
  const pctStrong = total > 0 ? Math.round((strongCount / total) * 100) : 0;
  const pctPartial = total > 0 ? Math.round((partialCount / total) * 100) : 0;
  const pctMissing = Math.max(0, 100 - pctStrong - pctPartial);
  const metRate = total > 0 ? Math.round(((strongCount + partialCount * 0.5) / total) * 100) : 0;

  return (
    <div className="space-y-3 w-full">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted">{title}</span>
        <span className="text-xl font-extrabold num text-ink">{metRate}%</span>
      </div>

      <div
        className="w-full h-4 border-2 border-ink bg-paper-2 flex overflow-hidden"
        role="img"
        aria-label={`${title}: ${metRate} percent (${strongCount} strong, ${partialCount} partial, ${missingCount} missing)`}
      >
        {total > 0 && (
          <>
            {pctStrong > 0 && (
              <div
                className="h-full bg-accent"
                style={{ width: `${pctStrong}%` }}
                title={`Strong evidence: ${strongCount}`}
              />
            )}
            {pctPartial > 0 && (
              <div
                className="h-full bg-accent-2 border-l border-ink"
                style={{ width: `${pctPartial}%` }}
                title={`Partial evidence: ${partialCount}`}
              />
            )}
            {pctMissing > 0 && (
              <div
                className="h-full bg-paper-2 border-l border-ink"
                style={{ width: `${pctMissing}%` }}
                title={`Missing: ${missingCount}`}
              />
            )}
          </>
        )}
      </div>

      {showLegend && (
        <div className="grid grid-cols-3 gap-2 text-xs pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-accent border border-ink shrink-0" />
            <span className="text-ink-2">Strong</span>
            <span className="font-extrabold num text-ink">{strongCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-accent-2 border border-ink shrink-0" />
            <span className="text-ink-2">Partial</span>
            <span className="font-extrabold num text-ink">{partialCount}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-paper-2 border border-ink shrink-0" />
            <span className="text-muted">Gap</span>
            <span className="font-extrabold num text-ink">{missingCount}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * 7. 5-Signal Verification Scorecard Table / Plate
 */
export const EvidenceRadarChart: React.FC<{
  signals: {
    manifestSignal: number;
    sourceFilesSignal: number;
    attributedWorkSignal: number;
    multiRepoConsistency: number;
    recencyAndContinuity: number;
  };
  size?: number;
  skillName?: string;
}> = ({ signals, skillName }) => {
  const axes = [
    {
      label: 'Author commit attribution',
      value: signals.attributedWorkSignal,
      max: 30,
      description: 'Patches and blame matched to author identity',
    },
    {
      label: 'Source code files',
      value: signals.sourceFilesSignal,
      max: 25,
      description: 'Direct non-vendor source tree usage',
    },
    {
      label: 'Dependency manifest',
      value: signals.manifestSignal,
      max: 15,
      description: 'Declared package or config specification',
    },
    {
      label: 'Multi-repo consistency',
      value: signals.multiRepoConsistency,
      max: 15,
      description: 'Independent repositories confirming skill',
    },
    {
      label: 'Recency and continuity',
      value: signals.recencyAndContinuity,
      max: 15,
      description: 'Sustained commits across separate dates',
    },
  ];

  const totalPoints = Object.values(signals).reduce((a, b) => a + b, 0);

  return (
    <div className="w-full space-y-4 text-left">
      <div className="wv-plate p-4 flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-extrabold text-plate-ink">
            {skillName ? `${skillName} signal ledger` : 'Five-signal ledger'}
          </div>
          <div className="text-xs text-plate-muted mt-0.5">
            Weighted repository verification model
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className="wv-plate-figure text-2xl">{totalPoints}</span>
          <span className="text-xs text-plate-muted"> / 100</span>
        </div>
      </div>

      <div className="divide-y divide-rule border-t border-b border-rule">
        {axes.map((axis) => {
          const pct = Math.min(100, Math.round((axis.value / axis.max) * 100));
          return (
            <div key={axis.label} className="py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink truncate">{axis.label}</span>
                <span className="font-extrabold num text-ink shrink-0">
                  {axis.value} / {axis.max}
                </span>
              </div>
              <div className="w-full h-2 border border-ink bg-paper-2 overflow-hidden">
                <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
              <div className="text-xs text-muted truncate">{axis.description}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 8. Tech Stack Distribution Stacked Bar (data-viz.md: one accent ramp + neutral context)
 */
const SERIES_CLASSES = [
  'bg-accent',
  'bg-plate',
  'bg-ink-2',
  'bg-accent-2',
  'bg-muted',
  'bg-rule',
];

export const TechStackDistributionBar: React.FC<{
  items: Array<{
    name: string;
    percentage?: number;
    count?: number;
    color?: string;
  }>;
  title?: string;
}> = ({ items, title = 'Detected technologies' }) => {
  if (items.length === 0) return null;

  const totalCount = items.reduce((acc, i) => acc + (i.count || i.percentage || 1), 0);
  const normalized = items.map((item, index) => {
    const rawVal = item.percentage ?? (item.count ? (item.count / totalCount) * 100 : 0);
    const pct = Math.max(1, Math.round(rawVal));
    const fillClass = SERIES_CLASSES[index % SERIES_CLASSES.length];
    return { ...item, pct, fillClass };
  });

  return (
    <div className="space-y-3 w-full">
      {title && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-extrabold text-ink">{title}</span>
          <span className="text-muted num">{normalized.length} detected</span>
        </div>
      )}

      <div className="w-full h-3.5 border-2 border-ink bg-paper-2 overflow-hidden flex">
        {normalized.map((item, idx) => (
          <div
            key={item.name}
            title={`${item.name}: ${item.pct}%`}
            style={{ width: `${item.pct}%` }}
            className={`h-full ${item.fillClass} ${idx > 0 ? 'border-l border-ink' : ''}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        {normalized.slice(0, 6).map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 border border-ink shrink-0 ${item.fillClass}`} />
            <span className="font-medium text-ink">{item.name}</span>
            <span className="text-muted num">{item.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * 9. Authorship Attribution Signage Plate
 */
export const AuthorshipAttributionGauge: React.FC<{
  ownerCommits: number;
  totalCommits: number;
  ownerLogin: string;
  distinctAuthorsCount?: number;
}> = ({ ownerCommits, totalCommits, ownerLogin }) => {
  const safeTotal = Math.max(1, totalCommits);
  const ratio = Math.min(100, Math.round((ownerCommits / safeTotal) * 100));
  const externalCommits = Math.max(0, safeTotal - ownerCommits);

  const isHighConfidence = ratio >= 70;
  const isModerate = ratio >= 40 && ratio < 70;

  return (
    <div className="wv-plate p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-sm font-extrabold text-plate-ink">Authorship attribution</span>
          <span className={isHighConfidence ? 'wv-badge-accent' : 'wv-badge-amber'}>
            {isHighConfidence
              ? 'High authorship'
              : isModerate
              ? 'Collaborative'
              : 'External dominant'}
          </span>
        </div>
        <p className="text-xs text-plate-muted">
          @{ownerLogin} authored <strong className="text-plate-ink num">{ownerCommits}</strong> of{' '}
          <span className="num">{safeTotal}</span> sampled commits across this codebase.
        </p>
      </div>

      <div className="w-full sm:w-64 shrink-0 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="wv-plate-figure">{ratio}% @{ownerLogin}</span>
          <span className="text-plate-muted num">{100 - ratio}% external</span>
        </div>
        <div className="w-full h-3 border border-plate-rule bg-plate-2 flex overflow-hidden">
          <div className="bg-accent h-full" style={{ width: `${ratio}%` }} />
        </div>
        <div className="flex items-center justify-between text-xs text-plate-muted num">
          <span>{ownerCommits} owner</span>
          <span>{externalCommits} other</span>
        </div>
      </div>
    </div>
  );
};

/**
 * 10. Wayfind Repository Health Row (joined 2px bordered square cells)
 */
export const EngineeringRigorGrid: React.FC<{
  hasTests: boolean;
  testFilesCount?: number;
  hasCiCd: boolean;
  hasContainer: boolean;
  hasTypes: boolean;
  manifestsCount?: number;
}> = ({
  hasTests,
  testFilesCount = 0,
  hasCiCd,
  hasContainer,
  hasTypes,
  manifestsCount = 1,
}) => {
  const items = [
    {
      label: 'Automated tests',
      status: hasTests ? `${testFilesCount || 1} suites` : 'Untested',
      active: hasTests,
      Icon: FlaskConical,
    },
    {
      label: 'CI/CD pipeline',
      status: hasCiCd ? 'Active' : 'Missing',
      active: hasCiCd,
      Icon: GitBranch,
    },
    {
      label: 'Type safety',
      status: hasTypes ? 'Strict types' : 'Dynamic',
      active: hasTypes,
      Icon: ShieldCheck,
    },
    {
      label: 'Containerization',
      status: hasContainer ? 'Docker present' : 'None',
      active: hasContainer,
      Icon: Box,
    },
    {
      label: 'Package manifest',
      status: manifestsCount ? `${manifestsCount} detected` : 'None',
      active: Boolean(manifestsCount),
      Icon: FileCode,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 border-2 border-ink divide-y sm:divide-y-0 sm:divide-x-2 divide-ink bg-paper-3 w-full">
      {items.map((item) => {
        const Icon = item.Icon;
        return (
          <div key={item.label} className="p-3.5 flex items-start gap-2.5 min-w-0">
            <Icon
              className={`w-4 h-4 shrink-0 mt-0.5 ${item.active ? 'text-accent' : 'text-muted'}`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink truncate">{item.label}</div>
              <div className="mt-1">
                {item.active ? (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-success num">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.status}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-muted num">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{item.status}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
