type Props = {
  date: string;
  venue: {
    name: string;
    address: string | null;
    email: string | null;
    phone: string | null;
    what3words: string | null;
    mapUrl: string | null;
  };
};

export function VenueCard({ date, venue }: Props) {
  const { name, address, email, phone, what3words } = venue;
  const mapUrl =
    venue.mapUrl ??
    (address &&
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${address}`)}`);
  return (
    <>
      <p className="text-2xl font-semibold sm:text-3xl">{name}</p>
      {address && <p className="mt-1 whitespace-pre-line text-xl">{address}</p>}
      <p className="mt-2 text-xl">{date}</p>
      {mapUrl && (
        <p className="mt-4">
          <VenueLink href={mapUrl}>Open in Google Maps</VenueLink>
        </p>
      )}
      {(phone || email || what3words) && (
        <dl className="mt-6 grid gap-3 text-lg">
          {phone && (
            <Contact label="Phone">
              <VenueLink href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</VenueLink>
            </Contact>
          )}
          {email && (
            <Contact label="Email">
              <VenueLink href={`mailto:${email}`}>{email}</VenueLink>
            </Contact>
          )}
          {what3words && (
            <Contact label="what3words">
              <VenueLink href={`https://what3words.com/${what3words}`}>{what3words}</VenueLink>
            </Contact>
          )}
        </dl>
      )}
    </>
  );
}

function Contact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-base">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}

function VenueLink({ href, children }: { href: string; children: React.ReactNode }) {
  const newTab = href.startsWith("https:") ? { target: "_blank", rel: "noreferrer" } : {};
  return (
    <a
      href={href}
      {...newTab}
      className="border-b-2 border-gold text-lg font-semibold text-burgundy hover:border-burgundy"
    >
      {children}
    </a>
  );
}
