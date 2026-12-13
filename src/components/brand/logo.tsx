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
      className={`group inline-flex shrink-0 items-baseline gap-2 text-[#F4F7FC] ${className}`}
    >
      <span className="text-[1.3rem] font-bold leading-none tracking-[-0.055em] sm:text-[1.55rem]">
        Skillory
      </span>
      {!compact && (
        <span className="editorial-script text-[1.55rem] leading-none text-[#B8F36B] transition-transform duration-300 group-hover:-rotate-3 sm:text-[1.9rem]">
          Space
        </span>
      )}
      {compact && (
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#B8F36B]" />
      )}
    </Link>
  );
}
