'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, Check, Coffee, Copy, HeartHandshake, LoaderCircle, Mic, MicOff, PenLine, RotateCcw, Send, Sparkles, Star, X, Zap } from 'lucide-react';
import { generateReviewResponse, type ReviewResponsePreferences } from '@/actions/generate-response';
import { replyToGoogleReview } from '@/actions/google-reviews';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

export type ReviewDraft = {
  authorName: string;
  text: string;
  rating: number;
  reviewName?: string;
  placeId: string;
};

const field = 'neumo-inset mt-1.5 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-950 placeholder:text-stone-500 focus-visible:border-violet-500 focus-visible:outline-2 focus-visible:outline-violet-500/30 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-400';
const button = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 disabled:opacity-50';
const primary = `neumo-control ${button} bg-violet-700 text-white hover:bg-violet-800 dark:bg-violet-600 dark:hover:bg-violet-500`;
const secondary = `neumo-control ${button} border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800`;
const hint = 'text-xs text-stone-600 dark:text-neutral-400';

type SpeechRecognitionEventLike = Event & {
  resultIndex: number;
  results: {
    [index: number]: { [index: number]: { transcript: string } };
    length: number;
  };
};

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const toneOptions = [
  { value: 'cercano', label: 'Cercano', description: 'Humano y cálido', icon: Coffee },
  { value: 'profesional', label: 'Profesional', description: 'Claro y resolutivo', icon: BriefcaseBusiness },
  { value: 'formal', label: 'Formal', description: 'Cuidado y respetuoso', icon: PenLine },
  { value: 'empatico', label: 'Empático', description: 'Valida y repara', icon: HeartHandshake },
  { value: 'breve', label: 'Breve', description: 'Directo y conciso', icon: Zap },
] as const satisfies readonly {
  value: NonNullable<ReviewResponsePreferences['tone']>;
  label: string;
  description: string;
  icon: typeof Coffee;
}[];

export default function ReviewResponseAssistant({
  review, businessName, googleLink, businessId, onClose, restoreFocus, onPublished,
}: {
  review: ReviewDraft;
  businessName: string;
  googleLink?: string;
  businessId: string;
  onClose: () => void;
  restoreFocus: () => void;
  onPublished: (reviewName: string) => void;
}) {
  const { authorName, placeId, reviewName } = review;
  const [tone, setTone] = useState<NonNullable<ReviewResponsePreferences['tone']>>('cercano');
  const [context, setContext] = useState('');
  const [avoid, setAvoid] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [published, setPublished] = useState(false);
  const [listening, setListening] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const draftPanel = useRef<HTMLElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const speechRecognition = useRef<SpeechRecognitionInstance | null>(null);
  const focusEditor = useRef(false);
  const writing = visibleCount !== null;
  const busy = generating || publishing || writing;
  const draftReady = draft !== null;

  useEffect(() => () => {
    speechRecognition.current?.abort();
  }, []);

  useEffect(() => {
    if (!writing || !draft) return;

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const characters = Array.from(draft).length;
    const step = Math.max(2, Math.ceil(characters / 83));
    const interval = window.setInterval(() => {
      setVisibleCount((count) => {
        if (count === null || motion?.matches || count + step >= characters) return null;
        return count + step;
      });
    }, 24);

    return () => window.clearInterval(interval);
  }, [draft, writing]);

  useEffect(() => {
    if (writing && preview.current) preview.current.scrollTop = preview.current.scrollHeight;
  }, [visibleCount, writing]);

  useEffect(() => {
    if (!writing && !generating && focusEditor.current) {
      focusEditor.current = false;
      editor.current?.focus();
    }
  }, [generating, writing]);

  useEffect(() => {
    if (generating || writing || draftReady) {
      draftPanel.current?.scrollIntoView?.({ block: 'end' });
    }
  }, [draftReady, generating, writing]);

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    setCopied(false);
    try {
      const response = await generateReviewResponse(review.text, businessName, review.rating, { tone, context, avoid });
      setDraft(response);
      if (response && !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
        setVisibleCount(0);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo generar el borrador.');
    } finally {
      setGenerating(false);
    }
  };

  const handleVoicePrompt = () => {
    if (listening) {
      speechRecognition.current?.stop();
      return;
    }

    const speechWindow = window as WindowWithSpeechRecognition;
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError('El dictado por voz no está disponible en este navegador. Puedes escribir la instrucción manualmente.');
      return;
    }

    const recognition = new Recognition();
    recognition.lang = navigator.language || 'es-ES';
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const transcript = Array.from({ length: event.results.length - event.resultIndex }, (_, index) =>
        event.results[event.resultIndex + index][0].transcript,
      ).join(' ').trim();
      if (transcript) {
        setContext((current) => current ? `${current.trim()} ${transcript}` : transcript);
        setError('');
      }
    };
    recognition.onerror = () => {
      setError('No se pudo captar la voz. Comprueba el permiso del micrófono e inténtalo de nuevo.');
      setListening(false);
      speechRecognition.current = null;
    };
    recognition.onend = () => {
      setListening(false);
      speechRecognition.current = null;
    };
    speechRecognition.current = recognition;
    setError('');
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      speechRecognition.current = null;
      setError('No se pudo iniciar el dictado por voz. Inténtalo de nuevo.');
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
        onPublished(reviewName);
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
    <Dialog open onOpenChange={(open) => {
      if (!open && !publishing) onClose();
    }}>
      <DialogContent
        onPointerDownOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          restoreFocus();
        }}
      >
        <header className="flex items-start gap-3 border-b border-stone-200 px-5 py-4 sm:px-6 dark:border-neutral-800">
          <span className="assistant-orb" data-active={generating || writing} aria-hidden="true">
            <span className="assistant-orb__halo" />
            <span className="assistant-orb__surface">
              <Sparkles size={18} />
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="font-semibold sm:text-lg">Asistente de respuesta Revly</DialogTitle>
            <DialogDescription className="mt-0.5 text-sm text-stone-600 dark:text-neutral-400">
              Prepara y revisa una respuesta para Google.
            </DialogDescription>
          </div>
          <DialogClose aria-label="Cerrar asistente" disabled={publishing} className={`${button} size-10 shrink-0 px-0 text-stone-600 hover:bg-stone-100 dark:text-neutral-300 dark:hover:bg-neutral-800`}>
            <X size={18} aria-hidden="true" />
          </DialogClose>
        </header>

        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <div className="grid gap-5 p-5 sm:p-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className="min-w-0 space-y-5">
              <figure className="neumo-raised rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
                <figcaption className="flex min-w-0 items-start justify-between gap-3">
                  <span className="break-words text-sm font-semibold [overflow-wrap:anywhere]">{authorName}</span>
                  <span className="flex shrink-0 items-center gap-1 text-sm font-medium">
                    <Star size={15} className="fill-amber-400 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    {review.rating}/5
                  </span>
                </figcaption>
                {review.text && <blockquote className="mt-2 max-h-24 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere] text-stone-700 dark:text-neutral-300">{review.text}</blockquote>}
              </figure>

              {!published && (
                <fieldset disabled={busy} className="min-w-0 space-y-3">
                  <legend className="mb-2 text-sm font-semibold">Preferencias de respuesta</legend>
                  <fieldset>
                    <legend className="mb-1.5 text-sm font-medium">Tono</legend>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2">
                      {toneOptions.map(({ value, label, description, icon: Icon }) => (
                        <label key={value} className="relative min-w-0">
                          <input
                            type="radio"
                            name="review-response-tone"
                            value={value}
                            checked={tone === value}
                            onChange={() => setTone(value)}
                            className="peer sr-only"
                          />
                          <span className="neumo-choice flex h-full cursor-pointer flex-col gap-1.5 rounded-lg border border-stone-200 bg-white p-2 text-stone-800 transition-colors hover:border-violet-300 hover:bg-violet-50/50 peer-checked:border-violet-500 peer-checked:bg-violet-50 peer-checked:text-violet-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-600 peer-disabled:cursor-default peer-disabled:opacity-60 sm:p-2.5 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-violet-500 dark:hover:bg-violet-500/10 dark:peer-checked:border-violet-400 dark:peer-checked:bg-violet-500/15 dark:peer-checked:text-violet-100">
                            <span className="flex items-center justify-between gap-1">
                              <Icon size={16} aria-hidden="true" />
                              <Check size={14} aria-hidden="true" className={tone === value ? 'text-violet-700 dark:text-violet-300' : 'invisible'} />
                            </span>
                            <span className="text-xs font-semibold">{label}</span>
                            <span className="text-xs text-stone-600 dark:text-neutral-300">{description}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-stone-600 dark:text-neutral-400">
                      La respuesta conservará el idioma de la reseña.
                    </p>
                  </fieldset>
                  <label className="block text-sm font-medium">
                    Instrucción para Revly / contexto <span className={hint}>(opcional)</span>
                    <span className="relative block">
                      <textarea aria-label="Contexto e instrucción para Revly" className={`${field} min-h-24 pr-12`} rows={2} maxLength={500} value={context} onChange={(event) => setContext(event.target.value)} placeholder="Ej. Da las gracias y menciona que ampliamos el horario." />
                      <button
                        type="button"
                        onClick={handleVoicePrompt}
                        disabled={busy}
                        aria-label={listening ? 'Detener dictado por voz' : 'Dictar instrucción por voz'}
                        aria-pressed={listening}
                        className={`${button} absolute bottom-2 right-2 size-9 px-0 ${listening ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'text-stone-600 hover:bg-violet-50 dark:text-neutral-300 dark:hover:bg-violet-500/10'}`}
                      >
                        {listening ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
                      </button>
                    </span>
                    <span className={hint}>{listening ? 'Escuchando… pulsa de nuevo para detener.' : 'Escribe o dicta una instrucción. El audio se procesa en tu navegador.'}</span>
                  </label>
                  <label className="block text-sm font-medium">
                    Palabras o frases a evitar <span className={hint}>(opcional)</span>
                    <input className={field} maxLength={200} value={avoid} onChange={(event) => setAvoid(event.target.value)} placeholder="Ej. inconveniente, estimado cliente" />
                    <span className={hint}>Sepáralas con comas.</span>
                  </label>
                </fieldset>
              )}
            </div>

            <section ref={draftPanel} aria-labelledby="review-draft-heading" className="neumo-inset flex min-w-0 flex-col rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
              <h3 id="review-draft-heading" className="text-sm font-semibold">Borrador de respuesta</h3>

              {published ? (
                <p role="status" className="mt-4 flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                  <Check size={18} aria-hidden="true" /> Respuesta publicada en Google.
                </p>
              ) : generating ? (
                <p role="status" className="mt-4 flex items-center gap-2 text-sm text-stone-600 dark:text-neutral-300">
                  <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> Preparando tu respuesta…
                </p>
              ) : writing ? (
                <>
                  <span role="status" className="sr-only">Mostrando el borrador.</span>
                  <div ref={preview} aria-hidden="true" className="mt-3 max-h-60 overflow-y-auto whitespace-pre-wrap rounded-lg border border-stone-200 bg-white p-3 text-sm leading-relaxed [overflow-wrap:anywhere] dark:border-neutral-700 dark:bg-neutral-950">
                    {Array.from(draft ?? '').slice(0, visibleCount).join('')}
                    <span className="ml-0.5 inline-block h-4 w-0.5 align-middle bg-violet-600 motion-safe:animate-pulse dark:bg-violet-400" />
                  </div>
                  <button type="button" className={`${secondary} mt-3 self-start`} onClick={() => {
                    focusEditor.current = true;
                    setVisibleCount(null);
                  }}>
                    Mostrar texto completo
                  </button>
                </>
              ) : draft !== null ? (
                <label className="mt-3 flex flex-1 flex-col text-sm">
                  <span className={hint}>Revisa y edita el borrador antes de publicarlo.</span>
                  <textarea ref={editor} className={`${field} min-h-44 flex-1 leading-relaxed dark:bg-neutral-950`} rows={6} value={draft} disabled={publishing} onChange={(event) => {
                    setDraft(event.target.value);
                    setCopied(false);
                  }} />
                </label>
              ) : (
                <p className="mt-3 text-sm text-stone-600 dark:text-neutral-300">
                  Elige tus preferencias y genera un borrador para revisarlo aquí.
                </p>
              )}
              {error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">{error}</p>}
            </section>
          </div>
        </div>

        {!published && (
          <footer className="grid grid-cols-2 items-center gap-2 border-t border-stone-200 px-5 py-3 sm:flex sm:flex-wrap sm:justify-between sm:px-6 dark:border-neutral-800">
            <a href={googleLink || `https://www.google.com/maps/place/?q=place_id:${placeId}`} target="_blank" rel="noopener noreferrer" className={`${button} order-last px-2 text-stone-700 hover:bg-stone-100 sm:order-none sm:px-3.5 dark:text-neutral-300 dark:hover:bg-neutral-800`}>
              Abrir en Google <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <div className="contents sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <button type="button" className={draft === null ? primary : secondary} disabled={busy} onClick={handleGenerate}>
                {draft === null ? <Sparkles size={16} aria-hidden="true" /> : <RotateCcw size={16} aria-hidden="true" />}
                {generating ? 'Generando…' : draft === null ? 'Generar borrador' : 'Volver a generar'}
              </button>
              {draft !== null && (
                <button type="button" className={secondary} disabled={busy || !draft.trim()} onClick={handleCopy}>
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                  {copied ? 'Copiado' : 'Copiar respuesta'}
                </button>
              )}
              {reviewName && draft !== null && (
                <button type="button" className={`${primary} px-2 sm:px-3.5`} disabled={busy || !draft.trim()} onClick={handlePublish}>
                  <Send size={16} aria-hidden="true" /> {publishing ? 'Publicando…' : 'Publicar en Google'}
                </button>
              )}
            </div>
            {!reviewName && draft !== null && <p className={`${hint} w-full`}>Conecta Google Business Profile para publicar desde Revly.</p>}
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );
}
