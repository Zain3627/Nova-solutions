import type { InputHTMLAttributes } from "react";

// Nova text field: white, thick dark outline, sky-blue focus ring.
export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={[
        "min-h-12 w-full rounded-xl border-[3px] border-edge bg-white px-4 text-base text-[#202d4d]",
        "placeholder:text-[#6b7590] shadow-[inset_0_3px_0_rgba(14,22,41,0.12)]",
        "focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
