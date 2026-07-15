"use client";

import { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-brand-green text-black hover:bg-brand-green-dim active:scale-[0.98]",
  secondary:
    "bg-transparent text-brand-green border-2 border-brand-green hover:bg-brand-green/10 active:scale-[0.98]",
  danger: "bg-red-600 text-white hover:bg-red-700 active:scale-[0.98]",
};

export default function Button({
  variant = "primary",
  className = "",
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`font-oswald font-semibold uppercase tracking-wide rounded-lg px-6 py-4 text-base transition-transform disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 min-h-14 ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
