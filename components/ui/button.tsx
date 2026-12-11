import type { ButtonHTMLAttributes } from "react";

// Nova's chunky button (Website.pdf decision 50, idea from Head Ball 2):
// thick dark outline + a solid shadow underneath, so it looks like a toy.
// Pressing it pushes it down onto its shadow.

type Variant = "primary" | "secondary";
type Size = "default" | "sm";

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 border-edge font-display italic font-black " +
  "transition-[translate,box-shadow] duration-100 " +
  "hover:-translate-y-0.5 active:translate-y-1 " +
  "focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-ring " +
  "disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground [text-shadow:0_2px_0_var(--edge)]",
  secondary: "bg-secondary text-secondary-foreground",
};

const sizes: Record<Size, string> = {
  default:
    "min-h-14 rounded-2xl border-4 px-7 py-2 text-2xl " +
    "shadow-[0_7px_0_var(--edge)] hover:shadow-[0_9px_0_var(--edge)] active:shadow-[0_2px_0_var(--edge)]",
  sm:
    "min-h-11 rounded-xl border-[3px] px-4 py-1 text-lg " +
    "shadow-[0_5px_0_var(--edge)] hover:shadow-[0_7px_0_var(--edge)] active:shadow-[0_1px_0_var(--edge)]",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

// The same look for a link (e.g. <Link className={buttonClass()} href="/login">).
export function buttonClass(
  variant: Variant = "primary",
  size: Size = "default",
  className?: string,
) {
  return [base, variants[variant], sizes[size], className].filter(Boolean).join(" ");
}

export function Button({
  variant = "primary",
  size = "default",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      {...props}
    />
  );
}
