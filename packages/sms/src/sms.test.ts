import { afterEach, beforeEach, expect, test } from "bun:test";
import twilio from "twilio";
import {
  createSmsSender,
  normalizePhone,
  parseOptKeyword,
  possiblePhones,
  readTwilioWebhook,
} from "./index";

const URL_CALLED = "https://example.com/api/twilio/status?messageId=1";
const savedEnv = { ...process.env };

beforeEach(() => {
  process.env.TWILIO_AUTH_TOKEN = "test-token";
});
afterEach(() => {
  process.env = { ...savedEnv };
});

test("normalizes local and international numbers to E.164", () => {
  expect(normalizePhone("07400 123456")).toBe("+447400123456");
  expect(normalizePhone("+1 (415) 555-2671")).toBe("+14155552671");
  expect(normalizePhone("not a number")).toBeNull();
  expect(normalizePhone("0740")).toBeNull();
});

test("reads a number without a country code as being from nearby, then the UK", () => {
  expect(normalizePhone("0412 345 678")).toBeNull();
  expect(normalizePhone("0412 345 678", "+61498765432")).toBe("+61412345678");
  expect(normalizePhone("07400 123456", "+61498765432")).toBe("+447400123456");
  expect(normalizePhone("07400 123456", null)).toBe("+447400123456");
});

test("finds a number however somebody from its country types it", () => {
  for (const typed of [
    "0412 345 678",
    "+61 412 345 678",
    "+61 (0)412 345 678",
    "61 412 345 678",
    "0011 61 412 345 678",
  ]) {
    expect(possiblePhones(typed)).toContain("+61412345678");
  }
  expect(possiblePhones("082 123 4567")).toContain("+27821234567");
  expect(possiblePhones("(415) 555-2671")).toContain("+14155552671");
  expect(possiblePhones("07400 123456")).toContain("+447400123456");
  expect(possiblePhones("not a number")).toEqual([]);
});

test("only treats a bare keyword as opting out or in", () => {
  expect(parseOptKeyword(" stop ")).toBe("opt-out");
  expect(parseOptKeyword("Start")).toBe("opt-in");
  expect(parseOptKeyword("please don't stop the music")).toBeNull();
});

function webhook(params: Record<string, string>, signature: string) {
  return new Request(URL_CALLED, {
    method: "POST",
    headers: { "x-twilio-signature": signature },
    body: new URLSearchParams(params),
  });
}

test("accepts a correctly signed webhook", async () => {
  const params = { MessageSid: "SM1", MessageStatus: "delivered" };
  const signature = twilio.getExpectedTwilioSignature("test-token", URL_CALLED, params);
  expect(await readTwilioWebhook(webhook(params, signature), URL_CALLED)).toEqual(params);
});

test("rejects a webhook that was tampered with", async () => {
  const signature = twilio.getExpectedTwilioSignature("test-token", URL_CALLED, { Body: "hi" });
  expect(await readTwilioWebhook(webhook({ Body: "STOP" }, signature), URL_CALLED)).toBeNull();
});

test("refuses to guess a driver", () => {
  delete process.env.SMS_DRIVER;
  expect(() => createSmsSender()).toThrow("SMS_DRIVER");
});
