import dietes from "@/assets/dietes.webp";
import { Countryside } from "@/components/countryside";
import { EnvelopeHero } from "@/components/envelope-hero";
import { Faqs } from "@/components/faqs";
import { InfoCard } from "@/components/info-card";
import { InfoPanel } from "@/components/info-panel";
import { PetalButton } from "@/components/petal-button";
import { Places } from "@/components/places";
import { Signpost } from "@/components/signpost";
import { Timeline } from "@/components/timeline";
import { Tortoise } from "@/components/tortoise";
import { VenueCard } from "@/components/venue-card";
import { WrittenText } from "@/components/written-text";
import { content } from "@/content";
import { currentGuest, displayName } from "@/server/guest-session";
import { loadPhotos } from "@/server/photos";
import { loadGuestSnap } from "@/server/guest-photos";
import { getGuestReply, replyNote } from "@/server/replies";
import { getWeddingDetails } from "@/server/wedding-details";

export default async function HomePage() {
  const guest = await currentGuest();
  const { names, tagline } = content;
  // Nothing below the envelope is sent to anyone who isn't on the guest list.
  if (!guest) {
    return (
      <main className="overflow-x-clip">
        <EnvelopeHero names={names} tagline={tagline} letter={null} />
      </main>
    );
  }

  const [details, reply, photos, snap] = await Promise.all([
    getWeddingDetails(),
    getGuestReply(guest),
    loadPhotos(),
    loadGuestSnap(guest.id),
  ]);
  const { date, venue } = details;
  return (
    <main className="overflow-x-clip">
      <EnvelopeHero
        names={names}
        tagline={tagline}
        letter={{ guest: displayName(guest), date, venue: venue.name, replyNote: replyNote(reply) }}
      />
      <Countryside names={names} reply={reply} snap={snap}>
        <InfoCard
          panels={[
            {
              id: "venue",
              content: (
                <InfoPanel title="The venue" photos={photos.venue} photoSide="left" jasmine>
                  <VenueCard date={date} venue={venue} />
                </InfoPanel>
              ),
            },
            {
              id: "day",
              content: (
                <InfoPanel title="The day" photos={photos.day} photoSide="right" painting={dietes}>
                  <Timeline
                    date={date}
                    arrivalTime={details.arrivalTime}
                    events={details.timeline}
                  />
                </InfoPanel>
              ),
            },
            {
              id: "stay",
              content: (
                <InfoPanel title="Where to stay" photos={photos.stay} photoSide="left" fixedHeight>
                  <Places>{details.stay}</Places>
                </InfoPanel>
              ),
            },
            {
              id: "transport",
              content: (
                <InfoPanel
                  title="Getting there"
                  photos={photos.transport}
                  photoSide="right"
                  corner={<Tortoise />}
                >
                  <WrittenText>{details.travel}</WrittenText>
                </InfoPanel>
              ),
            },
            { id: "faqs", content: <Faqs faqs={details.faqs} /> },
            {
              id: "gifts",
              content: (
                <InfoPanel title="Gifts" photos={photos.gifts} photoSide="left" jasmine>
                  <WrittenText>{details.gifts}</WrittenText>
                  <div className="mt-8">
                    <PetalButton />
                  </div>
                </InfoPanel>
              ),
            },
          ]}
        />
      </Countryside>
      <Signpost countdown={{ startsAt: details.startsAt, now: details.now }} />
    </main>
  );
}
