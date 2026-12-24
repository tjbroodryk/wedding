import type { Faq } from "@wedding/db";
import { SectionHeading } from "./section-heading";

export function Faqs({ faqs }: { faqs: readonly Faq[] }) {
  return (
    <section
      aria-label="FAQs"
      className="grid content-center gap-6 px-9 py-12 text-center font-display md:px-16"
    >
      <div>
        <SectionHeading>FAQs</SectionHeading>
      </div>
      {faqs.length === 0 && <p className="text-xl font-medium">Details to follow</p>}
      <dl className="mx-auto w-full max-w-2xl divide-y divide-gold/50 text-left">
        {faqs.map(({ question, answer }, index) => (
          <div key={index} className="py-5">
            <dt className="mb-1 text-2xl font-semibold text-burgundy">{question}</dt>
            <dd className="whitespace-pre-line text-xl font-medium">{answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
