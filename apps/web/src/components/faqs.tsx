import type { Faq } from "@wedding/db";
import Image from "next/image";
import flowers from "@/assets/flowers.webp";
import { SectionHeading } from "./section-heading";

export function Faqs({ faqs }: { faqs: readonly Faq[] }) {
  return (
    <section
      aria-label="FAQs"
      className="relative grid content-center gap-6 px-9 pb-24 pt-12 text-center font-display md:px-16 md:pb-12"
    >
      {/* One in each top corner, or on a phone just one, growing up from the bottom. */}
      <Image
        src={flowers}
        alt=""
        className="pointer-events-none absolute left-2 top-2 hidden w-[12%] -scale-x-100 md:block"
      />
      <Image
        src={flowers}
        alt=""
        className="pointer-events-none absolute bottom-1.5 right-1.5 w-[20%] rotate-90 md:bottom-auto md:right-2 md:top-2 md:w-[12%] md:rotate-0"
      />
      <div>
        <SectionHeading>FAQs</SectionHeading>
      </div>
      {faqs.length === 0 && <p className="text-xl font-medium">Details to follow</p>}
      <dl className="relative mx-auto w-full max-w-2xl divide-y divide-gold/50 text-left">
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
