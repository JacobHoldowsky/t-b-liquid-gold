/** Slowly turning ring of text around the logo — the brand's wax-seal moment. */
export function Seal({ className = "" }: { className?: string }) {
  return (
    <div className={className || "relative"} aria-hidden="true">
      <div className="h-full w-full overflow-hidden rounded-full">
      <svg viewBox="0 0 200 200" className="h-full w-full animate-[spin_38s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id="seal-ring" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <circle cx="100" cy="100" r="99" fill="var(--color-paper)" />
        <text fontSize="12.5" textLength="484" lengthAdjust="spacing" fill="var(--color-burgundy)" style={{ fontFamily: "var(--font-sans)", textTransform: "uppercase", fontWeight: 500 }}>
          <textPath href="#seal-ring">Handcrafted in Israel ✦ All natural ✦ Made with love ✦</textPath>
        </text>
      </svg>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.png" alt="" className="absolute inset-[21%] h-[58%] w-[58%] rounded-full" />
    </div>
  );
}
