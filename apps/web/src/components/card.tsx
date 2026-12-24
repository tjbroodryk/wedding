import { TORN_EDGE } from "./torn-edge";

export function CardPaper() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-1.5 shadow-[0_0.3rem_1.5rem_rgb(64_36_45/0.28)]" />
      <div className="paper-wash absolute inset-0 bg-paper" style={{ clipPath: TORN_EDGE }} />
      <div className="absolute inset-3 border border-gold/60" />
    </div>
  );
}

export function Line({ children }: { children: React.ReactNode }) {
  return <div className="relative flex flex-wrap items-baseline gap-x-2.5 gap-y-1">{children}</div>;
}

export function ErrorNote({ id, children }: { id?: string; children: string | null }) {
  return (
    children && (
      <p id={id} role="alert" className="relative text-center text-lg font-semibold text-burgundy">
        {children}
      </p>
    )
  );
}

export function CardButton({ disabled, children }: { disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      disabled={disabled}
      className="relative mx-auto mt-1 bg-burgundy px-9 py-2.5 text-lg font-semibold uppercase tracking-[0.16em] text-paper outline outline-gold/70 -outline-offset-4 transition-colors hover:bg-ink disabled:opacity-60"
    >
      {children}
    </button>
  );
}
