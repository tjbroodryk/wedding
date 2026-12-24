import { DetailCards } from "./detail-cards";
import { PetalButton } from "./petal-button";

type Props = { info: readonly { title: string; body: string }[] };

export function InfoSection({ info }: Props) {
  return (
    <section id="info" className="flex min-h-svh flex-col">
      <div className="flex grow flex-col items-center justify-center gap-8 px-6 py-10">
        <h2 className="text-center font-display text-4xl font-medium uppercase tracking-[0.14em] text-burgundy sm:text-5xl">
          Good to know
        </h2>
        <DetailCards details={info} />
        <PetalButton />
      </div>
    </section>
  );
}
