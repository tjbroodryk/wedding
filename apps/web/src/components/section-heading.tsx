/** A section's title, with a short gold line underneath. */
export function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <>
      <h2 className="text-center font-display text-4xl font-medium uppercase tracking-[0.14em] text-burgundy sm:text-5xl">
        {children}
      </h2>
      <div aria-hidden className="mx-auto my-4 h-px w-16 bg-gold" />
    </>
  );
}
