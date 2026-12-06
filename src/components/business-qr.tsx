'use client';

import { useId, useRef, useState } from 'react';
import { Download, QrCode } from 'lucide-react';
import QRCode from 'qrcode';

const controlClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';

export default function BusinessQR({ slug }: { slug: string }) {
  const titleId = useId();
  const descriptionId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [qr, setQr] = useState<{ link: string; image: string } | null>(null);
  const [error, setError] = useState(false);

  async function open() {
    const link = new URL('/' + slug, window.location.origin).href;
    setError(false);
    dialog.current?.showModal();

    if (qr?.link === link) return;
    setQr(null);
    try {
      const image = await QRCode.toDataURL(link, { width: 320, margin: 4 });
      setQr({ link, image });
    } catch {
      setError(true);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void open();
        }}
        className={controlClass + ' border border-stone-300 hover:bg-stone-100 dark:border-neutral-700 dark:hover:bg-neutral-800'}
      >
        <QrCode size={16} aria-hidden="true" /> QR de fidelización
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-stone-200 bg-white p-5 text-stone-950 shadow-xl backdrop:bg-black/60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
      >
        <div className="space-y-4">
          <div>
            <h2 id={titleId} className="text-lg font-semibold">QR de fidelización</h2>
            <p id={descriptionId} className="mt-1 text-sm text-stone-600 dark:text-neutral-400">
              Al escanearlo, tus clientes pueden registrarse para usar su tarjeta de fidelización en Revly.
            </p>
          </div>

          {qr ? (
            <img src={qr.image} alt="Código QR de la tarjeta de fidelización" width={256} height={256} className="mx-auto h-auto max-w-full rounded-lg bg-white" />
          ) : (
            <p role="status" className="text-sm text-stone-600 dark:text-neutral-400">
              {error ? 'No se pudo generar el QR. Cierra la ventana y vuelve a intentarlo.' : 'Generando código QR…'}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => dialog.current?.close()} className={controlClass + ' hover:bg-stone-100 dark:hover:bg-neutral-800'}>
              Cerrar
            </button>
            {qr && (
              <a href={qr.image} download={`qr-${slug}.png`} className={controlClass + ' bg-blue-700 text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-700'}>
                <Download size={16} aria-hidden="true" /> Descargar QR
              </a>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
