'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { getBusinessGoogleReviews, getBusinessProfileStatus, replyToGoogleReview } from '@/actions/google-reviews';
import { generateReviewResponse, type ReviewResponsePreferences } from '@/actions/generate-response';
import { nCard } from '@/components/ui/card';
import SmartAnalyticsSection from '@/components/smart-analytics-section';
import { deriveExternalReviewId, type ReviewSource } from '@/lib/review-analysis';
import type { ReviewCategory } from '@/actions/review-analytics';

type GoogleData = {
  placeId: string;
  name: string;
  rating: number;
  userRatingsTotal: number;
  source?: string;
  reviews: {
    authorName: string;
    rating: number;
    text: string;
    time: number;
    profilePhotoUrl: string;
    relativeTimeDescription: string;
    reviewName?: string;
  }[];
};

type BadReview = {
  authorName: string;
  rating: number;
  text: string;
  businessName: string;
};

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

type ReviewDraft = Pick<GoogleData['reviews'][number], 'authorName' | 'text' | 'rating' | 'reviewName'> & {
  placeId: string;
};

const responseInputClass = 'mt-1 w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm dark:border-neutral-700 dark:bg-neutral-800';

const ResponseModal = ({ review, businessName, googleLink, businessId, onClose }: {
  review: ReviewDraft;
  businessName: string;
  googleLink?: string;
  businessId: string;
  onClose: () => void;
}) => {
  const { authorName, placeId, reviewName } = review;
  const dialog = useRef<HTMLDialogElement>(null);
  const [tone, setTone] = useState<NonNullable<ReviewResponsePreferences['tone']>>('cercano');
  const [context, setContext] = useState('');
  const [avoid, setAvoid] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [published, setPublished] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setCopied(false);
    try {
      setDraft(await generateReviewResponse(review.text, businessName, review.rating, { tone, context, avoid }));
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo generar el borrador.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!draft?.trim()) return;
    setError('');
    try {
      await navigator.clipboard.writeText(draft.trim());
      setCopied(true);
    } catch {
      setError('No se pudo copiar. Puedes seleccionar el texto del borrador y copiarlo.');
    }
  };

  const handlePublish = async () => {
    if (!reviewName || !draft?.trim()) return;
    setPublishing(true);
    setError('');
    try {
      const result = await replyToGoogleReview(businessId, reviewName, draft.trim());
      if (result.ok) {
        setPublished(true);
      } else {
        setError(result.error ?? 'No se pudo publicar la respuesta.');
      }
    } catch {
      setError('No se pudo publicar la respuesta.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="review-assistant-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!publishing) onClose();
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-stone-200 bg-white p-5 text-stone-950 shadow-lg backdrop:bg-black/50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 id="review-assistant-title" className="font-semibold">Asistente de respuesta Revly</h3>
          <p className="mt-1 text-sm text-stone-600 dark:text-neutral-400">Reseña de {authorName} · {review.rating}/5</p>
        </div>
        <button type="button" onClick={onClose} disabled={publishing} aria-label="Cerrar asistente" className="rounded px-2 text-2xl leading-none disabled:opacity-50">&times;</button>
      </div>

      {review.text && <blockquote className="mb-4 max-h-24 overflow-y-auto rounded-lg bg-stone-50 p-3 text-sm dark:bg-neutral-800">{review.text}</blockquote>}

      {!published && (
        <fieldset disabled={generating || publishing} className="mb-4 flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">1. Elige cómo quieres responder</legend>
          <label className="text-sm">
            Tono
            <select className={responseInputClass} value={tone} onChange={(event) => setTone(event.target.value as typeof tone)}>
              <option value="cercano">Cercano y natural</option>
              <option value="profesional">Profesional y cordial</option>
              <option value="formal">Formal y respetuoso</option>
            </select>
          </label>
          <label className="text-sm">
            Contexto para esta respuesta <span className="text-stone-500">(opcional)</span>
            <textarea className={responseInputClass} rows={2} maxLength={500} value={context} onChange={(event) => setContext(event.target.value)} placeholder="Ej. El horario que menciona cambió esta semana." />
            <span className="text-xs text-stone-600 dark:text-neutral-400">Incluye solo hechos que puedas mencionar en público.</span>
          </label>
          <label className="text-sm">
            Palabras o frases a evitar <span className="text-stone-500">(opcional)</span>
            <input className={responseInputClass} maxLength={200} value={avoid} onChange={(event) => setAvoid(event.target.value)} placeholder="Ej. inconveniente, estimado cliente" />
            <span className="text-xs text-stone-600 dark:text-neutral-400">Sepáralas con comas.</span>
          </label>
          <button type="button" onClick={handleGenerate} className="self-start rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-50">
            {generating ? 'Generando borrador…' : draft !== null ? 'Volver a generar' : 'Generar borrador'}
          </button>
          {generating && <p role="status" className="text-xs text-stone-600 dark:text-neutral-400">Preparando tu respuesta.</p>}
        </fieldset>
      )}

      {draft !== null && !published && (
        <label className="mb-4 block text-sm font-medium">
          2. Revisa y edita el borrador
          <textarea className={responseInputClass} rows={5} value={draft} disabled={generating || publishing} onChange={(event) => {
            setDraft(event.target.value);
            setCopied(false);
          }} />
        </label>
      )}
      {published ? (
        <p role="status" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
          Respuesta publicada en Google.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {draft !== null && (
              <button
                type="button"
                onClick={handleCopy}
                disabled={!draft.trim() || generating || publishing}
                className="rounded-lg bg-neutral-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
              >
                {copied ? 'Copiado' : 'Copiar respuesta'}
              </button>
            )}
            {reviewName && draft !== null && (
              <button
                type="button"
                onClick={handlePublish}
                disabled={!draft.trim() || publishing || generating}
                className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-50"
              >
                {publishing ? 'Publicando…' : 'Publicar en Google'}
              </button>
            )}
            <a
              href={googleLink || `https://www.google.com/maps/place/?q=place_id:${placeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-blue-700 underline dark:text-blue-400"
            >
              Ir a Google a responder
            </a>
          </div>
          {!reviewName && (
            <p className="mt-3 text-xs text-stone-600 dark:text-neutral-400">
              Conecta Google Business Profile para publicar directamente desde Revly.
            </p>
          )}
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </dialog>
  );
};

const GoogleReviewsSection = ({ businessId, googleLink, features }: { businessId: string; googleLink?: string; features?: string[] }) => {
  const [data, setData] = useState<GoogleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bpConnected, setBpConnected] = useState(false);
  const [alerts, setAlerts] = useState<BadReview[]>([]);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [responseModal, setResponseModal] = useState<ReviewDraft | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [categoryIndex, setCategoryIndex] = useState<Record<string, string[]>>({});

  // Recibe el índice de categorías desde SmartAnalyticsSection (tras analizar).
  const handleCategoriesLoaded = useCallback((index: ReviewCategory[]) => {
    const map: Record<string, string[]> = {};
    for (const entry of index) {
      map[entry.externalReviewId] = entry.categories;
    }
    setCategoryIndex(map);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getBusinessGoogleReviews(businessId);
      setData(result);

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
    setLoading(false);
  }, [businessId]);

  useEffect(() => {
    load();
  }, [load]);

  // Comprueba si el negocio tiene Business Profile conectado
  useEffect(() => {
    getBusinessProfileStatus(businessId)
      .then((status) => setBpConnected(status.connected))
      .catch(() => setBpConnected(false));
  }, [businessId]);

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

  const filtered = data?.reviews.filter((r) => {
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

  if (loading) {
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
            onClick={load}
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
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 48 48" className="w-5 h-5">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
              <path fill="#FF3D00" d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
              <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
            </svg>
            <h2 className="text-sm font-medium text-blue-600 uppercase tracking-wider flex items-center gap-2">
              Reseñas de Google
              {bpConnected && (
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 normal-case tracking-normal">
                  Todas
                </span>
              )}
            </h2>
          </div>
          <button
            onClick={load}
            className="text-xs px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100 transition-colors"
          >
            Actualizar
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg p-3 flex flex-col gap-2">
            <span className="text-[10px] font-semibold text-neutral-400 uppercase tracking-wider">Valoración</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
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
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="text-xs px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-950 dark:text-neutral-100 outline-none focus:border-neutral-950 dark:focus:border-neutral-400"
              />
              <span className="text-xs text-neutral-300">—</span>
              <input
                type="date"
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
            <p className="text-[11px] text-neutral-400">
              💡 Combina categoría, valoración y fecha para encontrar las reseñas que buscas.
            </p>
          </div>
        )}

        <div className={`${nCard} p-5 sm:p-6 flex flex-col gap-4`}>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold">{data.rating}</span>
                <span className="text-lg" style={{ color: '#f59e0b' }}>
                  {'★'.repeat(Math.round(data.rating))}
                </span>
                <span className="text-xs text-neutral-400">
                  ({data.userRatingsTotal} reseña{data.userRatingsTotal !== 1 ? 's' : ''})
                </span>
              </div>
            </div>
            <span className="text-xs text-neutral-400">
              {selectedCategory
                ? `${filtered.length} reseñas · Categoría: ${selectedCategory}`
                : `${filtered.length} ${bpConnected ? 'mostradas' : 'mostradas (máx. 5 sin conectar)'}`}
            </span>
          </div>

          {filtered.length > 0 ? (
            <div className="flex flex-col gap-3">
              {filtered.slice(0, 10).map((review, i) => (
                <div
                  key={i}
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
                    {review.rating < 4 && (
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 shrink-0">Crítica</span>
                    )}
                    {features?.includes('ai-responses') ? (
                      <button
                        onClick={() => setResponseModal({ ...review, placeId: data.placeId })}
                        aria-label={`Abrir asistente de respuesta para ${review.authorName}`}
                        className="text-[10px] font-medium px-2 py-0.5 rounded bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 hover:bg-violet-200 dark:hover:bg-violet-800/40 transition-colors disabled:opacity-50 shrink-0"
                      >
                        <span className="sm:hidden">IA</span>
                        <span className="hidden sm:inline">Responder con IA</span>
                      </button>
                    ) : (
                      <a
                        href="/pricing"
                        className="text-[10px] font-medium px-2 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400 hover:text-neutral-600 transition-colors shrink-0"
                      >
                        <span className="sm:hidden">IA</span>
                        <span className="hidden sm:inline">IA disponible en Avanzado</span>
                      </a>
                    )}
                    <span className="text-xs text-neutral-400 ml-auto hidden sm:inline shrink-0">
                      {fmtDate(review.time)}
                    </span>
                    <span className="text-xs text-neutral-400 shrink-0">
                      {review.relativeTimeDescription}
                    </span>
                  </div>
                  {review.text && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                      {review.text}
                    </p>
                  )}
                </div>
              ))}
              <a
                href={googleLink || `https://www.google.com/maps/place/?q=place_id:${data.placeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-neutral-400 hover:text-neutral-950 dark:hover:text-neutral-100 underline transition-colors text-center pt-2"
              >
                Ver todas las reseñas en Google →
              </a>
            </div>
          ) : (
            <p className="text-sm text-neutral-400 text-center py-6">No hay reseñas con estos filtros</p>
          )}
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
        <ResponseModal
          review={responseModal}
          businessName={data.name}
          businessId={businessId}
          googleLink={googleLink}
          onClose={() => setResponseModal(null)}
        />
      )}
    </>
  );
};

export default GoogleReviewsSection;
