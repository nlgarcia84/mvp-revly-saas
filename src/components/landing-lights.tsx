"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

export default function LandingLights() {
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;

  return (
    <>
      <div aria-hidden="true" data-paused={paused} className="landing-lights">
        <div className="landing-light landing-light-violet" />
        <div className="landing-light landing-light-cyan" />
        <div className="landing-light landing-light-pink" />
      </div>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "Reanudar luces" : "Pausar luces"}
        title={paused ? "Reanudar luces" : "Pausar luces"}
        className="absolute bottom-4 right-5 z-10 inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-[#111116]/80 text-white hover:bg-[#272136] motion-reduce:hidden sm:right-8"
      >
        <Icon size={16} aria-hidden="true" />
      </button>
    </>
  );
}
