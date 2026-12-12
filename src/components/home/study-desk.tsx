"use client";

import { useState, type PointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Code2, Sparkles } from "lucide-react";

const notes = [
  {
    id: "steps",
    title: "Small steps, daily.",
    detail: "Choose one useful thing to learn today.",
    position: "left-[1%] top-[5%] w-[39%] sm:left-[2%] sm:w-[35%] lg:left-[3%] lg:w-[34%]",
    rotate: -5,
    surface: "bg-[#B8F36B] text-[#101B35]",
    icon: Sparkles,
  },
  {
    id: "practice",
    title: "Practice beats rereading.",
    detail: "Try the idea, then come back to the notes.",
    position: "right-[0%] top-[29%] w-[37%] sm:right-[1%] sm:w-[34%] lg:right-[0%] lg:w-[33%]",
    rotate: 4,
    surface: "border border-white/70 bg-[#F4F7FC] text-[#101B35]",
    icon: Code2,
  },
  {
    id: "assistant",
    title: "Ask Skillory AI.",
    detail: "A learning guide is ready when you need it.",
    position: "bottom-[10%] right-[5%] w-[39%] sm:bottom-[11%] sm:right-[8%] sm:w-[35%] lg:bottom-[10%] lg:right-[8%] lg:w-[34%]",
    rotate: -3,
    surface: "bg-[#B8F36B] text-[#101B35]",
    icon: Sparkles,
  },
];

export function StudyDesk() {
  const reduceMotion = useReducedMotion();
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [pointer, setPointer] = useState({ x: 50, y: 40 });

  function trackPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    setPointer({
      x: ((event.clientX - bounds.left) / bounds.width) * 100,
      y: ((event.clientY - bounds.top) / bounds.height) * 100,
    });
  }

  function resetPointer() {
    setPointer({ x: 50, y: 40 });
  }

  return (
    <div
      role="group"
      aria-label="Interactive study desk illustration"
      className="relative mx-auto aspect-[1.05/1] w-full max-w-[760px] select-none sm:aspect-[1.12/1]"
      onPointerMove={trackPointer}
      onPointerLeave={resetPointer}
    >
      <div aria-hidden="true" className="absolute inset-[9%_3%_10%] rounded-[48%] bg-[#397BFF]/20 blur-[60px]" />
      <div aria-hidden="true" className="absolute left-[19%] top-[16%] h-[58%] w-[68%] rounded-[30px] border border-white/[0.08] bg-gradient-to-br from-[#397BFF]/10 via-white/[0.025] to-transparent shadow-[0_30px_90px_rgba(3,10,28,0.24)]" />

      {/* Large glass display. The specular highlight tracks pointer and touch movement. */}
      <div
        className="absolute left-[13%] top-[18%] h-[53%] w-[77%] rounded-[19px] border border-white/35 bg-gradient-to-br from-white/25 via-[#397BFF]/35 to-[#101B35] p-[6px] shadow-[0_35px_85px_rgba(2,8,24,0.48),inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-2xl transition-transform duration-300 ease-out sm:rounded-[25px] sm:p-2"
        style={{
          transform: reduceMotion
            ? undefined
            : `perspective(1200px) rotateY(${(pointer.x - 50) * 0.035}deg) rotateX(${(42 - pointer.y) * 0.025}deg)`,
        }}
      >
        <div className="relative h-full overflow-hidden rounded-[14px] border border-white/15 bg-gradient-to-br from-[#397BFF] via-[#2457B6] to-[#101B35] sm:rounded-[19px]">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_18%,rgba(205,228,255,0.4),transparent_45%),linear-gradient(130deg,rgba(255,255,255,0.13),transparent_40%,rgba(5,17,46,0.35))]" />
          <div className="relative flex h-[17%] items-center gap-2 border-b border-white/15 px-[5%]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#B8F36B] shadow-[0_0_12px_rgba(184,243,107,0.9)]" />
            <span className="text-[clamp(0.44rem,1vw,0.68rem)] font-semibold tracking-[0.11em] text-white/80">SKILLORY SPACE</span>
            <span className="ml-auto text-[clamp(0.42rem,0.8vw,0.58rem)] font-medium tracking-[0.12em] text-white/55">YOUR LEARNING SPACE</span>
          </div>
          <div className="relative h-[83%] p-[5%] sm:p-[5.5%]">
            <div className="flex items-center gap-2 text-[clamp(0.47rem,1.15vw,0.72rem)] font-semibold text-white/75">
              <span className="grid size-5 place-items-center rounded-md bg-white/15 text-[0.58rem] text-[#B8F36B] sm:size-6">01</span>
              PYTHON <span className="text-white/35">·</span> LEARNING PATH
            </div>
            <p className="mt-[4%] text-[clamp(1.05rem,2.7vw,2.05rem)] font-semibold leading-tight tracking-[-0.055em] text-white">
              Build skills, <span className="editorial-script text-[#B8F36B]">one step at a time.</span>
            </p>
            <div className="mt-[5%] flex items-center justify-between text-[clamp(0.44rem,0.95vw,0.65rem)] text-white/65">
              <span>Learning path</span>
              <span className="font-mono tracking-[0.08em]">PYTHON / BASICS</span>
            </div>
            <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#101B35]/35 sm:mt-3 sm:h-2">
              <div className="h-full w-[72%] rounded-full bg-[#B8F36B] shadow-[0_0_18px_rgba(184,243,107,0.45)]" />
            </div>
            <div className="mt-[5%] grid grid-cols-3 gap-2 sm:gap-3">
              {["LEARN", "PRACTICE", "BUILD"].map((label, index) => (
                <div key={label} className="rounded-lg border border-white/15 bg-[#101B35]/20 px-2 py-2 backdrop-blur-xl sm:rounded-xl sm:px-3 sm:py-2.5">
                  <span className="block font-mono text-[clamp(0.38rem,0.8vw,0.55rem)] tracking-[0.1em] text-white/50">0{index + 1}</span>
                  <span className="mt-1 block text-[clamp(0.4rem,0.85vw,0.6rem)] font-semibold tracking-[0.08em] text-white/85">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-[background] duration-150"
            style={{ background: `radial-gradient(ellipse 44% 58% at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.28), transparent 76%)` }}
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.09] via-transparent to-[#101B35]/20" />
        </div>
      </div>

      {/* Brushed glass laptop base and a soft desk shadow. */}
      <div className="absolute left-[7%] top-[70%] h-[8%] w-[88%] [clip-path:polygon(7%_0,93%_0,100%_62%,96%_100%,4%_100%,0_62%)] rounded-b-[30px] border-t border-white/55 bg-gradient-to-b from-[#D7E5FF] via-[#8096BD] to-[#344766] shadow-[0_24px_35px_rgba(2,8,24,0.48)]">
        <div aria-hidden="true" className="absolute left-[40%] top-0 h-[29%] w-[20%] rounded-b-lg bg-[#52698E]/80" />
        <div aria-hidden="true" className="absolute inset-x-[9%] top-[48%] h-px bg-white/35" />
        <div aria-hidden="true" className="absolute bottom-[20%] left-[35%] h-px w-[30%] bg-[#101B35]/20" />
      </div>
      <div aria-hidden="true" className="absolute bottom-[9%] left-[10%] h-[5%] w-[82%] rounded-[50%] bg-[#397BFF]/30 blur-2xl" />

      {notes.map((note, index) => {
        const Icon = note.icon;
        const selected = activeNote === note.id;
        return (
          <motion.button
            key={note.id}
            type="button"
            aria-pressed={selected}
            aria-label={`${note.title} ${selected ? "Close note" : "Open note"}`}
            onClick={() => setActiveNote(selected ? null : note.id)}
            initial={reduceMotion ? false : { opacity: 0, y: 10, rotate: 0 }}
            animate={{
              opacity: 1,
              y: selected || reduceMotion ? 0 : [0, -3, 0],
              rotate: selected ? 0 : note.rotate,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.48,
              delay: reduceMotion ? 0 : 0.18 + index * 0.12,
              repeat: reduceMotion || selected ? 0 : Infinity,
              repeatDelay: 1.3,
            }}
            whileHover={reduceMotion ? undefined : { y: -6, rotate: 0, scale: 1.035 }}
            whileTap={reduceMotion ? undefined : { scale: 0.98 }}
            className={`absolute z-10 flex min-h-[72px] cursor-pointer flex-col justify-between rounded-xl px-3 py-2.5 text-left shadow-[0_18px_38px_rgba(2,8,24,0.35)] ring-1 ring-black/5 transition-shadow hover:shadow-[0_24px_45px_rgba(2,8,24,0.42)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] sm:min-h-[88px] sm:rounded-2xl sm:px-4 sm:py-3 lg:min-h-[96px] ${note.position} ${note.surface}`}
          >
            <span className="flex items-center justify-between gap-2 text-[clamp(0.45rem,0.9vw,0.62rem)] font-bold uppercase tracking-[0.12em] opacity-60">
              {selected ? "A QUICK REMINDER" : "STUDY NOTE"}
              <Icon size={14} aria-hidden="true" />
            </span>
            <span className="mt-2 text-[clamp(0.68rem,1.55vw,1rem)] font-semibold leading-tight tracking-[-0.035em]">
              {selected ? note.detail : note.title}
            </span>
            <span className="mt-1 flex items-center gap-1 text-[clamp(0.48rem,0.85vw,0.58rem)] font-medium opacity-55">
              {selected ? <><Check size={11} /> Pinned</> : "Tap to open"}
              <ArrowUpRight size={11} aria-hidden="true" />
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
