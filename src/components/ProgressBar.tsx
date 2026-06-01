"use client";

type ProgressBarProps = {
  current: number;
  total: number;
  visible: boolean;
};

export function ProgressBar({ current, total, visible }: ProgressBarProps) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-50 px-2 pb-2 transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden={!visible}
    >
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between px-1 pb-1 text-[11px] tracking-wide text-neutral-500">
          <span>
            {current} / {total}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="h-0.5 w-full overflow-hidden rounded-full bg-neutral-200/80">
          <div
            className="h-full rounded-full bg-neutral-800 transition-[width] duration-300 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
