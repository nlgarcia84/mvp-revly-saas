import Image from "next/image";

const clientLogos = [
  {
    src: "/client-logos/adaralogo.webp",
    alt: "Adara",
    width: 1000,
    height: 392,
    needsLightSurface: false,
  },
  {
    src: "/client-logos/hfclogo.webp",
    alt: "Halal Fried Chicken",
    width: 884,
    height: 766,
    needsLightSurface: true,
  },
  {
    src: "/client-logos/salsabillogo.webp",
    alt: "Salsabil",
    width: 1000,
    height: 230,
    needsLightSurface: false,
  },
] as const;

function LogoGroup({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      aria-hidden={hidden}
      className="flex shrink-0 items-center gap-8 px-4 sm:gap-14 sm:px-7"
    >
      {clientLogos.map((logo) => (
        <div
          key={`${hidden ? "duplicate-" : ""}${logo.alt}`}
          className={`flex h-20 w-44 shrink-0 items-center justify-center rounded-xl border border-white/8 px-5 transition-colors hover:border-white/15 sm:w-52 ${
            logo.needsLightSurface
              ? "bg-white hover:bg-white"
              : "bg-white/[0.025] hover:bg-white/[0.05]"
          }`}
        >
          <Image
            src={logo.src}
            alt={hidden ? "" : logo.alt}
            width={logo.width}
            height={logo.height}
            sizes="208px"
            className="h-14 w-full object-contain"
          />
        </div>
      ))}
    </div>
  );
}

export default function ClientLogoCarousel() {
  return (
    <section
      aria-label="Clientes de Revly"
      className="border-y border-white/10 bg-[#0b0b0f] py-10 sm:py-12"
    >
      <div className="mx-auto max-w-7xl overflow-hidden px-5 sm:px-8">
        <p className="mb-7 text-center text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
          Negocios que confían en Revly
        </p>
        <div className="relative -mx-5 overflow-hidden sm:-mx-8">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#0b0b0f] to-transparent sm:w-28" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#0b0b0f] to-transparent sm:w-28" />
          <div className="client-logo-marquee flex w-max hover:[animation-play-state:paused]">
            <LogoGroup />
            <LogoGroup hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
