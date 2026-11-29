import { Card } from "@/components/ui/card";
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
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Explore</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">Learning categories</h1>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map(([category, slug]) => (
          <Link
            key={slug}
            href={`/store?category=${slug}`}
            className="rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy"
          >
            <Card className="h-full p-7 hover:border-burgundy/25">
              <h2 className="text-xl font-bold text-burgundy">{category}</h2>
              <p className="mt-3 text-sm leading-7 text-muted">
                Browse published resources in this learning category.
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
