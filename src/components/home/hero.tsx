"use client";

import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const GeometricHero = dynamic(
  () =>
    import("@/components/3d/geometric-hero").then(
      (module) => module.GeometricHero,
    ),
  { ssr: false, loading: () => null },
);

export function HomeHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-7xl items-center gap-8 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_0.85fr] lg:px-12">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative z-10"
        >
          <p className="mb-5 font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
            Structured learning for ambitious minds
          </p>
          <h1 className="editorial-heading max-w-2xl text-6xl leading-[0.92] text-oxblood sm:text-7xl lg:text-8xl">
            Learn. Build. Grow.
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-muted sm:text-xl">
            Your space to explore technology, build practical skills, and
            create your next opportunity.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button asChild>
              <Link href="/resources">Explore Resources</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/register">Start Learning</Link>
            </Button>
          </div>
        </motion.div>
        {!reduceMotion && (
          <div
            aria-hidden="true"
            className="relative hidden h-[560px] lg:block"
          >
            <GeometricHero />
          </div>
        )}
      </div>
    </section>
  );
}
