"use server";

import { db, rsvps } from "@wedding/db";
import { normalizePhone } from "@wedding/sms";
import { z } from "zod";

export type RsvpState =
  | { status: "editing"; error: string | null }
  | { status: "sent"; name: string; attending: boolean };

const optionalText = z
  .string()
  .trim()
  .max(500, "Please keep it under 500 characters")
  .transform((value) => value || null)
  .nullable();

const rsvpInput = z.object({
  name: z.string().trim().min(1, "Please tell us your name").max(200),
  phone: z.string().transform((value, ctx) => {
    const phone = normalizePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "That mobile number doesn't look right" });
      return z.NEVER;
    }
    return phone;
  }),
  attending: z.enum(["yes", "no"], "Please let us know if you can come"),
  partySize: z.coerce.number().int().min(1).max(10, "For more than 10 people, please send two replies"),
  partyNames: optionalText,
  dietary: optionalText,
});

/** Open to anyone, so it never reveals who is on the guest list or what they answered before. */
export async function sendRsvp(_previous: RsvpState, form: FormData): Promise<RsvpState> {
  const input = rsvpInput.safeParse({
    name: form.get("name"),
    phone: form.get("phone"),
    attending: form.get("attending") ?? undefined,
    partySize: form.get("partySize") ?? 1,
    partyNames: form.get("partyNames"),
    dietary: form.get("dietary"),
  });
  if (!input.success) {
    return { status: "editing", error: input.error.issues[0]?.message ?? "Please check the form" };
  }

  const { name, phone, partySize, partyNames, dietary } = input.data;
  const attending = input.data.attending === "yes";
  // Only bots fill in the hidden field. Thank them, but don't save it.
  if (!form.get("website")) {
    await db.insert(rsvps).values({
      name,
      phone,
      attending,
      partySize: attending ? partySize : 0,
      partyNames: attending ? partyNames : null,
      dietary: attending ? dietary : null,
    });
  }
  return { status: "sent", name, attending };
}
