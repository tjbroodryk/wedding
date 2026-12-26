"use client";

import { useRouter } from "next/navigation";
import { Fragment, startTransition, useActionState, useRef, useState } from "react";
import { leave, type RsvpState, sendRsvp } from "@/app/(site)/actions";
import { DIETARY_LABELS, DIETARY_NEEDS } from "@/dietary";
import { listNames } from "@/list-names";
import type { GuestReply } from "@/server/replies";
import { CardButton, CardPaper, ErrorNote, Line } from "./card";
import { gsap } from "./gsap";
import { GuestSnap } from "./guest-snap";
import { postReply } from "./post-reply";
import { SectionHeading } from "./section-heading";
import type { Wagon } from "./spritz-wagon";
import { WaxSeal } from "./wax-seal";

const INITIAL: RsvpState = { error: null, reply: null };

type Props = {
  names: readonly string[];
  reply: GuestReply;
  /** A link to their photo, which shows beside their answer. */
  snap: string | null;
  wagon: React.RefObject<Wagon | null>;
};

/** A letter with gaps to fill in, or the guest's answer if they've already sent one. */
export function RsvpForm({ names, reply: saved, snap, wagon }: Props) {
  const router = useRouter();
  const [reply, setReply] = useState(saved);
  const [editing, setEditing] = useState(!saved.complete);
  const [justSent, setJustSent] = useState(false);
  return (
    <div className="relative z-10 w-full max-w-2xl">
      <SectionHeading>{editing ? "RSVP" : "Your reply"}</SectionHeading>
      {editing ? (
        <ReplyCard
          reply={reply}
          greeting={`Dear ${names.join(" & ")},`}
          wagon={wagon}
          onSent={(sent) => {
            setReply(sent);
            setJustSent(true);
            setEditing(false);
            // Updates the note on the letter, which was written by the server.
            router.refresh();
          }}
        />
      ) : (
        <YourReply
          reply={reply}
          snap={snap}
          justSent={justSent}
          onChange={() => setEditing(true)}
        />
      )}
    </div>
  );
}

function YourReply({
  reply,
  snap,
  justSent,
  onChange,
}: {
  reply: GuestReply;
  snap: string | null;
  justSent: boolean;
  onChange: () => void;
}) {
  const { coming } = sortReplies(reply);
  const glasses = Number(reply.attending) + coming.length;
  return (
    <div className="relative mx-auto max-w-xl">
      <div
        role="status"
        className="relative grid justify-items-center gap-3 px-8 py-9 text-center font-display"
      >
        <CardPaper />
        <p className="relative text-4xl font-medium text-burgundy sm:text-5xl">
          {justSent ? "Thank you" : "Hello"}, {reply.name}
        </p>
        <p className="relative text-2xl">{summarise(reply)}</p>
        {reply.answeredBy && (
          <p className="relative text-lg">{reply.answeredBy} sent this reply for you.</p>
        )}
        {glasses > 0 && <Glasses count={glasses} />}
        {reply.canNamePartner && reply.attending && !reply.partnerName && (
          <p className="relative text-lg">Your invitation includes a +1, if you'd like to add them.</p>
        )}
        <button
          type="button"
          onClick={onChange}
          className="relative border border-gold px-6 py-2 text-lg font-semibold text-burgundy transition-colors hover:bg-sage"
        >
          Something's changed
        </button>
        {!justSent && <NotYou name={reply.name} />}
      </div>
        {snap && <GuestSnap url={snap} name={reply.name} />}
    </div>
  );
}

/** Everyone the guest answered for, by whether they're coming. */
function sortReplies({ others, partnerName }: GuestReply) {
  const names = (attending: boolean) =>
    others.filter((other) => other.attending === attending).map((other) => other.name);
  return {
    coming: partnerName ? [...names(true), partnerName] : names(true),
    missing: names(false),
  };
}

function summarise(reply: GuestReply): string {
  const { coming, missing } = sortReplies(reply);
  if (reply.attending) {
    const start =
      coming.length > 0 ? `${listNames(["You", ...coming])} are coming` : "You're coming";
    return missing.length > 0
      ? `${start}, and we'll miss ${listNames(missing)}.`
      : `${start}. We can't wait!`;
  }
  if (coming.length > 0) {
    const verb = coming.length === 1 ? "is" : "are";
    return `${listNames(coming)} ${verb} coming, and we'll miss ${listNames(["you", ...missing])}.`;
  }
  return `${listNames(["You", ...missing])} can't make it. We'll miss you, and we'll raise a glass to you on the day.`;
}

function NotYou({ name }: { name: string }) {
  return (
    <button
      type="button"
      onClick={() => startTransition(leave)}
      className="relative text-base underline underline-offset-4"
    >
      Not {name}?
    </button>
  );
}

function ReplyCard({
  reply,
  greeting,
  wagon,
  onSent,
}: {
  reply: GuestReply;
  greeting: string;
  wagon: Props["wagon"];
  onSent: (reply: GuestReply) => void;
}) {
  const { name, others, canNamePartner } = reply;
  const card = useRef<HTMLFormElement>(null);
  const envelope = useRef<SVGSVGElement>(null);
  const [attending, setAttending] = useState(reply.attending);
  const [partnerAttending, setPartnerAttending] = useState(
    // An unlisted +1 has no answer of their own. With no name we can't tell a no from a new +1.
    reply.partnerName ? true : null,
  );
  const [othersAttending, setOthersAttending] = useState(
    () => new Map(others.map((other) => [other.id, other.attending])),
  );
  const [partnerName, setPartnerName] = useState(reply.partnerName ?? "");

  const [state, send, pending] = useActionState(async (previous: RsvpState, form: FormData) => {
    const next = await sendRsvp(previous, form);
    if (next.error === null && next.reply) {
      const { reply: sent } = next;
      if (wagon.current && card.current && envelope.current) {
        await postReply(
          { card: card.current, envelope: envelope.current, wagon: wagon.current },
          { petals: Boolean(sent.attending || sent.others.some((other) => other.attending)) },
        );
      }
      startTransition(() => onSent(sent));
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

  const samePartner = partnerName.trim() === reply.partnerName;
  const glasses = [attending, canNamePartner && attending && partnerAttending, ...othersAttending.values()].filter(
    Boolean,
  ).length;
  return (
    <>
      <form ref={card} onSubmit={submit} className="relative grid grid-cols-1 gap-3 px-7 py-7 font-display text-xl font-medium sm:px-12 sm:text-2xl">
        <CardPaper />
        <Greeting focus={reply.complete}>{greeting}</Greeting>
        <Line>
          <span>
            It's <span className="font-semibold text-burgundy">{name}</span> here.
          </span>
          <NotYou name={name} />
        </Line>

        <Answer
          who="I"
          question="Can you come?"
          field="attending"
          answer={attending}
          onAnswer={(answer) => {
            setAttending(answer);
            thud();
          }}
        />
        {attending && <Dietary field="dietary" whose="My" saved={reply.hasDietary} />}

        {others.map(({ id, name, hasDietary }) => (
          <Fragment key={id}>
            <Answer
              who={name}
              question={`Can ${name} come?`}
              field={`attending-${id}`}
              answer={othersAttending.get(id) ?? null}
              onAnswer={(answer) => {
                setOthersAttending(new Map(othersAttending).set(id, answer));
                thud();
              }}
            />
            {othersAttending.get(id) && (
              <Dietary field={`dietary-${id}`} whose={`${name}'s`} saved={hasDietary} />
            )}
          </Fragment>
        ))}

        {canNamePartner && attending && (
          <>
            <Answer
              who="My +1"
              question="Are you bringing a +1?"
              field="partnerAttending"
              answer={partnerAttending}
              onAnswer={(answer) => {
                setPartnerAttending(answer);
                thud();
              }}
            />
            {partnerAttending && (
              <>
                <Line>
                  <span>Their name is</span>
                  <input
                    name="partnerName"
                    value={partnerName}
                    onChange={(event) => setPartnerName(event.target.value)}
                    aria-label="Your +1's name"
                    placeholder="your +1's name"
                    required
                    maxLength={200}
                    className="reply-gap"
                  />
                </Line>
                <PartnerPhone
                  // Starts again if they change who they're bringing.
                  key={String(samePartner)}
                  saved={reply.hasPartnerPhone && samePartner}
                />
                <Dietary
                  field="partnerDietary"
                  whose="Their"
                  saved={reply.partnerHasDietary && samePartner}
                />
              </>
            )}
          </>
        )}

        <ErrorNote>{state.error}</ErrorNote>
        <div className="relative mx-auto flex items-center gap-4">
          <CardButton disabled={pending}>{pending ? "Sending" : "Send reply"}</CardButton>
          {glasses > 0 && <Glasses count={glasses} />}
        </div>
      </form>
      <SmallEnvelope ref={envelope} />
    </>
  );
}

/** With `focus`, keyboards and screen readers start here when the card is reopened. */
function Greeting({ focus, children }: { focus: boolean; children: React.ReactNode }) {
  return (
    <p
      ref={focus ? takeFocus : undefined}
      tabIndex={-1}
      className="relative font-script text-3xl text-burgundy outline-none"
    >
      {children}
    </p>
  );
}

function takeFocus(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
}

/** An unlisted +1's number. Like dietary needs, one they've already given isn't shown. */
function PartnerPhone({ saved }: { saved: boolean }) {
  const [changing, setChanging] = useState(false);
  if (saved && !changing) {
    return (
      <Line>
        <span>Their mobile: same as before</span>
        <input type="hidden" name="partnerPhoneKeep" value="yes" />
        <button
          type="button"
          onClick={() => setChanging(true)}
          aria-label="Change your +1's mobile number"
          className="text-base underline underline-offset-4"
        >
          Change
        </button>
      </Line>
    );
  }
  return (
    <Line>
      <span>Their mobile is</span>
      <input
        // Otherwise React turns the hidden input above into this one, "yes" and all.
        key="number"
        name="partnerPhone"
        type="tel"
        aria-label="Your +1's mobile number"
        placeholder="your +1's number"
        autoComplete="off"
        required
        maxLength={30}
        // The handwriting is hard to read as digits, and too wide for a phone.
        className="reply-gap font-display text-xl"
      />
    </Line>
  );
}

function Dietary({
  field,
  whose,
  saved,
}: {
  field: string;
  /** "My", "Their" or somebody's name. */
  whose: string;
  /** They've told us before. Their answer isn't sent to the browser, so it can't be shown. */
  saved: boolean;
}) {
  const [changing, setChanging] = useState(false);
  if (saved && !changing) {
    return (
      <Line>
        <span>{whose} dietary needs: same as before</span>
        <input type="hidden" name={`${field}Keep`} value="yes" />
        <button
          type="button"
          onClick={() => setChanging(true)}
          aria-label={`Change ${whose === "My" ? "my" : whose} dietary needs`}
          className="text-base underline underline-offset-4"
        >
          Change
        </button>
      </Line>
    );
  }
  return (
    <div role="group" aria-label={`${whose} dietary needs`} className="relative grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="mr-1">{whose} dietary needs:</span>
        {DIETARY_NEEDS.map((need) => (
          <label key={need} className="cursor-pointer">
            <input type="checkbox" name={`${field}Needs`} value={need} className="peer sr-only" />
            <span className="block border border-gold px-2 text-base transition-colors peer-not-checked:hover:bg-sage/50 peer-checked:border-burgundy peer-checked:bg-burgundy peer-checked:text-paper peer-focus-visible:outline-3 peer-focus-visible:outline-sage-deep sm:px-2.5 sm:text-lg">
              {DIETARY_LABELS[need]}
            </span>
          </label>
        ))}
      </div>
      <input
        name={field}
        aria-label={`${whose} allergies, or anything else`}
        placeholder="allergies, or anything else"
        maxLength={500}
        className="reply-gap"
      />
    </div>
  );
}

function Answer({
  who,
  question,
  field,
  answer,
  onAnswer,
}: {
  who: string;
  question: string;
  field: string;
  answer: boolean | null;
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
          checked={answer === true}
          wax="burgundy"
          label="will be there!"
          onChoose={() => onAnswer(true)}
        >
          <path d="M50 71C34 59 27 51 27 42C27 34 33 29 39 29C44 29 48 32 50 36C52 32 56 29 61 29C67 29 73 34 73 42C73 51 66 59 50 71Z" />
        </SealChoice>
        <SealChoice
          field={field}
          value="no"
          checked={answer === false}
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

function SealChoice({
  field,
  value,
  wax,
  label,
  checked,
  onChoose,
  children,
}: {
  field: string;
  value: "yes" | "no";
  wax: "burgundy" | "sage";
  label: string;
  checked: boolean;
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
        checked={checked}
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

/** One spritz for everyone who's coming. */
function Glasses({ count }: { count: number }) {
  return (
    <span aria-hidden className="relative flex">
      {Array.from({ length: count }, (_, index) => (
        <SpritzGlass key={index} />
      ))}
    </span>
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
