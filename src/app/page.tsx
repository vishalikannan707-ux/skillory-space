import { HomeHero } from "@/components/home/hero";
import { Card } from "@/components/ui/card";
import Link from "next/link";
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

  return (
    <>
      <HomeHero />

      <section className="bg-ivory py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
            Explore
          </p>
          <h2 className="editorial-heading mt-3 text-4xl text-oxblood sm:text-5xl">
            Choose your learning path
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map(([category, slug], index) => (
              <Link
                key={slug}
                href={`/store?category=${slug}`}
                className="group rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
              >
                <Card className="p-6 hover:-translate-y-1 hover:border-burgundy/25">
                  <p className="font-mono text-xs text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-8 text-xl font-bold text-ink group-hover:text-burgundy">
                    {category}
                  </h3>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-cream py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
                Digital store
              </p>
              <h2 className="editorial-heading mt-3 text-4xl text-oxblood sm:text-5xl">
                Featured resources
              </h2>
            </div>
            <Link href="/store" className="text-sm font-bold text-burgundy">
              View store →
            </Link>
          </div>
          {featuredProducts.length ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.map((product) => (
                <Card key={product.id} className="p-6">
                  <p className="font-mono text-xs uppercase tracking-[0.16em] text-burgundy">
                    {product.categories?.name ?? "Digital resource"}
                  </p>
                  <h3 className="mt-3 text-xl font-bold text-ink">{product.title}</h3>
                  <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted">
                    {product.short_description ?? product.description ?? ""}
                  </p>
                  <Link
                    href={`/store/${product.slug}`}
                    className="mt-5 inline-flex font-bold text-burgundy"
                  >
                    View resource
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="mt-10 border-dashed p-10 text-center">
              <p className="text-lg font-bold text-ink">No published products yet.</p>
              <p className="mt-2 text-sm text-muted">
                Browse the store or check back when new learning resources are published.
              </p>
            </Card>
          )}
        </div>
      </section>

      <section className="bg-oxblood py-20 text-ivory sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:px-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-rose-beige">
              Free resources
            </p>
            <h2 className="editorial-heading mt-3 text-4xl sm:text-5xl">
              Start learning today
            </h2>
            <p className="mt-6 max-w-lg leading-8 text-cream/80">
              Access roadmaps, checklists, notes, templates, and beginner
              guides designed to make your next step clear.
            </p>
            <Link
              href="/resources"
              className="mt-8 inline-flex h-11 items-center rounded-full border border-cream/40 px-5 text-sm font-bold"
            >
              Browse resources
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {["Learning roadmaps", "Practical checklists", "Project guides", "Templates"].map(
              (resource) => (
                <Card key={resource} className="border-cream/10 bg-cream p-6">
                  <h3 className="font-bold text-burgundy">{resource}</h3>
                </Card>
              ),
            )}
          </div>
        </div>
      </section>

      <section className="bg-ivory py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
            Practical learning
          </p>
          <h2 className="editorial-heading mt-3 text-4xl text-oxblood sm:text-5xl">
            Learn by building
          </h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              ["Build", "Complete focused exercises and real-world projects."],
              ["Review", "Use clear explanations and structured reference materials."],
              ["Grow", "Create a portfolio of useful technical work."],
            ].map(([title, description]) => (
              <Card key={title} className="p-7">
                <h3 className="text-xl font-bold text-burgundy">{title}</h3>
                <p className="mt-3 leading-7 text-muted">{description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-burgundy/10 bg-cream py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 md:grid-cols-[1fr_0.8fr] lg:px-12">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
              Newsletter
            </p>
            <h2 className="editorial-heading mt-3 text-4xl text-oxblood">
              Useful learning updates
            </h2>
          </div>
          <form action={subscribeNewsletter} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1">
              <span className="mb-2 block text-sm font-bold text-ink">Email address</span>
              <input
                type="email"
                name="email"
                required
                placeholder="you@example.com"
                className="h-12 w-full rounded-xl border border-burgundy/20 bg-ivory px-4 text-sm"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="consent" required />
              I consent to newsletters
            </label>
            <button
              type="submit"
              className="h-12 rounded-full border border-burgundy bg-burgundy px-6 text-sm font-bold text-ivory hover:bg-oxblood"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>

      <section className="bg-ivory py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <h2 className="editorial-heading text-4xl text-oxblood sm:text-5xl">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-burgundy/10 border-y border-burgundy/10">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-5">
                <summary className="cursor-pointer list-none pr-8 text-base font-bold text-ink marker:hidden">
                  {question}
                </summary>
                <p className="mt-3 max-w-2xl leading-7 text-muted">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
