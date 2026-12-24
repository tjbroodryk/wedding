import { Countryside } from "@/components/countryside";
import { EnvelopeHero } from "@/components/envelope-hero";
import { Faqs } from "@/components/faqs";
import { InfoPage, WrittenText } from "@/components/info-page";
import { PetalButton } from "@/components/petal-button";
import { Timeline } from "@/components/timeline";
import { VenueCard } from "@/components/venue-card";
import { content } from "@/content";
import { currentGuest } from "@/server/guest-session";
import { loadPhotos } from "@/server/photos";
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

  const [details, reply, photos] = await Promise.all([
    getWeddingDetails(),
    getGuestReply(guest),
    loadPhotos(),
  ]);
  const { date, venueName } = details;
  return (
    <main className="overflow-x-clip">
      <EnvelopeHero
        names={names}
        tagline={tagline}
        letter={{ guest: guest.name, date, venue: venueName, replyNote: replyNote(reply) }}
      />
      <Countryside names={names} reply={reply}>
        <InfoPage id="venue" title="The venue" photos={photos.venue} tall>
          <VenueCard date={date} name={venueName} address={details.venueAddress} />
        </InfoPage>
        <InfoPage id="day" title="The day" photos={photos.day}>
          <Timeline date={date} arrivalTime={details.arrivalTime} events={details.timeline} />
        </InfoPage>
        <InfoPage id="stay" title="Where to stay" photos={photos.stay}>
          <WrittenText>{details.stay}</WrittenText>
        </InfoPage>
        <InfoPage id="transport" title="Getting there" photos={photos.transport}>
          <WrittenText>{details.travel}</WrittenText>
        </InfoPage>
        <Faqs faqs={details.faqs} />
        <InfoPage id="gifts" title="Gifts" photos={photos.gifts}>
          <WrittenText>{details.gifts}</WrittenText>
          <div className="mt-8">
            <PetalButton />
          </div>
        </InfoPage>
      </Countryside>
    </main>
  );
}
