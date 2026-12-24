const LINK = /(https?:\/\/[^\s]+[^\s.,;:!?)]|(?<!\d)(?:\+44|0)[\d ]{8,12}\d(?!\d))/;

/** Text from the admin portal, keeping its line breaks and linking web addresses and phone numbers. */
export function WrittenText({ children }: { children: string }) {
  return (
    <p className="whitespace-pre-line wrap-anywhere">
      {/* Splitting on a captured pattern puts the matches at the odd positions. */}
      {children
        .split(LINK)
        .map((part, index) => (index % 2 === 1 ? <TextLink key={index}>{part}</TextLink> : part))}
    </p>
  );
}

function TextLink({ children }: { children: string }) {
  const isWeb = URL.canParse(children);
  return (
    <a
      href={isWeb ? children : `tel:${children.replaceAll(" ", "")}`}
      {...(isWeb && { target: "_blank", rel: "noreferrer" })}
      className="border-b-2 border-gold text-burgundy hover:border-burgundy"
    >
      {isWeb ? new URL(children).hostname.replace(/^www\./, "") : children}
    </a>
  );
}
