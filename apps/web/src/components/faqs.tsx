import { DetailCards } from "./detail-cards";
import { SectionHeading } from "./section-heading";

export function Faqs({ faqs }: { faqs: readonly { title: string; body: string }[] }) {
  return (
    <section
      id="faqs"
      className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 pb-[31svh] pt-[4svh]"
    >
      <div>
        <SectionHeading>FAQs</SectionHeading>
      </div>
      <DetailCards details={faqs} />
    </section>
  );
}
