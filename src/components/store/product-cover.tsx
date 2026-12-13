type ProductCoverProps = {
  imageUrl: string | null;
  title: string;
  className?: string;
};

export function ProductCover({ imageUrl, title, className = "" }: ProductCoverProps) {
  return (
    <div className={`group relative isolate overflow-hidden rounded-[1.75rem] border border-white/15 bg-gradient-to-br from-[#18345F] via-[#14284B] to-[#101B35] shadow-[0_24px_65px_rgba(3,10,28,0.3)] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-12 -top-16 size-64 rounded-full border border-[#397BFF]/25 bg-[#397BFF]/[0.12] shadow-[0_0_90px_rgba(57,123,255,0.25)]" />
        <div className="absolute -bottom-28 -left-10 size-72 rounded-full border border-white/10" />
        <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#101B35]/90 via-[#101B35]/25 to-transparent" />
      </div>
      {imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={`${title} cover`}
          className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-[1.025]"
        />
      )}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[#101B35]/90 via-[#101B35]/25 to-transparent" />
      <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 sm:inset-x-7 sm:bottom-7">
        <span className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/75">
          SKILLORY SPACE
        </span>
        <span aria-hidden="true" className="size-2.5 rounded-full bg-[#B8F36B] shadow-[0_0_18px_rgba(184,243,107,0.9)]" />
      </div>
    </div>
  );
}
