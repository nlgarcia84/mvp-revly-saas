import Link from 'next/link';
import { ArrowUpRight, Store } from 'lucide-react';
import Button from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type DashboardOverviewProps = {
  name: string;
  planLabel: string;
  businesses: { id: string; name: string }[];
};

export default function DashboardOverview({ name, planLabel, businesses }: DashboardOverviewProps) {
  return (
    <div className="stagger mx-auto w-full max-w-5xl space-y-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 py-1">
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-50 sm:text-3xl">
          {name ? `Hola, ${name}` : 'Dashboard'}
        </h1>
        <Link href="/profile" className="text-sm text-neutral-400 underline-offset-4 hover:text-white hover:underline">
          {planLabel}
        </Link>
      </header>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Negocios recientes</CardTitle>
          {businesses.length > 0 && (
            <Link href="/business" className="min-h-10 inline-flex items-center gap-1.5 rounded-md px-2 text-sm text-neutral-300 hover:bg-white/5 hover:text-white">
              Ver todos <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
        </CardHeader>
        <CardContent>
          {businesses.length ? (
            <ul className="neumo-inset divide-y divide-white/8 rounded-xl border border-white/10 bg-(--dash-well) px-2 py-1">
              {businesses.map((business) => (
                <li key={business.id}>
                  <Link href={`/business/${business.id}`} className="group flex min-h-14 items-center gap-3 rounded-lg px-3 text-sm hover:bg-white/5">
                    <Store size={17} className="shrink-0 text-neutral-400" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{business.name}</span>
                    <ArrowUpRight size={15} className="shrink-0 text-neutral-400 group-hover:text-white" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="neumo-inset flex flex-col items-start gap-3 rounded-xl border border-white/10 bg-(--dash-well) p-4 sm:p-5">
              <p className="text-sm text-neutral-300">Añade tu primer negocio para gestionar sus reseñas y clientes.</p>
              <Button as="link" href="/business">Añadir negocio</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
