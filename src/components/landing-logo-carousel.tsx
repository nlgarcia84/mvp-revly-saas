"use client";

import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type Logo = { name: string; src: string | StaticImageData };

const logoSlots = 6;
const controlClass = "inline-flex size-11 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white/10 disabled:opacity-40";

export default function LandingLogoCarousel({ logos = [] }: { logos?: Logo[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const placeholders = logos.length === 0;
  const items = placeholders ? Array<null>(logoSlots).fill(null) : logos;

  const updateEdges = useCallback((list: HTMLUListElement) => {
    const start = list.scrollLeft <= 1;
    const end = list.scrollLeft >= list.scrollWidth - list.clientWidth - 1;
    setEdges((current) => current.start === start && current.end === end ? current : { start, end });
  }, []);

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    const observer = new ResizeObserver(() => updateEdges(list));
    observer.observe(list);
    return () => observer.disconnect();
  }, [updateEdges, items.length]);

  function move(direction: 1 | -1) {
    const list = track.current;
    const item = list?.firstElementChild;
    const next = item?.nextElementSibling;
    if (!list || !item || !next) return;
    const step = next.getBoundingClientRect().left - item.getBoundingClientRect().left;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollBy({ left: direction * step, behavior: reduceMotion ? "instant" : "smooth" });
  }

  return (
    <section aria-labelledby="landing-logos-title" className="relative overflow-hidden border-b border-white/10 bg-white/[0.025] px-5 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 id="landing-logos-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Clientes y colaboradores</h2>
            {placeholders && <p className="mt-1 text-sm text-neutral-300">Espacios reservados para los logos.</p>}
          </div>
          {items.length > 1 && (
            <div className="flex shrink-0 gap-2">
              <button type="button" className={controlClass} aria-label="Logo anterior" aria-controls="landing-logos" disabled={edges.start} onClick={() => move(-1)}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className={controlClass} aria-label="Logo siguiente" aria-controls="landing-logos" disabled={edges.end} onClick={() => move(1)}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
        <ul
          ref={track}
          id="landing-logos"
          aria-label={placeholders ? "Espacios para logos" : "Logos de clientes y colaboradores"}
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:thin] [scrollbar-color:#51465f_transparent] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
          tabIndex={0}
          onScroll={(event) => updateEdges(event.currentTarget)}
        >
          {items.map((logo, index) => (
            <li
              key={logo?.name ?? index}
              className="grid h-24 w-56 shrink-0 snap-start place-items-center rounded-xl border border-white/12 bg-[#121118] px-5"
            >
              {logo ? (
                <Image src={logo.src} alt={logo.name} width={156} height={48} className="h-12 w-full object-contain" />
              ) : (
                <>
                  <span className="sr-only">Espacio para logo</span>
                  <span aria-hidden="true" className="grid h-12 w-28 place-items-center rounded-lg border border-dashed border-white/20 text-neutral-400">
                    <ImageIcon size={20} strokeWidth={1.5} />
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
