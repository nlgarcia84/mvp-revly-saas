'use client';

import { useEffect, useState } from 'react';
import MobileMenu from '@/components/mobile-menu';
import Button from '@/components/ui/button';

const navigation = [
  { href: '#producto', label: 'Producto' },
  { href: '#como-funciona', label: 'Cómo funciona' },
  { href: '/pricing', label: 'Precios' },
  { href: '/recursos', label: 'Recursos' },
];

export default function LandingHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let previous: boolean | undefined;
    const update = () => {
      const next = window.scrollY > 24;
      if (next !== previous) {
        previous = next;
        setScrolled(next);
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  return (
    <header data-scrolled={scrolled} className="landing-navbar dark-surface fixed inset-x-0 top-0 z-[60] border-b border-white/10 px-5 py-4 text-white sm:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <a href="/" className="flex items-center gap-2.5 text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-sm font-bold text-black">R</span>
          <span className="text-lg font-semibold tracking-tight">Revly</span>
        </a>
        <nav aria-label="Navegación principal" className="hidden items-center gap-7 text-sm text-neutral-300 lg:flex">
          {navigation.map(({ href, label }) => (
            <a key={href} href={href} className="rounded-sm transition-colors hover:text-white">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 sm:flex sm:gap-3">
            <Button as="link" variant="landing-secondary" href="/sign-in">Iniciar sesión</Button>
            <Button as="link" variant="landing-primary" href="/sign-up">Registrarse</Button>
          </div>
          <MobileMenu links={navigation} />
        </div>
      </div>
    </header>
  );
}
