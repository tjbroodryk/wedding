import { SectionHeading } from "./section-heading";

type Props = { date: string; name: string; address: string | null };

export function VenueCard({ date, name, address }: Props) {
  return (
    <div className="max-w-2xl text-center font-display">
      <SectionHeading>The venue</SectionHeading>
      <p className="text-2xl font-semibold sm:text-3xl">{name}</p>
      {address && <p className="mt-1 whitespace-pre-line text-xl">{address}</p>}
      <p className="mt-2 text-xl">{date}</p>
      {address && (
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-block border-b-2 border-gold text-lg font-semibold text-burgundy hover:border-burgundy"
        >
          Open in Google Maps
        </a>
      )}
    </div>
  );
}
