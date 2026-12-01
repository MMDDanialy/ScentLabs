import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Compass,
  FlaskConical,
  Info,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  getLocalizedEvaluationLabel,
  getLocalizedEvaluationReport,
} from '../i18n/engineLocalization';
import type {
  BalanceReport,
  BlendSelection,
  FormulationEvaluationReport,
  ScentProfile,
} from '../types/fragrance';

interface FragranceEvaluationPageProps {
  selection: BlendSelection;
  balance: BalanceReport;
  report: FormulationEvaluationReport;
  scentProfile: ScentProfile | null;
  onReturnToLab: () => void;
  onGoToDiscovery: () => void;
}

export const FragranceEvaluationPage: React.FC<FragranceEvaluationPageProps> = ({
  selection,
  balance,
  report,
  scentProfile,
  onReturnToLab,
  onGoToDiscovery,
}) => {
  const { locale, dict, formatNumber, getNoteName, getLayerLabel } = useI18n();
  const loc = getLocalizedEvaluationReport(locale, report);

  const [aiNote, setAiNote] = useState<string | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const selectionKey = JSON.stringify(selection);

  useEffect(() => {
    setAiNote(null);
  }, [selectionKey, locale]);

  const handleRequestSpecialistAi = async () => {
    if (report.isEmpty) return;
    setIsAiLoading(true);
    try {
      const res = await fetch('/api/evaluation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selection,
          scentProfile,
          locale,
          includeAi: true,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          report?: FormulationEvaluationReport;
        };
        if (data.report?.aiCommentary) {
          setAiNote(data.report.aiCommentary);
        }
      }
    } catch {
      // Deterministic evaluation stays authoritative
    } finally {
      setIsAiLoading(false);
    }
  };

  if (report.isEmpty) {
    return (
      <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-16">
        <div className="p-10 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border-gold-soft)] text-center space-y-4">
          <FlaskConical className="w-8 h-8 text-[var(--vpl-accent)] mx-auto" aria-hidden="true" />
          <h1 className="font-serif text-3xl font-semibold text-[var(--vpl-text)]">
            {dict.evaluationPage.emptyTitle}
          </h1>
          <p className="text-sm text-[var(--vpl-text-muted)] max-w-md mx-auto leading-relaxed">
            {dict.evaluationPage.emptyDescription}
          </p>
          <button
            type="button"
            onClick={onReturnToLab}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--vpl-accent)] text-[var(--vpl-accent-text-on-fill)] text-sm font-semibold hover:bg-[var(--vpl-accent-hover)] transition-colors cursor-pointer"
          >
            <span>{dict.evaluationPage.goToLab}</span>
          </button>
        </div>
      </div>
    );
  }

  const dimensions = [
    {
      key: 'structural',
      title: dict.evaluationPage.dimStructural,
      dim: report.structuralQuality,
      explanation: loc.structuralExplanation,
      methodology: loc.structuralMethodology,
    },
    {
      key: 'harmony',
      title: dict.evaluationPage.dimHarmony,
      dim: report.olfactoryHarmony,
      explanation: loc.harmonyExplanation,
      methodology: loc.harmonyMethodology,
    },
    {
      key: 'performance',
      title: dict.evaluationPage.dimPerformance,
      dim: report.formulationPerformance,
      explanation: loc.performanceExplanation,
      methodology: loc.performanceMethodology,
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-8 pb-20 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[var(--vpl-border)]">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--vpl-accent)]">
            {dict.evaluationPage.eyebrow}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--vpl-text)] mt-1">
            {dict.evaluationPage.title}
          </h1>
          <p className="text-sm text-[var(--vpl-text-body)] mt-1.5 max-w-[72ch]">
            {dict.evaluationPage.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleRequestSpecialistAi()}
            disabled={isAiLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--vpl-border-gold)] bg-[var(--vpl-accent-soft)] text-xs font-semibold text-[var(--vpl-text)] hover:bg-[var(--vpl-accent)] hover:text-[var(--vpl-accent-text-on-fill)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isAiLoading
                ? dict.evaluationPage.refreshingSpecialist
                : dict.evaluationPage.refreshSpecialist}
            </span>
          </button>

          <button
            type="button"
            onClick={onReturnToLab}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--vpl-border-strong)] text-xs font-medium text-[var(--vpl-text-secondary)] hover:border-[var(--vpl-accent)] hover:text-[var(--vpl-text)] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
            <span>{dict.evaluationPage.returnToLab}</span>
          </button>
        </div>
      </div>

      {/* Overall Summary & Intentionality Classification */}
      <section className="p-5 sm:p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border-gold-soft)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono uppercase text-[var(--vpl-accent)]">
            {dict.evaluationPage.intentionalityTitle}: {loc.archetypeLabel}
          </div>
          <p className="text-base font-medium text-[var(--vpl-text)]">{loc.overallSummary}</p>
          <p className="text-xs text-[var(--vpl-text-muted)] leading-relaxed">
            {loc.archetypeNote}
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-[var(--vpl-text-muted)] shrink-0 tabular-nums">
          <span>
            {getLayerLabel('top')} {formatNumber(balance.pyramid.top)}%
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {getLayerLabel('heart')} {formatNumber(balance.pyramid.heart)}%
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {getLayerLabel('base')} {formatNumber(balance.pyramid.base)}%
          </span>
        </div>
      </section>

      {aiNote && (
        <section className="p-5 rounded-xl bg-[var(--vpl-accent-soft)] border border-[var(--vpl-border-gold)] space-y-1.5">
          <div className="text-xs font-mono uppercase text-[var(--vpl-accent)]">
            {dict.evaluationPage.aiSpecialistTitle}
          </div>
          <p className="text-sm text-[var(--vpl-text)] leading-relaxed">{aiNote}</p>
        </section>
      )}

      {/* 3 Independent Technical Dimension Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5" data-testid="evaluation-dimensions-grid">
        {dimensions.map((item) => (
          <article
            key={item.key}
            data-testid={`eval-dimension-${item.key}`}
            className="p-5 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[var(--vpl-text)]">
                    {item.title}
                  </h2>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-gold-soft)] text-[11px] font-mono text-[var(--vpl-accent)]">
                    {getLocalizedEvaluationLabel(locale, item.dim.label)}
                  </span>
                </div>
                <div className="text-end shrink-0">
                  <span className="font-mono text-3xl font-semibold text-[var(--vpl-accent)] tabular-nums">
                    {formatNumber(item.dim.score)}
                  </span>
                  <span className="text-xs font-mono text-[var(--vpl-text-muted)]">/100</span>
                </div>
              </div>

              <p className="text-xs text-[var(--vpl-text-body)] leading-relaxed">
                {item.explanation}
              </p>

              {/* Performance Metric Sub-Breakdown */}
              {item.key === 'performance' && (
                <div className="p-3 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] space-y-2.5">
                  {(
                    [
                      [
                        dict.evaluationPage.volatilityLabel,
                        report.formulationPerformance.volatilityIndex,
                      ],
                      [
                        dict.evaluationPage.tenacityProxyLabel,
                        report.formulationPerformance.longevityProxy,
                      ],
                      [
                        dict.evaluationPage.intensityLabel,
                        report.formulationPerformance.odorIntensityIndex,
                      ],
                    ] as const
                  ).map(([lbl, val]) => (
                    <div key={lbl}>
                      <div className="flex justify-between text-[11px] font-mono text-[var(--vpl-text-muted)] mb-1 tabular-nums">
                        <span>{lbl}</span>
                        <span>{formatNumber(val)}/100</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--vpl-bg-bar-track)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--vpl-accent)] rounded-full"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  <p className="text-[10px] text-[var(--vpl-text-subtle)] leading-relaxed pt-1">
                    {loc.concentrationNote}
                  </p>
                </div>
              )}

              {item.dim.strengths.length > 0 && (
                <div>
                  <div className="text-[10px] font-mono uppercase text-[var(--vpl-success)] mb-1">
                    {dict.evaluationPage.strengthsTitle}
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--vpl-text-secondary)]">
                    {item.dim.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-1.5">
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-[var(--vpl-success)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.dim.weaknesses.length > 0 && (
                <div>
                  <div className="text-[10px] font-mono uppercase text-[var(--vpl-warning)] mb-1">
                    {dict.evaluationPage.weaknessesTitle}
                  </div>
                  <ul className="space-y-1 text-xs text-[var(--vpl-text-secondary)]">
                    {item.dim.weaknesses.map((w) => (
                      <li key={w} className="flex items-start gap-1.5">
                        <AlertTriangle
                          className="w-3.5 h-3.5 text-[var(--vpl-warning)] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--vpl-border-subtle)] text-[11px] text-[var(--vpl-text-subtle)] leading-relaxed">
              <span className="font-mono uppercase text-[10px] text-[var(--vpl-text-muted)]">
                {dict.evaluationPage.methodologyTitle}:{' '}
              </span>
              {item.methodology}
            </div>
          </article>
        ))}
      </section>

      {/* Specialist Analysis & Non-Mutating Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Specialist Audit */}
        <section className="lg:col-span-7 p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-5">
          <h2 className="font-serif text-2xl font-semibold text-[var(--vpl-text)]">
            {dict.evaluationPage.specialistTitle}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--vpl-success)]">
                {dict.evaluationPage.worksWellTitle}
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--vpl-text-secondary)]">
                {report.specialistAnalysis.worksWell.length > 0 ? (
                  report.specialistAnalysis.worksWell.map((item) => (
                    <li key={item}>• {item}</li>
                  ))
                ) : (
                  <li className="text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</li>
                )}
              </ul>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] space-y-2">
              <div className="text-[11px] font-mono uppercase text-[var(--vpl-warning)]">
                {dict.evaluationPage.risksTitle}
              </div>
              <ul className="space-y-1.5 text-xs text-[var(--vpl-text-secondary)]">
                {report.specialistAnalysis.structuralRisks.length > 0 ? (
                  report.specialistAnalysis.structuralRisks.map((item) => (
                    <li key={item}>• {item}</li>
                  ))
                ) : (
                  <li className="text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</li>
                )}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-[11px] font-mono uppercase text-[var(--vpl-accent)] mb-1.5">
                {dict.evaluationPage.dominantMaterialsTitle}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {report.specialistAnalysis.dominantMaterials.length > 0 ? (
                  report.specialistAnalysis.dominantMaterials.map((m) => (
                    <span
                      key={m.noteId}
                      className="px-2.5 py-1 rounded-md bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border)] font-mono text-[11px] text-[var(--vpl-text)] tabular-nums"
                    >
                      {getNoteName(m.noteId)} ({formatNumber(m.share)}%)
                    </span>
                  ))
                ) : (
                  <span className="text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</span>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase text-[var(--vpl-text-muted)] mb-1.5">
                {dict.evaluationPage.underrepresentedTitle}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {report.specialistAnalysis.underrepresentedMaterials.length > 0 ? (
                  report.specialistAnalysis.underrepresentedMaterials.map((u) => (
                    <span
                      key={u.noteId}
                      className="px-2.5 py-1 rounded-md bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] font-mono text-[11px] text-[var(--vpl-text-secondary)] tabular-nums"
                    >
                      {getNoteName(u.noteId)} ({formatNumber(u.share)}%)
                    </span>
                  ))
                ) : (
                  <span className="text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</span>
                )}
              </div>
            </div>
          </div>

          {report.specialistAnalysis.potentialConflicts.length > 0 && (
            <div className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-warning)]/40 space-y-1">
              <div className="text-[11px] font-mono uppercase text-[var(--vpl-warning)]">
                {dict.evaluationPage.conflictsTitle}
              </div>
              <ul className="space-y-1 text-xs text-[var(--vpl-text-secondary)]">
                {report.specialistAnalysis.potentialConflicts.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--vpl-border-subtle)] space-y-1">
            <div className="text-[11px] font-mono uppercase text-[var(--vpl-text-muted)] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{dict.evaluationPage.limitationsTitle}</span>
            </div>
            <ul className="space-y-1 text-[11px] text-[var(--vpl-text-subtle)]">
              {loc.limitations.map((lim) => (
                <li key={lim}>• {lim}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Non-Mutating Guidance + Independent Personal Preference Fit */}
        <div className="lg:col-span-5 space-y-6">
          <section className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border)] space-y-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[var(--vpl-text)]">
                {dict.evaluationPage.recommendationsTitle}
              </h2>
              <p className="text-[11px] font-mono text-[var(--vpl-accent)] mt-1">
                {dict.evaluationPage.recommendationsNonMutatingNote}
              </p>
            </div>

            <div className="space-y-3" data-testid="evaluation-recommendations-list">
              {report.recommendations.length > 0 ? (
                report.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-lg bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border-subtle)] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--vpl-text)]">
                        {dict.evaluationPage.actions[rec.action]} · {getNoteName(rec.noteId)}
                      </span>
                      {rec.suggestedDeltaDrops !== undefined && (
                        <span className="font-mono text-[var(--vpl-accent)] tabular-nums">
                          {rec.suggestedDeltaDrops > 0
                            ? `+${formatNumber(rec.suggestedDeltaDrops)}`
                            : formatNumber(rec.suggestedDeltaDrops)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--vpl-text-muted)] leading-relaxed">
                      {rec.rationale}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[var(--vpl-text-muted)]">{dict.reveal.noneLabel}</p>
              )}
            </div>
          </section>

          {/* Strictly Decoupled Personal Preference Fit */}
          <section
            className="p-6 rounded-xl bg-[var(--vpl-bg-card)] border border-[var(--vpl-border-gold)] space-y-4"
            data-testid="evaluation-personal-fit"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[var(--vpl-text)] flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[var(--vpl-accent)]" aria-hidden="true" />
                  <span>{dict.evaluationPage.personalFitTitle}</span>
                </h2>
                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[var(--vpl-bg-inset)] border border-[var(--vpl-border)] text-[10px] font-mono text-[var(--vpl-text-muted)]">
                  {dict.evaluationPage.personalFitIndependentBadge}
                </span>
              </div>

              {report.personalPreference.fitScore !== null && (
                <span className="font-mono text-2xl font-semibold text-[var(--vpl-accent)] tabular-nums">
                  {formatNumber(report.personalPreference.fitScore)}%
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--vpl-text-body)] leading-relaxed">
              {loc.personalSummary}
            </p>

            {report.personalPreference.alignmentTier === 'no-profile' ? (
              <button
                type="button"
                onClick={onGoToDiscovery}
                className="w-full px-4 py-2.5 rounded-lg border border-[var(--vpl-border-gold)] text-xs font-medium text-[var(--vpl-accent)] hover:bg-[var(--vpl-accent-soft)] transition-colors cursor-pointer"
              >
                {dict.evaluationPage.personalFitNoProfileCta}
              </button>
            ) : (
              <div className="space-y-3 text-xs">
                {report.personalPreference.matchedDimensions.length > 0 && (
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--vpl-success)] mb-1">
                      {dict.evaluationPage.matchedPrefsTitle}
                    </div>
                    <ul className="space-y-1 text-[var(--vpl-text-secondary)]">
                      {report.personalPreference.matchedDimensions.map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {report.personalPreference.divergentDimensions.length > 0 && (
                  <div>
                    <div className="text-[10px] font-mono uppercase text-[var(--vpl-warning)] mb-1">
                      {dict.evaluationPage.divergentPrefsTitle}
                    </div>
                    <ul className="space-y-1 text-[var(--vpl-text-secondary)]">
                      {report.personalPreference.divergentDimensions.map((d) => (
                        <li key={d}>• {d}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-[var(--vpl-text-subtle)] pt-2 border-t border-[var(--vpl-border-subtle)] leading-relaxed">
              {loc.personalIndependenceNote}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
