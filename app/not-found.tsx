import Link from "next/link";
import { Coach } from "@/components/coach/coach";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-4 py-10 text-center font-sans text-foreground">
      <Coach pose="shrug" height={320} />
      <h1 className="font-display text-4xl italic font-black">That ball went out of play.</h1>
      <p className="text-muted-foreground">We couldn&apos;t find the page you were looking for.</p>
      <Link href="/" className={buttonClass()}>
        Back to the start
      </Link>
    </main>
  );
}
