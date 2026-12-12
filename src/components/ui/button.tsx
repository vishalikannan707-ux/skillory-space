import { Slot } from "@radix-ui/react-slot";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  asChild?: boolean;
  variant?: "primary" | "secondary";
  children: ReactNode;
};

export function Button({
  asChild = false,
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";
  const styles =
    variant === "secondary"
      ? "border border-white/25 bg-white/[0.04] text-[#F4F7FC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl hover:border-white/45 hover:bg-white/[0.09]"
      : "border border-[#397BFF] bg-[#397BFF] text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.24)] hover:border-[#5790ff] hover:bg-[#5790ff]";

  return (
    <Component
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] disabled:pointer-events-none disabled:opacity-55 ${styles} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
