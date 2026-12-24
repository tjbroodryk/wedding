import { BarleyField } from "@/components/barley-field";
import { EnvelopeHero } from "@/components/envelope-hero";
import { InfoSection } from "@/components/info-section";
import { RsvpSection } from "@/components/rsvp-section";
import { VenueCard } from "@/components/venue-card";
import { content } from "@/content";
import { getWeddingDetails } from "@/server/wedding-details";

export default async function HomePage() {
  const { date, venueName, venueAddress, info } = await getWeddingDetails();
  return (
    <main className="overflow-x-clip">
      <EnvelopeHero names={content.names} tagline={content.tagline} date={date} venue={venueName} />
      <RsvpSection names={content.names} />
      <BarleyField>
        <VenueCard date={date} name={venueName} address={venueAddress} />
      </BarleyField>
      <InfoSection info={info} />
    </main>
  );
}
