"use client";

import { getBusinessProfileStatus } from "@/actions/google-reviews";
import { nCard } from "@/components/ui/card";
import { useCallback, useEffect, useState } from "react";

type GoogleStatus = Awaited<ReturnType<typeof getBusinessProfileStatus>>;

const GoogleLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const CheckIcon = () => (
  <svg
    className="w-4 h-4 shrink-0"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const SocialConnectionsSection = ({
  businessId,
  onConnected,
}: {
  businessId: string;
  onConnected?: () => void;
}) => {
  const [google, setGoogle] = useState<GoogleStatus | null>(null);
  const [mask, setMask] = useState(false);

  const load = useCallback(async () => {
    setMask(true);
    try {
      setGoogle(await getBusinessProfileStatus(businessId));
      if (onConnected) onConnected();
    } finally {
      setMask(false);
    }
  }, [businessId, onConnected]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-5 stagger">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-blue-600">
            Google Business Profile
          </h2>
          <p className="text-xs text-neutral-400 mt-2">
            Conecta Google para sincronizar todas las reseñas y responderlas
            desde Revly.
          </p>
        </div>
        <button
          onClick={load}
          disabled={mask}
          className="text-xs px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-950 dark:hover:border-neutral-100 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {mask ? "Comprobando..." : "Actualizar"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <div className={`${nCard} flex flex-col gap-4 p-5 sm:p-6`}>
          <div className="flex items-center gap-2">
            <GoogleLogo className="w-5 h-5 text-blue-600" />
            <h3 className="text-sm font-semibold">Google</h3>
          </div>

          {google === null ? (
            <p className="text-xs text-neutral-400">
              Comprobando conexión...
            </p>
          ) : google.connected ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-xs bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 px-3 py-2 rounded-md border border-emerald-200 dark:border-emerald-800">
                <CheckIcon />
                Conectado a Google Business Profile
              </div>
              <p className="text-xs text-neutral-400">
                Verás todas las reseñas de Google de tu negocio en el
                dashboard.
              </p>
              <a
                href={`/api/google-business/disconnect?businessId=${businessId}`}
                className="text-xs text-red-400 hover:text-red-500 underline transition-colors w-fit cursor-pointer"
              >
                Desconectar Google
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-neutral-400">
                Conecta tu cuenta de Google Business Profile para ver todas las
                reseñas de tu negocio. Si no lo conectas, verás las últimas 5
                reseñas con Google Places.
              </p>
              <a
                href={`/api/google-business/connect?businessId=${businessId}&returnTo=reputacion`}
                className="inline-flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors w-fit"
              >
                <GoogleLogo className="w-4 h-4" />
                Conectar con Google
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SocialConnectionsSection;
