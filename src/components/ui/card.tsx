import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function Card({ children, className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-[1.35rem] border border-white/15 bg-white/[0.055] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_22px_55px_rgba(3,10,28,0.22)] backdrop-blur-2xl ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
