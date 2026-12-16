import Link from "next/link";

const principles = [
  {
    number: "01",
    title: "Structured learning",
    description: "Follow clear learning directions that make technology topics easier to approach step by step.",
  },
  {
    number: "02",
    title: "Practical resources",
    description: "Discover useful learning materials that support practice and help strengthen your understanding.",
  },
  {
    number: "03",
    title: "Beginner-friendly clarity",
    description: "Build your foundations at your own pace, focusing on understanding rather than rushing ahead.",
  },
];

export default function AboutPage() {
  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-16 text-[#F4F7FC] sm:px-8 sm:py-20 lg:px-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[28rem] w-[28rem] rounded-full bg-[#397BFF]/20 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -left-40 -z-10 h-[25rem] w-[25rem] rounded-full bg-[#B8F36B]/10 blur-[110px]" />
      <section className="mx-auto max-w-6xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.24em] text-[#B8F36B]">About Skillory Space</p>
        <div className="mt-6 grid gap-10 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Technology learning,
              <span className="block text-[#397BFF]">made clear.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-8 text-[#C4CEE0] sm:text-lg">
              Skillory Space is a digital learning ecosystem built around structured roadmaps, practical resources and technology skills for ambitious beginners.
            </p>
            <p className="mt-4 max-w-2xl text-base leading-8 text-[#AEBBD1]">
              Our aim is to make the learning journey easier to navigate: understand the foundations, explore useful materials and keep building your skills one step at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/explore" className="inline-flex items-center justify-center rounded-xl bg-[#397BFF] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#397BFF]/20 transition hover:-translate-y-0.5 hover:bg-[#2869ED] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">Explore topics →</Link>
              <Link href="/resources" className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] px-6 py-3 text-sm font-semibold text-[#F4F7FC] transition hover:border-[#B8F36B]/50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">View free resources</Link>
            </div>
          </div>
          <div className="rounded-3xl border border-[#397BFF]/25 bg-gradient-to-br from-[#397BFF]/15 to-white/[0.03] p-7 shadow-2xl shadow-black/10 backdrop-blur-xl sm:p-9">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#B8F36B]">The learning philosophy</p>
            <p className="mt-6 text-2xl font-semibold leading-relaxed text-[#F4F7FC] sm:text-3xl">
              Learn the basics.
              <span className="text-[#397BFF]"> Build the skills.</span>
              Keep moving forward.
            </p>
            <div className="mt-8 h-1 w-20 rounded-full bg-[#B8F36B]" />
            <p className="mt-5 text-sm leading-7 text-[#AEBBD1]">A learning journey is built through consistent steps, curiosity and practice.</p>
          </div>
        </div>
        <div className="mt-20">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">What guides us</p>
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {principles.map((principle) => (
              <article key={principle.number} className="rounded-2xl border border-white/10 bg-white/[0.045] p-6 backdrop-blur-xl transition duration-300 hover:border-[#397BFF]/50 hover:bg-white/[0.07] sm:p-7">
                <span className="font-mono text-sm text-[#B8F36B]">{principle.number}</span>
                <h2 className="mt-5 text-xl font-semibold text-[#F4F7FC]">{principle.title}</h2>
                <p className="mt-3 text-sm leading-7 text-[#AEBBD1]">{principle.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
