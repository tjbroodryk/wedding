import Image from "next/image";
import branch from "@/assets/branch.webp";
import { CardPaper } from "./card";
import { SectionHeading } from "./section-heading";

type Props = {
  id: string;
  title: string;
  children: React.ReactNode;
};

/** A screen of its own for one topic, written on a sheet of the invitation paper. */
export function InfoPage({ id, title, children }: Props) {
  return (
    <section
      id={id}
      className="grid min-h-svh grid-cols-1 place-items-center px-5 pb-[31svh] pt-[4svh]"
    >
      <div className="relative grid min-h-[min(26rem,60svh)] w-full max-w-2xl content-center px-9 py-12 text-center font-display text-xl font-medium sm:px-24 sm:text-2xl">
        <CardPaper />
        <Image
          src={branch}
          alt=""
          className="pointer-events-none absolute right-0 top-0 w-[30%] sm:w-[27%]"
        />
        <Image
          src={branch}
          alt=""
          className="pointer-events-none absolute bottom-0 left-0 w-[30%] rotate-180 sm:w-[27%]"
        />
        <div className="relative">
          <SectionHeading>{title}</SectionHeading>
          {children}
        </div>
      </div>
    </section>
  );
}

const LINK = /(https?:\/\/[^\s]+[^\s.,;:!?)])/;

/** Text from the admin portal, keeping its line breaks and making web addresses clickable. */
export function WrittenText({ children }: { children: string }) {
  return (
    <p className="whitespace-pre-line wrap-anywhere">
      {/* Splitting on a captured pattern puts the matches at the odd positions. */}
      {children.split(LINK).map((part, index) =>
        index % 2 === 1 ? (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noreferrer"
            className="border-b-2 border-gold text-burgundy hover:border-burgundy"
          >
            {part.replace(/^https?:\/\/(www\.)?/, "")}
          </a>
        ) : (
          part
        ),
      )}
    </p>
  );
}
