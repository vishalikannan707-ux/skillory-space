import Link from "next/link";

type LogoProps = {
  className?: string;
  compact?: boolean;
};

export function Logo({ className = "", compact = false }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="Skillory Space home"
      className={`inline-flex items-center gap-3 text-burgundy ${className}`}
    >
      <span
        aria-hidden="true"
        className="grid size-10 place-items-center rounded-full border border-burgundy/30 bg-ivory font-serif text-2xl"
      >
        S
      </span>
      {!compact && (
        <span>
          <span className="block text-sm font-bold tracking-[0.08em]">
            SKILLORY
          </span>
          <span className="block text-[0.65rem] font-semibold tracking-[0.28em] text-muted">
            SPACE
          </span>
        </span>
      )}
    </Link>
  );
}
