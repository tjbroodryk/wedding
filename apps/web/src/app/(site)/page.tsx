import { BarleyField } from "@/components/barley-field";
import { DetailCards } from "@/components/detail-cards";
import { EnvelopeHero } from "@/components/envelope-hero";
import { Marquee } from "@/components/marquee";
import { PetalButton } from "@/components/petal-button";
import { content } from "@/content";

export default function HomePage() {
  return (
    <main className="overflow-x-clip">
      <EnvelopeHero
        names={content.names}
        tagline={content.tagline}
        date={content.date}
        venue={content.venue}
      />
      <Marquee words={content.marquee} />
      <DetailCards details={content.details} />
      <BarleyField>
        <PetalButton />
      </BarleyField>
    </main>
  );
}
