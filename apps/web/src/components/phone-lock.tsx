"use client";

import { useActionState } from "react";
import { enter } from "@/app/(site)/actions";
import { CardButton, CardPaper, ErrorNote, Line } from "./card";

/** Sits under the sealed envelope. A number on the guest list breaks the seal. */
export function PhoneLock() {
  const [state, submit, pending] = useActionState(enter, { error: null, phone: "" });
  return (
    <form
      action={submit}
      className="absolute inset-x-4 bottom-[4svh] z-50 mx-auto grid max-w-xl grid-cols-1 gap-3 px-7 py-6 font-display text-xl font-medium sm:px-10"
    >
      <CardPaper />
      <Line>
        <span>To open, enter your</span>
        <input
          name="phone"
          type="tel"
          defaultValue={state.phone}
          aria-label="Your mobile number"
          aria-describedby="phone-error"
          placeholder="mobile number"
          autoComplete="tel"
          required
          className="reply-gap min-w-40 font-display! text-xl! tracking-wider"
        />
      </Line>
      <ErrorNote id="phone-error">{state.error}</ErrorNote>
      <CardButton disabled={pending}>{pending ? "Looking" : "Break the seal"}</CardButton>
    </form>
  );
}
