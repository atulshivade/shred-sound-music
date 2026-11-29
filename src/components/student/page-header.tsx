import Link from "next/link";

/** Sticky top bar used by every student screen. */
export function PageHeader({
  title,
  right,
  showLogo = false,
}: {
  title: React.ReactNode;
  right?: React.ReactNode;
  showLogo?: boolean;
}) {
  return (
    <header className={showLogo ? "sticky top-0 z-30 bg-[#110d2b]/90 backdrop-blur" : "sticky top-0 z-30 bg-[#0b0b10]/90 backdrop-blur"}>
      <div className="mx-auto flex h-16 max-w-lg items-center gap-3 px-3">
        {showLogo ? (
          <Link href="/feed" aria-label="Shred Sound Music — home" className="shrink-0">
            <span
              aria-hidden
              className="grid h-11 w-11 place-items-center rounded-full bg-black text-center ring-1 ring-white/30"
            >
              <span className="block text-[6.5px] font-black leading-[1.1] tracking-wide">
                <span className="block text-orange-300">SHRED SOUND</span>
                <span className="mt-px block rounded-sm bg-white px-1 text-[7px] text-black">MUSIC</span>
              </span>
            </span>
          </Link>
        ) : null}
        <h1 className={showLogo ? "flex-1 text-center text-lg font-black" : "flex-1 text-2xl font-black"}>
          {showLogo ? <span className="inline-block border-b-[3px] border-violet-500 pb-1">{title}</span> : title}
        </h1>
        {right ?? (showLogo ? <span className="w-10" /> : null)}
      </div>
    </header>
  );
}

export function Pill({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-600/20 px-3 py-1.5 text-sm font-black text-violet-200 ring-1 ring-violet-500/40 ${className}`}>
      {children}
    </span>
  );
}
