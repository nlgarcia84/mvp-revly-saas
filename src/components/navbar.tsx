'use client';

import { signOut } from '@/actions/auth';

const Navbar = ({
  mobileOpen,
  onMenuToggle,
}: {
  mobileOpen?: boolean;
  onMenuToggle: () => void;
}) => {
  return (
    <header className="relative z-[60] flex h-14 shrink-0 items-center border-b border-white/10 bg-[#0b0b0f]/95 px-3 backdrop-blur-xl sm:px-5 lg:px-6">
      {/* Botón hamburguesa — solo visible en mobile (lg:hidden) */}
      <button
        onClick={onMenuToggle}
        className="relative z-[70] mr-2 flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-white/10 bg-[#17171d] text-white neumo-control transition-colors hover:bg-violet-500/10 hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 lg:hidden"
        aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={mobileOpen}
        aria-controls="dashboard-mobile-navigation"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

      {/* Logo de la aplicación */}
      <span className="text-lg font-semibold tracking-[-0.04em] text-white sm:text-xl">Revly</span>

      {/* Elementos alineados a la derecha */}
      <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
        <form action={signOut}>
          <button
            type="submit"
            className="min-h-10 cursor-pointer whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs text-neutral-300 transition-colors hover:border-violet-400/30 hover:bg-violet-500/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </header>
  );
};

export default Navbar;
