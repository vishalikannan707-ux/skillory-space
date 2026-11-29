import Link from "next/link";
import { Card } from "@/components/ui/card";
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
    <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Free resources</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">Start with a clear roadmap</h1>
      {resources.length ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {resources.map((resource) => (
            <Card key={resource.id} className="p-6">
              <h2 className="text-xl font-bold text-burgundy">{resource.title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted">
                {resource.short_description ?? resource.description ?? "Free learning resource"}
              </p>
              <Link
                href={`/store/${resource.slug}`}
                className="mt-5 inline-flex font-bold text-burgundy"
              >
                View free resource
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-10 border-dashed p-8">
          <p className="text-lg font-bold text-ink">No free resources are published yet.</p>
          <p className="mt-2 text-sm leading-7 text-muted">
            Browse the store for current learning materials.
          </p>
          <Link href="/store" className="mt-5 inline-flex font-bold text-burgundy">
            Browse the store
          </Link>
        </Card>
      )}
    </main>
  );
}
