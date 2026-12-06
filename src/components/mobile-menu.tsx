'use client';

import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Button from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type NavigationLink = { href: string; label: string };

export default function MobileMenu({ links }: { links: NavigationLink[] }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 64rem)');
    const handleResize = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
    };
    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label="Abrir menú" className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/5 text-white transition-colors hover:bg-white/12 active:bg-white/18 lg:hidden">
        <Menu size={21} aria-hidden="true" />
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="landing-menu" overlayClassName="landing-menu-overlay">
        <header className="flex items-center justify-between gap-3 border-b border-white/15 px-5 py-3">
          <DialogTitle className="font-semibold">Menú</DialogTitle>
          <DialogClose aria-label="Cerrar menú" className="inline-flex size-11 items-center justify-center rounded-lg border border-white/20 text-white hover:bg-white/10 active:bg-white/15">
            <X size={20} aria-hidden="true" />
          </DialogClose>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
          <nav aria-label="Navegación móvil">
            <ul className="space-y-1">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <DialogClose asChild>
                    <a href={href} className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-white hover:bg-white/10">
                      {label}
                    </a>
                  </DialogClose>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-white/15 pt-4 min-[350px]:grid-cols-2">
            <DialogClose asChild>
              <Button as="link" variant="landing-secondary" href="/sign-in">Iniciar sesión</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button as="link" variant="landing-primary" href="/sign-up">Registrarse</Button>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
