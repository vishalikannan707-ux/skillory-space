import type { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-12 w-full rounded-xl border border-white/20 bg-[#0B1429]/70 px-4 text-sm text-[#F4F7FC] shadow-[inset_0_1px_3px_rgba(0,0,0,0.2)] placeholder:text-white/40 focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15 ${className}`}
      {...props}
    />
  );
}
