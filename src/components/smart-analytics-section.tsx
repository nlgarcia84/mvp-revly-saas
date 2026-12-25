'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSmartAnalytics } from '@/actions/review-analytics';
import type { ReviewCategory, SmartAnalyticsResult } from '@/actions/review-analytics';
import AnalyticsProposalsCard from '@/components/analytics-proposals-card';
import AnalyticsSummary from '@/components/analytics-summary';

const sentimentLabel: Record<string, string> = {
  positive: 'Positivas',
  neutral: 'Neutras',
  negative: 'Negativas',
};

const sentimentColor: Record<string, string> = {
  positive: '#10b981',
  neutral: '#a8a29e',
  negative: '#ef4444',
};

const MetricBar = ({ value, color, label }: { value: number; color: string; label: string }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value * 100)}
    className="h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.06]"
  >
    <div
      className="h-full rounded-full transition-[width] duration-500 ease-out"
      style={{ width: `${Math.min(100, Math.max(0, value * 100))}%`, backgroundColor: color }}
    />
  </div>
);

type CategoryCount = { name: string; count: number };

type SmartAnalyticsSectionProps = {
  businessId: string;
  selectedCategory?: string | null;
  onSelectCategory?: (category: string | null) => void;
  categoryCounts?: CategoryCount[];
  onCategoriesLoaded?: (index: ReviewCategory[]) => void;
};

const SmartAnalyticsSection = ({
  businessId,
  selectedCategory = null,
  onSelectCategory,
  categoryCounts,
  onCategoriesLoaded,
}: SmartAnalyticsSectionProps) => {
  const [data, setData] = useState<SmartAnalyticsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getSmartAnalytics(businessId);
      setData(result);
      onCategoriesLoaded?.(result.reviewCategories);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al analizar las reseñas');
    }
    setLoading(false);
  }, [businessId, onCategoriesLoaded]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div
        className="dashboard-card flex items-center gap-3 rounded-2xl p-4 sm:p-5"
        aria-live="polite"
      >
        <span className="w-4 h-4 border-2 border-violet-500 border-t-transparent rounded-full animate-spin shrink-0" />
        <p className="text-sm text-neutral-400">Analizando reseñas con IA...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-card flex items-center justify-between gap-4 rounded-2xl p-4 sm:p-5">
        <p className="text-sm text-neutral-400">{error}</p>
        <button
          onClick={load}
          className="text-xs px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100 transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!data?.global) {
    return (
      <div className="dashboard-card rounded-2xl p-4 sm:p-5">
        <p className="text-sm text-neutral-400">
          No hay reseñas disponibles para analizar.
        </p>
      </div>
    );
  }

  const g = data.global;
  const total = g.sentimentDistribution.positive + g.sentimentDistribution.neutral + g.sentimentDistribution.negative;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const starTotal =
    g.starDistribution['1'] +
    g.starDistribution['2'] +
    g.starDistribution['3'] +
    g.starDistribution['4'] +
    g.starDistribution['5'];

  return (
    <div className="dashboard-card flex flex-col gap-5 rounded-2xl p-4 sm:gap-6 sm:p-6">
      {/* Cabecera */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold tracking-tight text-neutral-100">
            Smart Analytics
          </h3>
          <span className="rounded-full border border-violet-400/25 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200">
            IA
          </span>
        </div>
        <span className="text-xs text-neutral-400 sm:text-right">
          {g.total} de {data.totalReviews} reseñas analizadas
          {data.newlyAnalyzed > 0 ? ` · ${data.newlyAnalyzed} nuevas` : ''}
        </span>
      </div>

      {/* Sentimiento + estrellas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/10 bg-(--dash-well) p-4 sm:p-5">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            Sentimiento
          </p>
          <div className="flex flex-col gap-3">
            {(['positive', 'neutral', 'negative'] as const).map((key) => {
              const count = g.sentimentDistribution[key];
              return (
                <div key={key} className="grid grid-cols-[76px_minmax(0,1fr)_70px] items-center gap-2">
                  <span className="text-xs text-neutral-300">
                    {sentimentLabel[key]}
                  </span>
                  <MetricBar value={pct(count) / 100} color={sentimentColor[key]} label={`${sentimentLabel[key]}: ${pct(count)}%`} />
                  <span className="text-right text-xs tabular-nums text-neutral-400">
                    {count} · {pct(count)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-(--dash-well) p-4 sm:p-5">
          <p className="mb-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            Distribución de estrellas
          </p>
          <div className="flex flex-col gap-2.5">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = g.starDistribution[String(star) as '1' | '2' | '3' | '4' | '5'];
              return (
                <div key={star} className="grid grid-cols-[34px_minmax(0,1fr)_70px] items-center gap-2">
                  <span className="text-xs text-neutral-300">{star}★</span>
                  <MetricBar value={starTotal > 0 ? count / starTotal : 0} color="#fbbf24" label={`${star} estrellas: ${count}`} />
                  <span className="text-right text-xs tabular-nums text-neutral-400">
                    {count} · {starTotal > 0 ? Math.round((count / starTotal) * 100) : 0}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Categorías (filtro compartido con la lista de reseñas) */}
      {(() => {
        const categories = categoryCounts !== undefined ? categoryCounts : g.topCategories;
        if (categories.length === 0) return null;
        return (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
              Principales categorías
            </p>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const active = selectedCategory === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => onSelectCategory?.(active ? null : c.name)}
                    className={`text-xs px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'border-violet-600 bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-violet-400'
                    }`}
                  >
                    {c.name} <span className="text-neutral-400">({c.count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Conclusiones, fortalezas/debilidades y propuestas en card propia */}
      {g.conclusions.general && (
        <div className="rounded-xl border border-white/10 bg-(--dash-well) p-4 sm:p-5">
          <p className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider mb-2">
            Conclusión general
          </p>
          <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
            {g.conclusions.general}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-start">
        <div className="rounded-xl border border-white/10 bg-(--dash-well) p-4 sm:p-5">
          <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">
            Fortalezas
          </p>
          {g.strengths.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {g.strengths.map((s) => (
                <li
                  key={s.text}
                  className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed"
                >
                  • {s.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-neutral-400">Sin datos suficientes.</p>
          )}
        </div>

        <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg p-5">
          <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider mb-2">
            Aspectos a mejorar
          </p>
          {g.recurringProblems.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {g.recurringProblems.map((s) => (
                <li
                  key={s.text}
                  className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed"
                >
                  • {s.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-neutral-400">
              No se detectaron aspectos a mejorar.
            </p>
          )}
        </div>

        <AnalyticsProposalsCard
          businessId={businessId}
          initialProposals={g.conclusions.proposals}
        />
      </div>

      <AnalyticsSummary global={g} />
    </div>
  );
};

export default SmartAnalyticsSection;
