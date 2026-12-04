import Link from "next/link";

// ─── Variantes visuales ──────────────────────────
// primary   → fondo oscuro en light / claro en dark, siempre con contraste alto
// secondary → superficie clara en light / oscura en dark
// ─────────────────────────────────────────────────
type Variant = "primary" | "secondary" | "landing-primary" | "landing-secondary";

const variantClass: Record<Variant, string> = {
  primary:
    "border-[#202020] bg-neutral-950 text-white hover:bg-neutral-800 dark:border-neutral-200 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200",
  secondary:
    "border-white/15 bg-white !text-black hover:bg-violet-100 hover:!text-black dark:border-neutral-700 dark:bg-neutral-900 dark:!text-neutral-100 dark:hover:bg-neutral-800",
  "landing-primary":
    "landing-button border-violet-100 bg-violet-50 text-stone-950 hover:border-violet-200 hover:bg-violet-100 active:border-violet-300 active:bg-violet-200",
  "landing-secondary":
    "landing-button border-white/25 bg-white/5 text-white hover:border-white/40 hover:bg-white/12 active:bg-white/18",
};

// ─── Clases base comunes a todas las variantes ───
const baseClass =
  "neumo-control inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-[18px] py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#050505] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer";

// ─── Tipos para los tres modos de render ─────────
// as="button" (default) → <button>
// as="link"             → <Link> de Next.js
// as="a"                → <a> nativo
// ─────────────────────────────────────────────────
type ButtonProps = {
  variant?: Variant;
  className?: string;
  children: React.ReactNode;
};

// Cada modo extiende las props nativas del elemento que renderiza,
// permitiendo pasar onClick, href, target, disabled, etc. directamente.
type ButtonAsButton = ButtonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { as?: "button" };

type ButtonAsLink = ButtonProps &
  React.ComponentPropsWithoutRef<typeof Link> & { as: "link" };

type ButtonAsAnchor = ButtonProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & { as: "a" };

// La unión de tipos hace que TS infiera automáticamente qué props
// son válidas según el valor de `as`.
type Props = ButtonAsButton | ButtonAsLink | ButtonAsAnchor;

const Button = (props: Props) => {
  // Extrae las props comunes y el resto se pasa al elemento nativo
  const { variant = "primary", className = "", children, ...rest } = props;

  // Combina clases base + variante + clases personalizadas
  const cls = `${baseClass} ${variantClass[variant]} ${className}`;

  // Render como Link de Next.js (navegación interna)
  // Descarta as, variant y className para no pasarlos al DOM
  if (props.as === "link") {
    const {
      as: _,
      variant: _v,
      className: _c,
      ...linkRest
    } = props as ButtonAsLink;
    return (
      <Link className={cls} {...linkRest}>
        {children}
      </Link>
    );
  }

  // Render como <a> nativo (links externos, target="_blank", etc.)
  if (props.as === "a") {
    const {
      as: _,
      variant: _v,
      className: _c,
      ...anchorRest
    } = props as ButtonAsAnchor;
    return (
      <a className={cls} {...anchorRest}>
        {children}
      </a>
    );
  }

  // Render como <button> (formularios, modales, etc.)
  // Es el caso por defecto cuando as no se especifica
  const {
    as: _,
    variant: _v,
    className: _c,
    ...buttonRest
  } = props as ButtonAsButton;
  return (
    <button className={cls} {...buttonRest}>
      {children}
    </button>
  );
};

export default Button;
