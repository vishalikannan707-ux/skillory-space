import Link from "next/link";

const categories = [
  ["Python", "python"],
  ["NumPy", "numpy"],
  ["Pandas", "pandas"],
  ["SQL", "sql"],
  ["Mathematics for ML", "mathematics-for-ml"],
  ["Machine Learning", "machine-learning"],
  ["Data Science", "data-science"],
  ["DSA", "dsa"],
  ["Career & Internship", "career-and-internship"],
];

export default function ExplorePage() {
  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-16 text-[#F4F7FC] sm:px-8 sm:py-20 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#397BFF]/20 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#B8F36B]/10 blur-[110px]" />
      <section className="mx-auto max-w-7xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#B8F36B]">Explore Skillory Space</p>
        <div className="mt-5 max-w-3xl">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Find your next
            <span className="block text-[#397BFF]">learning direction.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-[#C4CEE0] sm:text-lg">
            Explore technology topics, build strong foundations and discover learning resources that help you move forward one step at a time.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map(([category, slug], index) => (
            <Link key={slug} href={`/store?category=${slug}`} className="group rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
              <article className="h-full rounded-2xl border border-white/10 bg-white/[0.045] p-6 shadow-lg shadow-black/10 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#397BFF]/60 hover:bg-white/[0.075] sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm text-[#B8F36B]">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-xl text-[#397BFF] transition-transform group-hover:translate-x-1">→</span>
                </div>
                <h2 className="mt-7 text-xl font-semibold text-[#F4F7FC]">{category}</h2>
                <p className="mt-3 text-sm leading-7 text-[#AEBBD1]">Browse published resources in this learning category.</p>
                <div className="mt-6 h-px w-full bg-gradient-to-r from-[#397BFF]/60 to-transparent" />
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#B8F36B]">Explore topic</p>
              </article>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
