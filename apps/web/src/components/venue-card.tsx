type Props = { date: string; name: string; address: string | null };

export function VenueCard({ date, name, address }: Props) {
  return (
    <div className="max-w-2xl text-center font-display">
      <h2 className="text-4xl font-medium uppercase tracking-[0.14em] text-burgundy sm:text-5xl">
        The venue
      </h2>
      <div aria-hidden className="mx-auto my-4 h-px w-16 bg-gold" />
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
