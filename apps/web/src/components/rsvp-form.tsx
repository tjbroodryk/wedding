"use client";

import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import { findInvitation, type Invitation, type RsvpState, sendRsvp } from "@/app/(site)/actions";
import { gsap } from "./gsap";
import { postReply } from "./post-reply";
import { SectionHeading } from "./section-heading";
import type { Wagon } from "./spritz-wagon";
import { TORN_EDGE } from "./torn-edge";
import { WaxSeal } from "./wax-seal";

const INITIAL: RsvpState = { status: "editing", error: null };
const CARD =
  "relative grid grid-cols-1 gap-3 px-7 py-7 font-display text-xl font-medium sm:px-12 sm:text-2xl";

type Props = { names: readonly string[]; wagon: React.RefObject<Wagon | null> };

/** Asks for a phone number, then shows a letter with gaps for that guest to fill in. */
export function RsvpForm({ names, wagon }: Props) {
  const [found, setFound] = useState<{ phone: string; invitation: Invitation } | null>(null);
  const greeting = `Dear ${names.join(" & ")},`;
  return (
    <div className="relative z-10 w-full max-w-2xl">
      <SectionHeading>RSVP</SectionHeading>
      {found ? (
        <ReplyCard {...found} greeting={greeting} wagon={wagon} onNotMe={() => setFound(null)} />
      ) : (
        <PhoneCard
          greeting={greeting}
          onFound={(phone, invitation) => setFound({ phone, invitation })}
        />
      )}
    </div>
  );
}

function PhoneCard({
  greeting,
  onFound,
}: {
  greeting: string;
  onFound: (phone: string, invitation: Invitation) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startLookup] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const phone = String(new FormData(event.currentTarget).get("phone"));
    startLookup(async () => {
      const result = await findInvitation(phone);
      if ("error" in result) setError(result.error);
      else onFound(phone, result.invitation);
    });
  }

  return (
    <form onSubmit={submit} className={CARD}>
      <CardPaper />
      <Greeting>{greeting}</Greeting>
      <Line>
        <span>You have my number, it's</span>
        <input
          name="phone"
          type="tel"
          aria-label="Your mobile number"
          aria-describedby="phone-error"
          placeholder="mobile number"
          autoComplete="tel"
          required
          className="reply-gap min-w-48 font-display! text-xl! tracking-wider"
        />
      </Line>
      <ErrorNote id="phone-error">{error}</ErrorNote>
      <CardButton disabled={pending}>{pending ? "Looking" : "Find my invitation"}</CardButton>
    </form>
  );
}

function ReplyCard({
  phone,
  invitation,
  greeting,
  wagon,
  onNotMe,
}: {
  phone: string;
  invitation: Invitation;
  greeting: string;
  wagon: Props["wagon"];
  onNotMe: () => void;
}) {
  const { name, partner, canNamePartner } = invitation;
  const card = useRef<HTMLFormElement>(null);
  const envelope = useRef<SVGSVGElement>(null);
  const [attending, setAttending] = useState(false);
  const [partnerAttending, setPartnerAttending] = useState(false);
  const [partnerName, setPartnerName] = useState("");

  const [state, send, pending] = useActionState(async (previous: RsvpState, form: FormData) => {
    const next = await sendRsvp(previous, form);
    if (next.status === "sent") {
      if (wagon.current && card.current && envelope.current) {
        await postReply(
          { card: card.current, envelope: envelope.current, wagon: wagon.current },
          { petals: next.coming.length > 0 },
        );
      }
    }
    return next;
  }, INITIAL);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    // Sent by hand because React clears a form after its action, even when there's an error to fix.
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => send(form));
  }

  /** The card jolts as a seal lands. No wagon means reduced motion. */
  function thud() {
    if (!wagon.current) return;
    gsap.fromTo(
      card.current,
      { y: 7, rotation: 0.8 },
      {
        y: 0,
        rotation: 0,
        duration: 0.7,
        delay: 0.17,
        ease: "elastic.out(1, 0.35)",
        immediateRender: false,
        overwrite: true,
      },
    );
  }

  if (state.status === "sent") return <ThankYou {...state} />;

  const bringing = canNamePartner && attending && partnerName.trim() !== "";
  const glasses = Number(attending) + Number(bringing || partnerAttending);
  return (
    <>
      <form ref={card} onSubmit={submit} className={CARD}>
        <CardPaper />
        <input type="hidden" name="phone" value={phone} />
        <Greeting focus>{greeting}</Greeting>
        <Line>
          <span>
            It's <span className="font-semibold text-burgundy">{name}</span> here.
          </span>
          <button type="button" onClick={onNotMe} className="text-base underline underline-offset-4">
            Not you?
          </button>
        </Line>

        <Answer
          who="I"
          question="Can you come?"
          field="attending"
          onAnswer={(answer) => {
            setAttending(answer);
            thud();
          }}
        />
        {attending && <Dietary field="dietary" whose="My" />}

        {partner && (
          <>
            <Answer
              who={partner}
              question={`Can ${partner} come?`}
              field="partnerAttending"
              onAnswer={(answer) => {
                setPartnerAttending(answer);
                thud();
              }}
            />
            {partnerAttending && <Dietary field="partnerDietary" whose="Their" />}
          </>
        )}

        {canNamePartner && attending && (
          <>
            <Line>
              <span>I'm bringing</span>
              <input
                name="partnerName"
                value={partnerName}
                onChange={(event) => setPartnerName(event.target.value)}
                aria-label="Your partner's name, if you're bringing them"
                placeholder="partner's name, or leave blank"
                maxLength={200}
                className="reply-gap"
              />
            </Line>
            {bringing && <Dietary field="partnerDietary" whose="Their" />}
          </>
        )}

        <ErrorNote>{state.error}</ErrorNote>
        <div className="relative mx-auto flex items-center gap-4">
          <CardButton disabled={pending}>{pending ? "Sending" : "Send reply"}</CardButton>
          {glasses > 0 && (
            <span aria-hidden className="flex">
              {Array.from({ length: glasses }, (_, index) => (
                <SpritzGlass key={index} />
              ))}
            </span>
          )}
        </div>
      </form>
      <SmallEnvelope ref={envelope} />
    </>
  );
}

function ThankYou({ name, coming, missing }: Extract<RsvpState, { status: "sent" }>) {
  const you = (person?: string) => (person === name ? "you" : person);
  let message = `We can't wait to see ${you(coming[0])}, and we'll miss ${you(missing[0])}.`;
  if (missing.length === 0) message = "We can't wait to celebrate with you.";
  if (coming.length === 0) message = "We'll miss you, and we'll raise a glass to you on the day.";
  return (
    <div role="status" className="relative mx-auto max-w-xl px-8 py-10 text-center font-display">
      <CardPaper />
      <p className="relative mb-3 text-4xl font-medium text-burgundy sm:text-5xl">
        Thank you, {name}
      </p>
      <p className="relative text-2xl">{message}</p>
      <p className="relative mt-4 text-lg">Plans changed? Reload the page and reply again.</p>
    </div>
  );
}

/** With `focus`, moves the keyboard and screen readers to the card when it appears. */
function Greeting({ focus = false, children }: { focus?: boolean; children: React.ReactNode }) {
  return (
    <p
      ref={focus ? takeFocus : undefined}
      tabIndex={focus ? -1 : undefined}
      className="relative font-script text-3xl text-burgundy outline-none"
    >
      {children}
    </p>
  );
}

function takeFocus(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
}

function ErrorNote({ id, children }: { id?: string; children: string | null }) {
  return (
    children && (
      <p id={id} role="alert" className="relative text-center text-lg font-semibold text-burgundy">
        {children}
      </p>
    )
  );
}

function CardButton({ disabled, children }: { disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      disabled={disabled}
      className="relative mx-auto mt-1 bg-burgundy px-9 py-2.5 text-lg font-semibold uppercase tracking-[0.16em] text-paper outline outline-gold/70 -outline-offset-4 transition-colors hover:bg-ink disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function Dietary({ field, whose }: { field: string; whose: "My" | "Their" }) {
  return (
    <Line>
      <span>{whose} dietary requirements:</span>
      <input
        name={field}
        aria-label={`${whose} dietary requirements`}
        placeholder="none"
        maxLength={500}
        className="reply-gap min-w-32"
      />
    </Line>
  );
}

function Answer({
  who,
  question,
  field,
  onAnswer,
}: {
  who: string;
  question: string;
  field: string;
  onAnswer: (attending: boolean) => void;
}) {
  return (
    <fieldset className="relative">
      <legend className="sr-only">{question}</legend>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-6">
        <span aria-hidden className="w-full sm:w-auto">
          {who}
        </span>
        <SealChoice
          field={field}
          value="yes"
          wax="burgundy"
          label="will be there!"
          onChoose={() => onAnswer(true)}
        >
          <path d="M50 71C34 59 27 51 27 42C27 34 33 29 39 29C44 29 48 32 50 36C52 32 56 29 61 29C67 29 73 34 73 42C73 51 66 59 50 71Z" />
        </SealChoice>
        <SealChoice
          field={field}
          value="no"
          wax="sage"
          label="can't make it"
          onChoose={() => onAnswer(false)}
        >
          {/* A sprig, for thinking of you. */}
          <path d="M49 74C48 60 49 46 52 28L54 28C52 46 51 60 52 74ZM50 62C40 62 34 56 33 48C42 48 49 53 50 62ZM51 54C52 45 58 40 67 39C67 48 60 54 51 54ZM51 44C43 43 38 38 38 30C46 31 51 36 51 44Z" />
        </SealChoice>
      </div>
    </fieldset>
  );
}

function CardPaper() {
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-1.5 shadow-[0_0.3rem_1.5rem_rgb(64_36_45/0.28)]" />
      <div className="paper-wash absolute inset-0 bg-paper" style={{ clipPath: TORN_EDGE }} />
      <div className="absolute inset-3 border border-gold/60" />
    </div>
  );
}

function Line({ children }: { children: React.ReactNode }) {
  return <div className="relative flex flex-wrap items-baseline gap-x-2.5 gap-y-1">{children}</div>;
}

function SealChoice({
  field,
  value,
  wax,
  label,
  onChoose,
  children,
}: {
  field: string;
  value: "yes" | "no";
  wax: "burgundy" | "sage";
  label: string;
  onChoose: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="group relative flex cursor-pointer items-center gap-1.5 sm:gap-2 has-focus-visible:outline-3 has-focus-visible:outline-sage-deep">
      <input
        type="radio"
        name={field}
        value={value}
        required
        onChange={onChoose}
        className="reply-seal peer sr-only"
      />
      <WaxSeal
        wax={wax}
        className="size-10 opacity-45 transition-opacity group-hover:opacity-80 peer-checked:opacity-100 sm:size-13"
      >
        {children}
      </WaxSeal>
      <span className="whitespace-nowrap border-b-2 border-transparent text-lg sm:text-2xl peer-checked:border-burgundy peer-checked:text-burgundy">
        {label}
      </span>
    </label>
  );
}

function SpritzGlass() {
  return (
    <svg viewBox="0 0 24 36" className="spritz-glass h-8 w-5 origin-bottom overflow-visible">
      <path d="M4.500 9C4 17 7 21 12 21S20 17 19.500 9Z" fill="#e8793a" opacity="0.85" />
      <circle cx="17.500" cy="7" r="4.200" fill="#f3b04c" stroke="#d9822b" />
      <rect x="8" y="11" width="4" height="4" rx="0.800" fill="#fff" opacity="0.45" transform="rotate(14 10 13)" />
      <path
        d="M5 3C3 15 6 21 12 21S21 15 19 3M12 21V33M7 33.500H17"
        fill="none"
        stroke="#40242d"
        strokeOpacity="0.6"
        strokeWidth="1.200"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** What the card folds into when it's sent. Hidden until then. */
function SmallEnvelope({ ref }: { ref: React.Ref<SVGSVGElement> }) {
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox="0 0 150 100"
      className="pointer-events-none invisible absolute left-1/2 top-1/2 w-44 drop-shadow-[0_4px_6px_rgb(58_26_36/0.35)]"
    >
      <rect width="150" height="100" rx="6" fill="#7e384c" />
      <path
        d="M2 98 71 47Q75 44 79 47L148 98M2 2 71 57Q75 60 79 57L148 2"
        fill="none"
        stroke="#4f1f2e"
        strokeOpacity="0.6"
      />
      <circle cx="75" cy="57" r="12" fill="#b99a5c" stroke="#8f7340" />
    </svg>
  );
}
