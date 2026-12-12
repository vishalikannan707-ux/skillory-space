export default function InstagramLoading() {
  return (
    <section aria-label="Loading Instagram dashboard" aria-busy="true" className="animate-pulse">
      <div className="mb-8 h-14 rounded-2xl border border-white/10 bg-white/[0.035]" />
      <div className="h-3 w-40 rounded bg-[#B8F36B]/20" />
      <div className="mt-4 h-12 max-w-xl rounded bg-white/[0.06]" />
      <div className="mt-4 h-4 max-w-2xl rounded bg-white/[0.04]" />
      <div className="mt-8 min-h-48 rounded-2xl border border-white/10 bg-white/[0.035]" />
    </section>
  );
}
