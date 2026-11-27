import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function Card({ children, className = "", ...props }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-burgundy/10 bg-ivory shadow-[0_12px_36px_rgba(90,24,53,0.07)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
