import { Card } from "@/components/ui/card";

const categories = ["Python", "NumPy", "Pandas", "SQL", "Mathematics for ML", "Machine Learning", "Data Science", "DSA", "Career & Internship"];

export default function ExplorePage() {
  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Explore</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">Learning categories</h1>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card key={category} className="p-7">
            <h2 className="text-xl font-bold text-burgundy">{category}</h2>
            <p className="mt-3 text-sm leading-7 text-muted">Resources and learning paths are being organized.</p>
          </Card>
        ))}
      </div>
    </main>
  );
}
