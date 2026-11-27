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
      ? "border border-burgundy bg-ivory text-burgundy hover:bg-cream"
      : "border border-burgundy bg-burgundy text-ivory hover:bg-oxblood";

  return (
    <Component
      className={`inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-bold ${styles} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
