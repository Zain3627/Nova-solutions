import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = { title: "Believe" };

// A hidden page, just for fun: reached from the footer of the home page.
export default function BelievePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between gap-8 overflow-hidden bg-background px-4 pt-8 font-sans text-foreground">
      <Link href="/" className="self-start text-sm font-semibold text-muted-foreground">
        ← Back
      </Link>
      <Image
        src="/coach/believe.webp"
        alt="Coach pointing up at a yellow sign that says Believe"
        width={681}
        height={1100}
        priority
        className="h-auto w-full max-w-[min(26rem,48vh)]"
      />
    </main>
  );
}
