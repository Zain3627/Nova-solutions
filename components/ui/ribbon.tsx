// Ribbon banner, like a cup-final sash (Website.pdf decision 55).
// Sits on top of a match card: <Ribbon>Al Ahly vs Zamalek</Ribbon>

const notch = "polygon(0 0, 100% 0, 95% 50%, 100% 100%, 0 100%, 5% 50%)";

export function Ribbon({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-[-10px] h-[52px]">
      <div aria-hidden className="absolute inset-0 translate-y-1 bg-edge" style={{ clipPath: notch }} />
      <div
        className="absolute inset-x-[4px] inset-y-0 flex items-center justify-center bg-primary px-8"
        style={{ clipPath: notch }}
      >
        <span className="truncate font-display text-2xl italic font-black text-primary-foreground [text-shadow:0_2px_0_var(--edge)]">
          {children}
        </span>
      </div>
    </div>
  );
}
