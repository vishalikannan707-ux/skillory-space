import type { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`h-12 w-full rounded-xl border border-burgundy/20 bg-ivory px-4 text-sm text-ink placeholder:text-muted ${className}`}
      {...props}
    />
  );
}
