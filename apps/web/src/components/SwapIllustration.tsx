import { ArrowLeftRight, Coins, Star } from 'lucide-react';

// Two people whose skills mirror each other, meeting in the middle. Used on
// the landing page hero and beside the sign-in forms.

function SwapCard({
  initial,
  name,
  avatar,
  teaches,
  wants,
  className,
}: {
  initial: string;
  name: string;
  avatar: string;
  teaches: string;
  wants: string;
  className: string;
}) {
  return (
    <div
      className={`w-60 rounded-3xl border border-white/10 bg-white/[0.06] p-5 shadow-2xl shadow-black/40 backdrop-blur-xl ${className}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-lg font-bold text-white ${avatar}`}
        >
          {initial}
        </span>
        <div>
          <p className="font-semibold text-white">{name}</p>
          <p className="flex items-center gap-1 text-xs text-amber-300">
            <Star className="h-3 w-3 fill-amber-300" aria-hidden="true" /> 4.9
          </p>
        </div>
      </div>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Teaches</p>
      <p className="mt-1 inline-block rounded-full bg-orange-400/15 px-3 py-1 text-sm font-medium text-orange-200 ring-1 ring-orange-400/30">
        {teaches}
      </p>
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Wants to learn</p>
      <p className="mt-1 inline-block rounded-full bg-emerald-400/15 px-3 py-1 text-sm font-medium text-emerald-200 ring-1 ring-emerald-400/30">
        {wants}
      </p>
    </div>
  );
}

export function SwapIllustration() {
  return (
    // An illustration of a two-way match; hidden from screen readers. Drawn
    // at 520px wide and zoomed to fit narrower columns, so nothing collides.
    <div className="relative mx-auto h-[420px] w-[520px] max-sm:[zoom:0.65] lg:[zoom:0.9]" aria-hidden="true">
      <div className="absolute left-6 top-10 h-56 w-56 rounded-full bg-orange-500/30 blur-[80px]" />
      <div className="absolute bottom-6 right-4 h-56 w-56 rounded-full bg-cyan-400/25 blur-[80px]" />
      <div className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fuchsia-600/30 blur-[70px]" />

      <SwapCard
        initial="P"
        name="Priya"
        avatar="from-orange-400 to-rose-500"
        teaches="Guitar"
        wants="Python"
        className="absolute left-0 top-4 -rotate-6 motion-safe:animate-float"
      />
      <SwapCard
        initial="A"
        name="Aarav"
        avatar="from-emerald-400 to-cyan-500"
        teaches="Python"
        wants="Guitar"
        className="absolute bottom-2 right-0 rotate-6 motion-safe:animate-float-slow"
      />

      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[conic-gradient(from_180deg,#fb923c,#f43f5e,#d946ef,#8b5cf6,#22d3ee,#34d399,#fb923c)] p-[3px] shadow-xl shadow-fuchsia-900/50">
          <span className="flex h-full w-full items-center justify-center rounded-full bg-background">
            <ArrowLeftRight className="h-6 w-6 text-white" />
          </span>
        </span>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900 shadow-lg">96% match</span>
      </div>

      <span className="absolute right-10 top-6 rounded-full bg-fuchsia-400/15 px-3 py-1 text-xs font-medium text-fuchsia-200 ring-1 ring-fuchsia-400/30 backdrop-blur motion-safe:animate-float-slow">
        Figma
      </span>
      <span className="absolute bottom-16 left-4 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-medium text-amber-200 ring-1 ring-amber-400/30 backdrop-blur motion-safe:animate-float">
        Public Speaking
      </span>
      <span className="absolute right-2 top-1/2 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 to-orange-400 px-3 py-1 text-xs font-bold text-slate-900 shadow-lg shadow-amber-900/40 motion-safe:animate-float">
        <Coins className="h-3.5 w-3.5" /> +4 credits
      </span>
    </div>
  );
}
