import { ArrowRight, BookOpen, Bot, Boxes, Code2, Sparkles } from "lucide-react";
import Link from "next/link";
import { HomeHero } from "@/components/home/hero";
import { Card } from "@/components/ui/card";
import { subscribeNewsletter } from "@/lib/leads/actions";
import { getStoreProducts } from "@/lib/store/repository";
import { connection } from "next/server";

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
] as const;

const journey = [
  ["Python", "python", "Foundations"],
  ["SQL", "sql", "Data skills"],
  ["Maths for ML", "mathematics-for-ml", "Core theory"],
  ["Machine Learning", "machine-learning", "Applied models"],
] as const;

const learningPrinciples = [
  { number: "01", title: "Build", description: "Complete focused exercises and real-world projects.", icon: Code2 },
  { number: "02", title: "Review", description: "Use clear explanations and structured reference materials.", icon: BookOpen },
  { number: "03", title: "Grow", description: "Create a portfolio of useful technical work.", icon: Sparkles },
];

const faqs = [
  ["Who is Skillory Space for?", "Students and learners who want structured, practical technology education."],
  ["Are resources free?", "Both free learning resources and paid digital products will be available."],
  ["Can I learn as a beginner?", "Yes. The learning paths are designed to be clear and beginner-friendly."],
];

export const instant = false;

export default async function Home() {
  await connection();
  const featuredProducts = (await getStoreProducts({ sort: "featured" })).slice(0, 3);
  const journeySlugs: ReadonlySet<string> = new Set(
    journey.map(([, slug]) => slug),
  );
  const additionalCategories = categories.filter(([, slug]) => !journeySlugs.has(slug));

  return (
    <main className="overflow-hidden bg-[#101B35] text-[#F4F7FC]">
      <HomeHero />

      <section id="learning-journey" className="relative bg-[#101B35] py-20 sm:py-24 lg:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute -left-48 top-8 h-96 w-96 rounded-full bg-[#397BFF]/10 blur-[100px]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">A path that makes sense</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#F4F7FC] sm:text-5xl">
                Your <span className="editorial-script text-[#B8F36B]">learning journey</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-[#B8C4D9] sm:text-base">
              Start with the foundations, then build toward the skills you want to use.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {journey.map(([title, slug, description], index) => (
              <Link
                key={slug}
                href={`/store?category=${slug}`}
                className="group rounded-[1.35rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
              >
                <Card className="h-full min-h-[205px] p-6 transition duration-300 group-hover:-translate-y-1 group-hover:border-[#B8F36B]/45 group-hover:bg-white/[0.085] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs tracking-[0.14em] text-white/45">STEP {index + 1}</span>
                    <span className="grid size-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-sm font-semibold text-[#B8F36B] transition group-hover:border-[#B8F36B]/35 group-hover:bg-[#B8F36B] group-hover:text-[#101B35]">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-8 text-xl font-semibold tracking-[-0.035em] text-[#F4F7FC]">{title}</h3>
                  <p className="mt-1 text-sm text-[#B8C4D9]">{description}</p>
                  <div aria-hidden="true" className="mt-6 h-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-[#B8F36B] transition-all duration-500 group-hover:w-full" style={{ width: `${72 - index * 13}%` }} />
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-xs font-semibold uppercase tracking-[0.14em] text-white/45">Explore more</span>
            {additionalCategories.map(([category, slug]) => (
              <Link
                key={slug}
                href={`/store?category=${slug}`}
                className="rounded-full border border-white/15 bg-white/[0.035] px-3.5 py-2 text-xs font-medium text-white/75 transition hover:border-[#B8F36B]/50 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B]"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="relative border-y border-white/[0.06] bg-[#121F3A] py-20 sm:py-24">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-[-8rem] h-[32rem] w-[32rem] rounded-full bg-[#397BFF]/15 blur-[110px]" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Your space to grow</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#F4F7FC] sm:text-5xl">
              Learn with the <span className="editorial-script text-[#B8F36B]">right tools.</span>
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            <Link href="/resources" className="group rounded-[1.35rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
              <Card className="h-full min-h-[230px] p-6 transition duration-300 group-hover:-translate-y-1 group-hover:border-[#B8F36B]/40 sm:p-7">
                <div className="grid size-12 place-items-center rounded-2xl border border-[#B8F36B]/25 bg-[#B8F36B]/10 text-[#B8F36B]"><BookOpen size={21} /></div>
                <h3 className="mt-7 text-xl font-semibold text-[#F4F7FC]">Free resources</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Access roadmaps, checklists, notes, templates, and beginner guides designed to make your next step clear.</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {["Learning roadmaps", "Practical checklists", "Project guides", "Templates"].map((resource) => (
                    <span key={resource} className="rounded-full border border-white/10 bg-white/[0.035] px-2.5 py-1 text-[0.65rem] font-medium text-white/65">{resource}</span>
                  ))}
                </div>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B]">Explore resources <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
              </Card>
            </Link>
            <Link href="/store" className="group rounded-[1.35rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
              <Card className="h-full min-h-[230px] p-6 transition duration-300 group-hover:-translate-y-1 group-hover:border-[#397BFF]/60 sm:p-7">
                <div className="grid size-12 place-items-center rounded-2xl border border-[#397BFF]/35 bg-[#397BFF]/15 text-[#7EA8FF]"><Boxes size={21} /></div>
                <h3 className="mt-7 text-xl font-semibold text-[#F4F7FC]">Digital products</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Practical learning materials made to help you move from ideas to practice.</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B]">Visit the store <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></span>
              </Card>
            </Link>
            <Card className="min-h-[230px] p-6 sm:p-7">
              <div className="grid size-12 place-items-center rounded-2xl border border-[#B8F36B]/25 bg-[#B8F36B]/10 text-[#B8F36B]"><Bot size={21} /></div>
              <h3 className="mt-7 text-xl font-semibold text-[#F4F7FC]">Skillory AI</h3>
              <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">A learning and resource guide for questions that come up along the way.</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B]"><span className="size-1.5 rounded-full bg-[#B8F36B]" />Available from the chat button</span>
            </Card>
          </div>
        </div>
      </section>

      <section className="bg-[#101B35] py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Curated for practice</p>
              <h2 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#F4F7FC] sm:text-5xl">Featured <span className="editorial-script text-[#B8F36B]">resources</span></h2>
            </div>
            <Link href="/store" className="inline-flex items-center gap-2 text-sm font-semibold text-white/70 transition hover:text-[#B8F36B]">
              View all products <ArrowRight size={16} />
            </Link>
          </div>

          {featuredProducts.length ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product, index) => (
                <Card key={product.id} className="group overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-white/30">
                  <div className="relative aspect-[1.55/1] overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#397BFF]/75 via-[#244D9A] to-[#101B35] p-5 sm:p-6">
                    <div aria-hidden="true" className="absolute -right-10 -top-14 size-48 rounded-full border border-white/20 bg-white/[0.08] blur-[1px] transition-transform duration-700 group-hover:scale-110" />
                    <div aria-hidden="true" className="absolute -bottom-16 left-1/3 size-44 rounded-[2rem] border border-white/20 bg-[#101B35]/20 backdrop-blur-xl" />
                    <div className="relative flex h-full flex-col justify-between">
                      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-[#101B35]/25 px-3 py-1.5 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-white/85 backdrop-blur-lg">
                        <span className="size-1.5 rounded-full bg-[#B8F36B]" />{product.categories?.name ?? "Digital resource"}
                      </span>
                      <span className="text-right font-mono text-xs tracking-[0.16em] text-white/55">0{index + 1} / SKILLORY</span>
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-semibold tracking-[-0.025em] text-[#F4F7FC]">{product.title}</h3>
                    <p className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[#B8C4D9]">
                      {product.short_description ?? product.description ?? "A practical resource to support your learning journey."}
                    </p>
                    <Link
                      href={`/store/${product.slug}`}
                      className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B] transition hover:gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
                    >
                      View resource <ArrowRight size={15} />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="mt-10 border-dashed p-8 text-center sm:p-10">
              <p className="text-lg font-semibold text-[#F4F7FC]">No published products yet.</p>
              <p className="mt-2 text-sm text-[#B8C4D9]">Browse the store or check back when new learning resources are published.</p>
            </Card>
          )}
        </div>
      </section>

      <section className="border-y border-white/[0.06] bg-[#121F3A] py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16 lg:px-12">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Make learning practical</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#F4F7FC] sm:text-5xl">Learn by <span className="editorial-script text-[#B8F36B]">building.</span></h2>
            <p className="mt-5 max-w-lg text-sm leading-7 text-[#B8C4D9] sm:text-base">
              Move from understanding a concept to using it in work of your own.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {learningPrinciples.map(({ number, title, description, icon: Icon }) => (
              <Card key={title} className="p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-[#B8F36B]">{number}</span>
                  <Icon size={17} className="text-white/45" aria-hidden="true" />
                </div>
                <h3 className="mt-7 text-lg font-semibold text-[#F4F7FC]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">{description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#101B35] py-16 sm:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-[#397BFF]/15 blur-[90px]" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center lg:px-12">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Stay curious</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-[#F4F7FC] sm:text-4xl">Useful learning updates.</h2>
            <p className="mt-3 max-w-md text-sm leading-6 text-[#B8C4D9]">Occasional resources and ideas to help you keep moving forward.</p>
          </div>
          <form action={subscribeNewsletter} className="rounded-[1.35rem] border border-white/15 bg-white/[0.055] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1">
                <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Email address</span>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="you@example.com"
                  className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/70 px-4 text-sm text-[#F4F7FC] placeholder:text-white/40 focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15"
                />
              </label>
              <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_8px_24px_rgba(57,123,255,0.24)] transition hover:-translate-y-0.5 hover:bg-[#5790ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
                Subscribe <ArrowRight size={15} />
              </button>
            </div>
            <label className="mt-4 flex items-start gap-2.5 text-xs leading-5 text-white/55">
              <input type="checkbox" name="consent" required className="mt-0.5 size-4 accent-[#B8F36B]" />
              I consent to receive Skillory Space newsletters.
            </label>
          </form>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-[#121F3A] py-20 sm:py-24">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          <div className="text-center">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">A few helpful answers</p>
            <h2 className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-[#F4F7FC] sm:text-5xl">Questions, <span className="editorial-script text-[#B8F36B]">answered.</span></h2>
          </div>
          <div className="mt-9 divide-y divide-white/10 border-y border-white/10">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-base font-semibold text-[#F4F7FC] marker:hidden focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
                  {question}
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-white/15 text-lg font-normal text-[#B8F36B] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-[#B8C4D9]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
