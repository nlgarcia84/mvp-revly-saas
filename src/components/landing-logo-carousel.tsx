"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useState } from "react";

type Logo = { name: string; src: string; height: number };

export default function LandingLogoCarousel({ logos }: { logos: Logo[] }) {
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;

  return (
    <section aria-labelledby="landing-logos-title" className="relative overflow-hidden px-5 pt-9 pb-3 sm:px-8 sm:pt-12">
      <div className="mx-auto max-w-[42rem]">
        <h2 id="landing-logos-title" className="text-center text-sm font-medium text-violet-100 sm:text-base">
          Clientes y colaboradores
        </h2>
        <div className="relative mt-3 sm:mt-4">
          <div className="landing-logo-window" data-paused={paused} id="landing-logos">
            <div className="landing-logo-track">
              {[false, true].map((duplicate) => (
                <ul key={String(duplicate)} className="landing-logo-group" aria-hidden={duplicate || undefined}>
                  {logos.map((logo) => (
                    <li key={logo.name} className="grid h-14 shrink-0 place-items-center px-4 sm:h-16">
                      <Image
                        src={logo.src}
                        alt={duplicate ? "" : logo.name}
                        width={136}
                        height={logo.height}
                        className="h-auto max-h-11 w-auto max-w-full object-contain brightness-0 invert"
                      />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            aria-controls="landing-logos"
            aria-label={paused ? "Reanudar logos" : "Pausar logos"}
            title={paused ? "Reanudar logos" : "Pausar logos"}
            className="ml-auto flex size-11 items-center justify-center rounded-full text-violet-200 hover:bg-violet-300/10 motion-reduce:hidden"
          >
            <Icon size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
