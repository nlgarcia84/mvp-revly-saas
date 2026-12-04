'use client';

// ─── Sub-navegación del negocio ──────────────────────
// Pestañas de primer nivel dentro de /business/[id]. Vive en el
// layout, así que permanece fija al hacer scroll y el negocio se
// carga una sola vez aunque cambies de sección.
//
// El estado activo se deriva de la URL (usePathname), no de un
// estado local: cada sección es una ruta real, por lo que se puede
// marcar, compartir y usar el botón atrás del navegador.
// ────────────────────────────────────────────────────

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export const BUSINESS_TABS = [
  { href: '', label: 'Resumen' },
  { href: '/clientes', label: 'Clientes' },
  { href: '/reputacion', label: 'Reputación' },
  { href: '/reservas', label: 'Reservas' },
  { href: '/redes', label: 'Redes sociales' },
  { href: '/local', label: 'Mi local' },
  { href: '/settings', label: 'Ajustes' },
] as const;

const BusinessSubnav = ({ businessId }: { businessId: string }) => {
  const pathname = usePathname();

  const isActive = (suffix: string) => {
    const base = `/business/${businessId}`;
    const target = suffix ? `${base}${suffix}` : base;
    return pathname === target || (Boolean(suffix) && pathname.startsWith(`${target}/`));
  };

  return (
    <nav
      aria-label="Secciones del negocio"
      className="sticky top-0 z-30 min-w-0 rounded-xl border border-white/10 bg-(--dash-panel)/95 px-2 backdrop-blur"
    >
      <div className="flex gap-1 overflow-x-auto p-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {BUSINESS_TABS.map((tab) => {
          const active = isActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={`/business/${businessId}${tab.href}`}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-lg border px-3 text-sm transition-colors ${
                active
                  ? 'neumo-inset border-violet-400/25 bg-violet-500/10 font-medium text-violet-100'
                  : 'border-transparent text-neutral-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BusinessSubnav;
