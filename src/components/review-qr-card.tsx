'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, ExternalLink, Link2 } from 'lucide-react';
import QRCode from 'qrcode';

import { getReviewUrl } from '@/lib/google-review-url';

const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';
const secondaryActionClass = actionClass + ' border border-stone-300 hover:bg-stone-100 dark:border-neutral-700 dark:hover:bg-neutral-800';

export default function ReviewQrCard({
  businessName,
  settingsHref,
  googleLink,
}: {
  businessName: string;
  settingsHref: string;
  googleLink?: string | null;
}) {
  const reviewUrl = getReviewUrl(googleLink);
  const [qr, setQr] = useState<{ link: string; image: string }>();
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!reviewUrl) return;

    let active = true;
    QRCode.toDataURL(reviewUrl, { width: 720, margin: 4 })
      .then((image) => {
        if (active) setQr({ link: reviewUrl, image });
      })
      .catch(() => {
        if (active) setStatus('No se pudo generar el QR. Puedes compartir el enlace.');
      });

    return () => {
      active = false;
    };
  }, [reviewUrl]);

  const qrImage = qr?.link === reviewUrl ? qr?.image : undefined;

  async function copyLink() {
    if (!reviewUrl) return;

    try {
      await navigator.clipboard.writeText(reviewUrl);
      setStatus('Enlace copiado.');
    } catch {
      setStatus('No se pudo copiar. Abre el enlace y cópialo desde el navegador.');
    }
  }

  async function downloadPoster() {
    if (!qrImage) return;

    try {
      const image = new Image();
      image.src = qrImage;
      await image.decode();

      const canvas = document.createElement('canvas');
      canvas.width = 1240;
      canvas.height = 1754;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');

      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#1c1917';
      context.textAlign = 'center';
      context.font = '44px system-ui, sans-serif';
      context.fillText(businessName, 620, 280, 1000);
      context.font = 'bold 68px system-ui, sans-serif';
      context.fillText('¿Cómo fue tu visita?', 620, 430, 1100);
      context.drawImage(image, 260, 535, 720, 720);
      context.font = '42px system-ui, sans-serif';
      context.fillText('Escanea el QR para dejar una reseña en Google', 620, 1400, 1100);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = 'cartel-resenas-google.png';
      link.click();
      setStatus('Cartel descargado.');
    } catch {
      setStatus('No se pudo descargar el cartel. Inténtalo de nuevo.');
    }
  }

  return (
    <section aria-labelledby="review-qr-title" className="rounded-xl border border-stone-200 p-5 dark:border-neutral-800">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="review-qr-title" className="font-semibold">Conseguir reseñas en Google</h2>
          {reviewUrl ? (
            <>
              <p className="mt-1 text-sm text-stone-600 dark:text-neutral-400">
                Comparte el enlace con tus clientes o coloca el cartel en el local. El QR abre el formulario de reseñas de Google.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  className={actionClass + ' bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-700'}
                  type="button"
                  onClick={downloadPoster}
                  disabled={!qrImage}
                >
                  <Download size={16} aria-hidden="true" /> Descargar cartel
                </button>
                <a className={secondaryActionClass} href={reviewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={16} aria-hidden="true" /> Abrir formulario
                </a>
                <button className={secondaryActionClass} type="button" onClick={copyLink}>
                  <Link2 size={16} aria-hidden="true" /> Copiar enlace
                </button>
              </div>
            </>
          ) : (
            <div className="mt-1 space-y-3 text-sm text-stone-600 dark:text-neutral-400">
              <p>En tu Perfil de Empresa de Google, abre «Leer reseñas» y «Conseguir más reseñas». Guarda ese enlace en los ajustes del negocio para activar el QR.</p>
              <Link href={settingsHref} className={secondaryActionClass}>Abrir ajustes</Link>
            </div>
          )}
          <p role="status" className="mt-2 text-sm text-stone-600 empty:hidden dark:text-neutral-400">{status}</p>
        </div>
        {qrImage && (
          // The QR is generated locally as a data URL.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrImage} alt="Código QR para dejar una reseña en Google" width={144} height={144} className="mx-auto shrink-0 rounded-lg bg-white md:mx-0" />
        )}
      </div>
    </section>
  );
}
