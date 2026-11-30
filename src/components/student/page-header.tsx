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
    <header className={showLogo ? "sticky top-0 z-30 bg-[#0c0a1c]/90 backdrop-blur" : "sticky top-0 z-30 bg-[#0b0b10]/90 backdrop-blur"}>
      <div className={showLogo ? "mx-auto flex h-[62px] max-w-lg items-center gap-3 px-3" : "mx-auto flex h-16 max-w-lg items-center gap-3 px-3"}>
        {showLogo ? (
          <Link href="/feed" aria-label="Shred Sound Music — home" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static brand mark */}
            <img src="/feed/logo.png" alt="" width={42} height={42} className="h-[42px] w-[42px] rounded-full object-cover" />
          </Link>
        ) : null}
        <h1 className={showLogo ? "flex-1 pt-1 text-center text-[19px] font-extrabold leading-none" : "flex-1 text-2xl font-black"}>
          {title}
          {showLogo && <span aria-hidden className="mx-auto mt-1.5 block h-[3px] w-7 rounded-full bg-violet-500" />}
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
