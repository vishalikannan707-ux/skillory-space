"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StudyDesk } from "@/components/home/study-desk";

export function HomeHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative isolate overflow-hidden bg-[#101B35] text-[#F4F7FC]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-40 top-[-16rem] h-[36rem] w-[36rem] rounded-full bg-[#397BFF]/12 blur-[100px]" />
        <div className="absolute -right-36 top-[-13rem] h-[42rem] w-[42rem] rounded-full bg-[#397BFF]/28 blur-[110px]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,0.13)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.13)_1px,transparent_1px)] [background-size:72px_72px]" />
      </div>

      <div className="mx-auto grid min-h-[calc(100svh-5rem)] w-full min-w-0 grid-cols-1 max-w-[1500px] items-center gap-2 px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-0 lg:px-12 lg:py-12">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeOut" }}
          className="relative z-10 mx-auto min-w-0 w-full max-w-[740px] lg:mx-0"
        >
          <div className="mb-6 inline-flex items-center gap-2.5 rounded-lg bg-[#B8F36B] px-3.5 py-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-[#101B35] shadow-[0_8px_28px_rgba(184,243,107,0.16)] sm:text-xs">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#101B35]" />
            Learn <span aria-hidden="true">·</span> Practice <span aria-hidden="true">·</span> Build
          </div>
          <h1 className="max-w-[760px] text-[clamp(2.35rem,5.8vw,5.55rem)] font-semibold leading-[0.99] tracking-[-0.065em] text-[#F4F7FC]">
            Learn data skills in a
            <br className="hidden xl:block" />{" "}
            space built for <span className="editorial-script whitespace-nowrap text-[#B8F36B]">focus.</span>
          </h1>
          <p className="mt-6 max-w-[620px] text-base leading-7 text-[#C0CBE0] sm:mt-7 sm:text-lg sm:leading-8">
            Resources, coding practice, learning paths and AI help for students.
          </p>
          <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row">
            <Link
              href="/register"
              className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl border border-[#397BFF] bg-[#397BFF] px-6 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.27)] transition duration-200 hover:-translate-y-0.5 hover:border-[#5D92FF] hover:bg-[#5D92FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
            >
              Start learning <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/resources"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/[0.025] px-6 text-sm font-semibold text-[#F4F7FC] transition duration-200 hover:-translate-y-0.5 hover:border-white/55 hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
            >
              Browse resources
            </Link>
          </div>
        </motion.div>

        <div className="relative mx-auto min-w-0 w-full max-w-[760px] lg:-mr-8 lg:max-w-none">
          <StudyDesk />
        </div>
      </div>
    </section>
  );
}
