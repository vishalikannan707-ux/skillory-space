import Link from "next/link";
import { getFreeResources } from "@/lib/store/repository";
import { connection } from "next/server";

export const instant = false;

export default async function ResourcesPage() {
  await connection();
  const resourcesPromise = getFreeResources();
  return <Resources resourcesPromise={resourcesPromise} />;
}

async function Resources({
  resourcesPromise,
}: {
  resourcesPromise: ReturnType<typeof getFreeResources>;
}) {
  const resources = await resourcesPromise;

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-16 text-[#F4F7FC] sm:px-8 sm:py-20 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#397BFF]/20 blur-[110px]" />
      <section className="mx-auto max-w-6xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#B8F36B]">Learn without limits</p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
          Start with a clear
          <span className="block text-[#397BFF]">learning roadmap.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-8 text-[#C4CEE0] sm:text-lg">
          Explore free learning materials designed to help you practise, understand concepts and strengthen your technology foundations.
        </p>
        {resources.length ? (
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {resources.map((resource) => (
              <article key={resource.id} className="group rounded-2xl border border-white/10 bg-white/[0.045] p-6 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#397BFF]/60 hover:bg-white/[0.075] sm:p-8">
                <span className="inline-flex rounded-full border border-[#B8F36B]/30 bg-[#B8F36B]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B8F36B]">Free resource</span>
                <h2 className="mt-5 text-xl font-semibold text-[#F4F7FC]">{resource.title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#AEBBD1]">{resource.short_description ?? resource.description ?? "Free learning resource"}</p>
                <Link href={`/store/${resource.slug}`} className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
                  View free resource <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-2xl border border-dashed border-white/20 bg-white/[0.04] p-8 sm:p-10">
            <p className="text-xl font-semibold text-[#F4F7FC]">No free resources are published yet.</p>
            <p className="mt-3 text-sm leading-7 text-[#AEBBD1]">Browse the store for current learning materials.</p>
            <Link href="/store" className="mt-6 inline-flex items-center gap-2 font-semibold text-[#B8F36B] hover:text-white">Browse the store →</Link>
          </div>
        )}
      </section>
    </main>
  );
}
