'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getCustomerSummary } from '@/actions/customers';
import { getBusinessProfileStatus } from '@/actions/google-reviews';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBusiness } from '@/components/business-context';

type Summary = Awaited<ReturnType<typeof getCustomerSummary>>;
type OverviewState = {
  id: string;
  summary: Summary | null;
  googleConnected: boolean | null;
};

const metrics = [
  { key: 'total', label: 'Clientes registrados' },
  { key: 'invited', label: 'Invitaciones pendientes' },
  { key: 'redeemedThisMonth', label: 'Canjes este mes' },
] as const;

export default function BusinessSummary() {
  const { id, business, loading, error } = useBusiness();
  const [overview, setOverview] = useState<OverviewState | null>(null);
  const businessLoaded = Boolean(business);

  useEffect(() => {
    if (!businessLoaded) return;
    let active = true;

    void Promise.all([
      getCustomerSummary(id).catch(() => null),
      getBusinessProfileStatus(id).catch(() => null),
    ]).then(([summary, google]) => {
      if (active) setOverview({ id, summary, googleConnected: google?.connected ?? null });
    });

    return () => { active = false; };
  }, [businessLoaded, id]);

  const current = overview?.id === id ? overview : null;
  const setup = [
    ...(current?.googleConnected === false ? [
      { label: 'Conectar Google Business Profile', href: `/business/${id}/redes` },
    ] : []),
    ...(business && (!business.address || !business.openingHours) ? [
      { label: 'Completar los datos del local', href: `/business/${id}/local` },
    ] : []),
  ];

  if (error) return <p role="alert" className="text-sm text-red-400">{error}</p>;

  return (
    <div className="grid items-start gap-5">
      <Card aria-labelledby="loyalty-summary-heading">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle id="loyalty-summary-heading">Fidelización</CardTitle>
          <Link href={`/business/${id}/clientes`} className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-sm text-neutral-300 hover:bg-white/5 hover:text-white">
            Ver clientes <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </CardHeader>
        <CardContent>
          {current && !current.summary ? (
            <p role="status" className="text-sm text-neutral-300">No se pudieron cargar las métricas.</p>
          ) : (
            <dl aria-busy={loading || !current} className="neumo-inset grid grid-cols-1 divide-y divide-white/8 rounded-xl border border-white/10 bg-(--dash-well) sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {metrics.map(({ key, label }) => (
                <div key={key} className="flex flex-col gap-1.5 px-4 py-3.5 sm:px-5 sm:py-4">
                  <dt className="text-sm text-neutral-300">{label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums tracking-tight">
                    {current?.summary?.[key] ?? '—'}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      {setup.length > 0 && (
        <Card aria-labelledby="business-setup-heading">
          <CardHeader>
            <CardTitle id="business-setup-heading">Configuración pendiente</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-white/8">
              {setup.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm text-neutral-200 hover:bg-white/5">
                    {label} <ArrowUpRight size={16} className="shrink-0 text-neutral-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
