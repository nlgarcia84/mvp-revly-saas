'use client';

import type { GlobalAnalytics } from '@/lib/review-analysis';
import { NeonDot, NeonStackedBar } from '@/components/ui/neon-chart';

type Aspect = { text: string; count: number };

// Resumen ejecutivo del análisis: cuál es la fortaleza que más se repite,
// cuál es el problema más mencionado y cómo está repartido el sentimiento.
// Es determinista (no llama a la IA): solo resume lo ya calculado en
// computeGlobalAnalytics, para que cargue al instante.
const AnalyticsSummary = ({ global }: { global: GlobalAnalytics }) => {
  const { total, strengths, recurringProblems, sentimentDistribution } = global;

  const topStrength = strengths[0] as Aspect | undefined;
  const topProblem = recurringProblems[0] as Aspect | undefined;

  const share = (count: number) =>
    total > 0 ? Math.min(100, Math.round((count / total) * 100)) : 0;

  const { positive, negative } = sentimentDistribution;
  const positivePct = share(positive);
  const negativePct = share(negative);
  // El neutro se calcula como complemento: redondeando los tres por separado
  // la suma puede dar 101% y la barra se descuadra.
  const neutralPct = Math.max(0, 100 - positivePct - negativePct);

  const balance =
    positive === 0 && negative === 0
      ? 'aún no hay suficiente volumen para equilibrar el diagnóstico'
      : positive >= negative * 2
        ? 'la percepción es netamente favorable'
        : negative >= positive * 2
          ? 'hay más que corregir por encima de lo que aporta'
          : 'hay equilibrio entre lo bueno y lo mejorable';

  return (
    <div className="dashboard-card flex flex-col gap-5 rounded-2xl p-4 sm:gap-6 sm:p-6">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
        Resumen
      </p>

      {/* Reparto de sentimiento */}
      <div>
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            De {total} {total === 1 ? 'reseña' : 'reseñas'}
          </p>
          <p className="text-xs text-neutral-400">{balance}</p>
        </div>
        <NeonStackedBar
          segments={[
            { value: positivePct, color: '#10b981', label: 'positivas' },
            { value: neutralPct, color: '#a8a29e', label: 'neutras' },
            { value: negativePct, color: '#ef4444', label: 'negativas' },
          ]}
        />
        {total === 0 && (
          <p className="sr-only">Sin reseñas analizadas todavía</p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="text-xs tabular-nums text-neutral-400">
            <NeonDot color="#10b981" className="mr-1.5" />
            {positivePct}% positivas
          </span>
          <span className="text-xs tabular-nums text-neutral-400">
            <NeonDot color="#a8a29e" className="mr-1.5" />
            {neutralPct}% neutras
          </span>
          <span className="text-xs tabular-nums text-neutral-400">
            <NeonDot color="#ef4444" className="mr-1.5" />
            {negativePct}% negativas
          </span>
        </div>
      </div>

      {/* Lo más destacado de cada lado */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.04] p-4">
          <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1.5">
            Lo que más se repite a tu favor
          </p>
          {topStrength ? (
            <>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {topStrength.text}
              </p>
              <p className="text-xs text-neutral-400 mt-1">
                Mencionado en {topStrength.count}{' '}
                {topStrength.count === 1 ? 'reseña' : 'reseñas'} (
                {share(topStrength.count)}%)
              </p>
            </>
          ) : (
            <p className="text-xs text-neutral-400">
              Sin fortalezas detectadas todavía.
            </p>
          )}
        </div>

        <div className="rounded-xl border border-red-400/15 bg-red-400/[0.04] p-4">
          <p className="text-[10px] font-semibold text-red-500 uppercase tracking-wider mb-1.5">
            Lo que más se repite en tu contra
          </p>
          {topProblem ? (
            <>
              <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                {topProblem.text}
              </p>
              <p className="text-xs text-neutral-400 mt-1">
                Mencionado en {topProblem.count}{' '}
                {topProblem.count === 1 ? 'reseña' : 'reseñas'} (
                {share(topProblem.count)}%)
              </p>
            </>
          ) : (
            <p className="text-xs text-neutral-400">
              No se detectaron problemas repetidos.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsSummary;
