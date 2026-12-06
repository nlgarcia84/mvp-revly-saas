"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type Logo = { name: string; src: string; height: number };

const controlClass = "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-violet-200 hover:bg-violet-300/10 disabled:opacity-30";

export default function LandingLogoCarousel({ logos }: { logos: Logo[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  const canScroll = !edges.start || !edges.end;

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
  }, [updateEdges, logos.length]);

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
    <section aria-labelledby="landing-logos-title" className="relative overflow-hidden px-5 pt-9 pb-3 sm:px-8 sm:pt-12">
      <div className="mx-auto max-w-[42rem]">
        <h2 id="landing-logos-title" className="text-center text-sm font-medium text-violet-100 sm:text-base">
          Clientes y colaboradores
        </h2>

        <div className="mt-3 flex items-center gap-1 sm:mt-4 sm:gap-3">
          {canScroll && (
            <button type="button" className={controlClass} aria-label="Logo anterior" aria-controls="landing-logos" disabled={edges.start} onClick={() => move(-1)}>
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
          )}
          <ul
            ref={track}
            id="landing-logos"
            aria-label="Logos de clientes y colaboradores"
            className="flex min-w-0 flex-1 snap-x snap-mandatory items-center justify-center-safe overflow-x-auto py-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-300"
            tabIndex={canScroll ? 0 : undefined}
            onScroll={(event) => updateEdges(event.currentTarget)}
          >
            {logos.map((logo) => (
              <li
                key={logo.name}
                className="grid h-12 w-32 shrink-0 snap-start place-items-center border-r border-violet-300/15 px-2 last:border-r-0 sm:w-40 sm:px-3"
              >
                <Image
                  src={logo.src}
                  alt={logo.name}
                  width={136}
                  height={logo.height}
                  className="h-auto max-h-10 w-auto max-w-full object-contain brightness-0 invert"
                />
              </li>
            ))}
          </ul>
          {canScroll && (
            <button type="button" className={controlClass} aria-label="Logo siguiente" aria-controls="landing-logos" disabled={edges.end} onClick={() => move(1)}>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
