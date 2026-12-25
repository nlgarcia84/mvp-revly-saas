'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  MessageSquareReply,
  SlidersHorizontal,
} from 'lucide-react';
import { getBusinessGoogleReviews } from '@/actions/google-reviews';
import ReviewResponseAssistant, { type ReviewDraft } from '@/components/review-response-assistant';
import { Card, nCard } from '@/components/ui/card';
import SmartAnalyticsSection from '@/components/smart-analytics-section';
import { deriveExternalReviewId, type ReviewSource } from '@/lib/review-analysis';
import type { ReviewCategory } from '@/actions/review-analytics';

type GoogleData = {
  placeId: string;
  name: string;
  rating: number;
  userRatingsTotal: number;
  source?: string;
  nextPageToken?: string;
  reviews: {
    authorName: string;
    rating: number;
    text: string;
    time: number;
    profilePhotoUrl: string;
    relativeTimeDescription: string;
    reviewName?: string;
    hasReply?: boolean;
  }[];
};

type BadReview = {
  authorName: string;
  rating: number;
  text: string;
  businessName: string;
};

type ReviewBucket = 'all' | 'pending' | 'critical' | 'medium' | 'positive';

const seenKey = (businessId: string) => `gr_seen_${businessId}`;

const fmtDate = (ts: number) =>
  new Date(ts * 1000).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const ReviewToast = ({ review, onClose }: { review: BadReview; onClose: () => void }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 8000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 max-w-sm w-[calc(100%-48px)] transition-all duration-300 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
      }`}
    >
      <div className={`${nCard} p-4 border-l-4 border-l-red-500`}>
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0 mt-0.5">
            <svg className="w-4 h-4 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                Reseña crítica
              </p>
              <button onClick={() => { setVisible(false); setTimeout(onClose, 300); }} className="text-neutral-300 hover:text-neutral-950 dark:hover:text-neutral-100 transition-colors shrink-0 cursor-pointer">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <p className="text-sm font-medium mt-1 truncate">{review.authorName}</p>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="text-xs font-semibold text-red-500">{review.rating}</span>
              <span className="text-xs" style={{ color: '#ef4444' }}>{'★'.repeat(review.rating)}</span>
              <span className="text-xs text-neutral-400 ml-1">{review.businessName}</span>
            </div>
            {review.text && (
              <p className="text-xs text-neutral-500 mt-1.5 leading-relaxed line-clamp-2">
                {review.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const GoogleReviewsSection = ({ businessId, googleLink, features }: { businessId: string; googleLink?: string; features?: string[] }) => {
  const [data, setData] = useState<GoogleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [alerts, setAlerts] = useState<BadReview[]>([]);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const responseTrigger = useRef<HTMLButtonElement>(null);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const [responseModal, setResponseModal] = useState<ReviewDraft | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [reviewBucket, setReviewBucket] = useState<ReviewBucket>('all');
  const [categoryIndex, setCategoryIndex] = useState<Record<string, string[]>>({});

  // Recibe el índice de categorías desde SmartAnalyticsSection (tras analizar).
  const handleCategoriesLoaded = useCallback((index: ReviewCategory[]) => {
    const map: Record<string, string[]> = {};
    for (const entry of index) {
      map[entry.externalReviewId] = entry.categories;
    }
    setCategoryIndex(map);
  }, []);

  const load = useCallback(async (pageToken?: string) => {
    if (pageToken) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const result = await getBusinessGoogleReviews(businessId, pageToken);
      setData((current) => {
        if (!pageToken || !current || !result || current.source !== result.source) return result;
        return { ...result, reviews: [...current.reviews, ...result.reviews] };
      });

      if (result?.reviews) {
        const seen = new Set<string>(
          JSON.parse(localStorage.getItem(seenKey(businessId)) ?? '[]'),
        );
        const newBad: BadReview[] = [];

        for (const r of result.reviews) {
          if (r.rating >= 4) continue;
          const hash = `${r.authorName}|${r.time}|${r.text}`;
          if (seen.has(hash)) continue;
          seen.add(hash);
          newBad.push({ authorName: r.authorName, rating: r.rating, text: r.text, businessName: result.name });
        }

        if (newBad.length > 0) {
          localStorage.setItem(seenKey(businessId), JSON.stringify(Array.from(seen)));
          setAlerts((prev) => [...prev, ...newBad]);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error al cargar');
    }
    if (pageToken) setLoadingMore(false);
    else setLoading(false);
  }, [businessId]);

  useEffect(() => {
    load();
  }, [load]);

  // Categorías de cada reseña (desde ReviewAnalysis persistido; sin Groq).
  const categoriesOf = (review: GoogleData['reviews'][number]): string[] => {
    if (!data) return [];
    const source = (data.source as ReviewSource) ?? 'google-places';
    return categoryIndex[deriveExternalReviewId(review, source)] ?? [];
  };

  // Recuento de reseñas por categoría (para los chips del filtro).
  const categoryCounts = useMemo(() => {
    if (!data?.reviews) return [];
    const counts = new Map<string, number>();
    for (const r of data.reviews) {
      for (const c of categoriesOf(r)) {
        counts.set(c, (counts.get(c) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, categoryIndex]);

  const hasReplyStatus = data?.source === 'google-business-profile';
  const canDraft = features?.includes('ai-responses');
  const pending = hasReplyStatus ? data.reviews.filter((review) => review.hasReply === false) : [];
  const firstPending = pending.find((review) => review.reviewName);

  const bucketCounts = useMemo(() => ({
    all: data?.reviews.length ?? 0,
    pending: pending.length,
    critical: data?.reviews.filter((review) => review.rating <= 2).length ?? 0,
    medium: data?.reviews.filter((review) => review.rating === 3).length ?? 0,
    positive: data?.reviews.filter((review) => review.rating >= 4).length ?? 0,
  }), [data, pending.length]);

  const openAssistant = (review: Omit<ReviewDraft, 'placeId'>, trigger: HTMLButtonElement) => {
    if (!data) return;
    responseTrigger.current = trigger;
    setResponseModal({ ...review, placeId: data.placeId, reviewName: hasReplyStatus ? review.reviewName : undefined });
  };

  const markResponded = (reviewName: string) => {
    setData((current) => current && {
      ...current,
      reviews: current.reviews.map((review) =>
        review.reviewName === reviewName ? { ...review, hasReply: true } : review,
      ),
    });
  };

  const filtered = data?.reviews.filter((r) => {
    if (reviewBucket === 'pending' && (!hasReplyStatus || r.hasReply !== false)) return false;
    if (reviewBucket === 'critical' && r.rating > 2) return false;
    if (reviewBucket === 'medium' && r.rating !== 3) return false;
    if (reviewBucket === 'positive' && r.rating < 4) return false;
    if (selectedCategory) {
      const cats = categoriesOf(r);
      if (!cats.some((c) => c.toLowerCase() === selectedCategory.toLowerCase())) {
        return false;
      }
    }
    if (starFilter !== null && Number(r.rating) !== Number(starFilter)) return false;
    if (dateFrom) {
      const from = new Date(dateFrom).getTime() / 1000;
      if (Number(r.time) < from) return false;
    }
    if (dateTo) {
      const to = new Date(dateTo).getTime() / 1000 + 86400;
      if (Number(r.time) > to) return false;
    }
    return true;
  }) ?? [];

  if (hasReplyStatus) {
    filtered.sort((a, b) => Number(b.hasReply === false) - Number(a.hasReply === false));
  }

  if (loading && !data) {
    return (
      <div className={`${nCard} p-5 sm:p-6`}>
        <p className="text-sm text-neutral-400">Cargando reseñas de Google...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${nCard} p-5 sm:p-6`}>
        <div className="flex items-center justify-between">
          <p className="text-sm text-neutral-400">{error}</p>
          <button
            onClick={() => { void load(); }}
            className="text-xs px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100 transition-colors"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`${nCard} p-5 sm:p-6`}>
        <p className="text-sm text-neutral-400">
          No hay reseñas de Google disponibles. Añade un enlace de Google Reviews en la configuración del negocio.
        </p>
      </div>
    );
  }

  return (
    <>
      {alerts.map((r, i) => (
        <ReviewToast key={i} review={r} onClose={() => setAlerts((prev) => prev.filter((_, j) => j !== i))} />
      ))}
      <div className="flex flex-col gap-4 stagger">
        <Card className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2 ref={reviewHeading} tabIndex={-1} className="rounded-sm text-base font-semibold">Reseñas de Google</h2>
            {hasReplyStatus && (
              <p role="status" className="mt-1 text-sm text-neutral-300">
                {pending.length > 0
                  ? `${pending.length} ${pending.length === 1 ? 'reseña pendiente' : 'reseñas pendientes'} de respuesta`
                  : 'Al día con las respuestas'}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {features && !canDraft && (
              <a href="/pricing" className="rounded-lg px-3 py-2 text-sm text-neutral-300 hover:bg-white/5">
                Ver planes con IA
              </a>
            )}
            <button type="button" onClick={() => { void load(); }} className="min-h-10 rounded-lg border border-white/15 px-3 text-sm text-neutral-300 hover:bg-white/5 hover:text-white">
              Actualizar
            </button>
            {canDraft && firstPending && (
              <button
                type="button"
                onClick={(event) => openAssistant(firstPending, event.currentTarget)}
                className="neumo-control inline-flex min-h-10 items-center gap-2 rounded-lg bg-violet-700 px-3 text-sm font-medium text-white transition-colors hover:bg-violet-800"
              >
                <MessageSquareReply size={16} aria-hidden="true" />
                Responder primera pendiente
              </button>
            )}
          </div>
        </Card>

        {data.source !== 'google-business-profile' && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <p>
              Esta cuenta está mostrando las 5 reseñas de Places. Para traer todo el historial y activar la paginación,
              conecta el negocio con Google Business Profile desde Redes sociales.
            </p>
          </div>
        )}

        <div className="grid items-start gap-4 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside className="rounded-xl border border-white/10 bg-(--dash-panel) p-2 lg:sticky lg:top-4">
            <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
              Ver reseñas
            </p>
            <nav aria-label="Clasificación de reseñas" className="space-y-1">
              {([
                ['all', 'Todas las cargadas', bucketCounts.all, CircleDot, 'text-neutral-300'],
                ['pending', 'Pendientes de respuesta', bucketCounts.pending, MessageSquareReply, 'text-violet-300'],
                ['critical', 'Críticas (1–2★)', bucketCounts.critical, AlertCircle, 'text-red-300'],
                ['medium', 'Medias (3★)', bucketCounts.medium, CircleDot, 'text-amber-300'],
                ['positive', 'Positivas (4–5★)', bucketCounts.positive, CheckCircle2, 'text-emerald-300'],
              ] as const).map(([bucket, label, count, Icon, color]) => (
                <button
                  key={bucket}
                  type="button"
                  aria-pressed={reviewBucket === bucket}
                  onClick={() => setReviewBucket(bucket)}
                  className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm transition-colors ${
                    reviewBucket === bucket
                      ? 'bg-white/10 text-white'
                      : 'text-neutral-400 hover:bg-white/5 hover:text-neutral-100'
                  }`}
                >
                  <Icon size={16} className={color} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <span className="text-xs tabular-nums text-neutral-500">{count}</span>
                </button>
              ))}
            </nav>
            {hasReplyStatus && pending.length === 0 && (
              <div className="mt-2 flex items-center gap-2 border-t border-white/10 px-3 pt-3 text-xs text-emerald-300">
                <CheckCircle2 size={14} aria-hidden="true" />
                Todo respondido
              </div>
            )}
            <p className="mt-2 border-t border-white/10 px-3 pt-3 text-[11px] leading-relaxed text-neutral-500">
              “Pendientes” es un subconjunto de las cargadas. Las categorías por estrellas suman el total y pueden incluir reseñas pendientes.
            </p>
          </aside>

          <div className="min-w-0 space-y-4">
        <details className="group rounded-xl border border-white/10 bg-(--dash-panel)">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 text-sm text-neutral-300 hover:text-white [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal size={15} aria-hidden="true" />
            Filtros
            {(starFilter || dateFrom || dateTo || selectedCategory) && (
              <span className="text-xs text-violet-300">Activos</span>
            )}
            <ChevronDown size={16} aria-hidden="true" className="ml-auto transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <div className="space-y-3 px-3 pb-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Valoración</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    aria-pressed={starFilter === null}
                    onClick={() => setStarFilter(null)}
                    className={`text-xs px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                      starFilter === null
                        ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-950 dark:bg-neutral-100 text-white dark:text-neutral-950'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100'
                    }`}
                  >
                    Todas
                  </button>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      aria-label={`${star} ${star === 1 ? "estrella" : "estrellas"}`}
                      aria-pressed={starFilter === star}
                      onClick={() => setStarFilter(starFilter === star ? null : star)}
                      className={`text-sm px-1.5 py-1 rounded-md transition-colors cursor-pointer ${
                        starFilter === star
                          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 font-medium'
                          : 'text-neutral-400 hover:text-amber-500'
                      }`}
                    >
                      {'★'.repeat(star)}{'☆'.repeat(5 - star)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Fecha</span>
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="date"
                    aria-label="Fecha inicial"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="text-xs px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-950 dark:text-neutral-100 outline-none focus:border-neutral-950 dark:focus:border-neutral-400"
                  />
                  <span className="text-xs text-neutral-300">—</span>
                  <input
                    type="date"
                    aria-label="Fecha final"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="text-xs px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-950 dark:text-neutral-100 outline-none focus:border-neutral-950 dark:focus:border-neutral-400"
                  />
                  {(dateFrom || dateTo) && (
                    <button
                      onClick={() => { setDateFrom(''); setDateTo(''); }}
                      className="text-xs text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100 transition-colors cursor-pointer"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </div>
            </div>

            {categoryCounts.length > 0 && (
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 flex flex-col gap-2">
                <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Categoría</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    aria-pressed={selectedCategory === null}
                    onClick={() => setSelectedCategory(null)}
                    className={`text-xs px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                      selectedCategory === null
                        ? 'border-neutral-950 dark:border-neutral-100 bg-neutral-950 dark:bg-neutral-100 text-white dark:text-neutral-950'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100'
                    }`}
                  >
                    Todas
                  </button>
                  {categoryCounts.map((c) => (
                    <button
                      key={c.name}
                      aria-pressed={selectedCategory === c.name}
                      onClick={() => setSelectedCategory(selectedCategory === c.name ? null : c.name)}
                      className={`text-xs px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                        selectedCategory === c.name
                          ? 'border-violet-600 bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-violet-400'
                      }`}
                    >
                      {c.name} ({c.count})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </details>

        <div className={`${nCard} p-5 sm:p-6 flex flex-col gap-4`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold">{data.rating.toFixed(1)}</span>
                <span className="text-lg" style={{ color: '#f59e0b' }}>
                  {'★'.repeat(Math.round(data.rating))}
                </span>
                <span className="text-xs text-neutral-400">
                  ({data.userRatingsTotal} reseña{data.userRatingsTotal !== 1 ? 's' : ''})
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {data.reviews.length} {data.reviews.length === 1 ? 'reseña cargada' : 'reseñas cargadas'} en esta vista
                {hasReplyStatus && ` · ${pending.length} pendientes de respuesta`}
              </p>
            </div>
            <span className="text-xs text-neutral-400">
              {selectedCategory
                ? `${filtered.length} mostradas · Categoría: ${selectedCategory}`
                : `${filtered.length} mostradas${data.nextPageToken ? ' · hay más por cargar' : ''}`}
            </span>
          </div>

          {filtered.length > 0 ? (
            <div className="flex flex-col gap-3">
              {filtered.map((review) => (
                <div
                  key={review.reviewName ?? deriveExternalReviewId(review, (data.source as ReviewSource) ?? 'google-places')}
                  className="border-t border-neutral-200 dark:border-neutral-800 pt-3"
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-1 flex-wrap">
                    {review.profilePhotoUrl && (
                      <img
                        src={review.profilePhotoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-full shrink-0"
                      />
                    )}
                    <span className="text-sm font-medium truncate max-w-[120px] sm:max-w-none">
                      {review.authorName}
                    </span>
                    <span className="text-xs shrink-0" style={{ color: review.rating < 4 ? '#ef4444' : '#f59e0b' }}>
                      {'★'.repeat(review.rating)}
                    </span>
                    {hasReplyStatus && review.hasReply === false && (
                      <span className="text-xs text-neutral-300">Pendiente</span>
                    )}
                    {canDraft && (
                      <button
                        type="button"
                        onClick={(event) => openAssistant(review, event.currentTarget)}
                        aria-label={`Abrir asistente de respuesta para ${review.authorName}`}
                        className="min-h-9 shrink-0 rounded-md px-2 text-xs font-medium text-neutral-200 transition-colors hover:bg-white/8 hover:text-white"
                      >
                        <span className="sm:hidden">IA</span>
                        <span className="hidden sm:inline">Responder con IA</span>
                      </button>
                    )}
                    <span className="text-xs text-neutral-400 ml-auto shrink-0">
                      {fmtDate(review.time)}
                    </span>
                  </div>
                  {review.text && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {review.text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-neutral-400 text-center py-6">No hay reseñas con estos filtros</p>
          )}
          {data.nextPageToken && (
            <button
              type="button"
              onClick={() => load(data.nextPageToken)}
              disabled={loadingMore}
              className="mx-auto min-h-10 rounded-lg border border-white/15 px-4 text-sm text-neutral-300 hover:bg-white/5 hover:text-white disabled:cursor-wait disabled:opacity-60"
            >
              {loadingMore ? 'Cargando…' : 'Cargar 50 reseñas más'}
            </button>
          )}
          {!data.nextPageToken && data.source === 'google-business-profile' && (
            <p className="pt-2 text-center text-xs text-neutral-500">
              Has llegado al final de las reseñas disponibles.
            </p>
          )}
        </div>
          </div>
        </div>
      </div>

      <SmartAnalyticsSection
        businessId={businessId}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        categoryCounts={categoryCounts}
        onCategoriesLoaded={handleCategoriesLoaded}
      />

      {responseModal && (
        <ReviewResponseAssistant
          review={responseModal}
          businessName={data.name}
          businessId={businessId}
          googleLink={googleLink}
          onClose={() => setResponseModal(null)}
          onPublished={markResponded}
          restoreFocus={() => {
            if (responseTrigger.current?.isConnected) responseTrigger.current.focus();
            else reviewHeading.current?.focus();
          }}
        />
      )}
    </>
  );
};

export default GoogleReviewsSection;
