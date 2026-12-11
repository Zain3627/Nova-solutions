// Round team badge with a thick white rim (Website.pdf decision 52).
// Shows the team's logo when we have one, else its short code.

type TeamBadgeProps = {
  name: string;
  code: string;
  logoUrl?: string | null;
  color?: string; // fill behind the code when there is no logo
  textColor?: string;
  size?: number; // px
};

export function TeamBadge({
  name,
  code,
  logoUrl,
  color = "#ffffff",
  textColor = "#202d4d",
  size = 88,
}: TeamBadgeProps) {
  return (
    <span
      className="inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-[6px] border-white shadow-[0_0_0_3px_var(--edge),0_7px_0_3px_var(--edge)]"
      style={{ width: size, height: size, background: logoUrl ? "#ffffff" : color }}
      title={name}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={name} className="h-3/4 w-3/4 object-contain" />
      ) : (
        <span
          aria-label={name}
          className="font-display italic font-black"
          style={{ color: textColor, fontSize: size / 4 }}
        >
          {code}
        </span>
      )}
    </span>
  );
}
