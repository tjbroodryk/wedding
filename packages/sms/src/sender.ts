import twilio from "twilio";

export type SendResult =
  | { outcome: "accepted"; sid: string }
  | { outcome: "rejected"; error: string; optedOut: boolean }
  /** No answer from Twilio, so the text may or may not have gone out. */
  | { outcome: "unknown"; error: string };

export type SmsMessage = { to: string; body: string; statusCallback: string };

export type SmsSender = (message: SmsMessage) => Promise<SendResult>;

const TWILIO_RECIPIENT_UNSUBSCRIBED = 21610;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set when SMS_DRIVER=twilio`);
  return value;
}

function createTwilioSender(): SmsSender {
  const client = twilio(requireEnv("TWILIO_ACCOUNT_SID"), requireEnv("TWILIO_AUTH_TOKEN"));
  const messagingServiceSid = requireEnv("TWILIO_MESSAGING_SERVICE_SID");

  return async (message) => {
    try {
      const { sid } = await client.messages.create({ ...message, messagingServiceSid });
      return { outcome: "accepted", sid };
    } catch (error) {
      if (error instanceof twilio.RestException && error.status < 500) {
        return {
          outcome: "rejected",
          error: error.message,
          optedOut: error.code === TWILIO_RECIPIENT_UNSUBSCRIBED,
        };
      }
      return { outcome: "unknown", error: error instanceof Error ? error.message : String(error) };
    }
  };
}

const consoleSender: SmsSender = async ({ to, body }) => {
  console.log(`[sms:console] to ${to}: ${body}`);
  return { outcome: "accepted", sid: `console-${crypto.randomUUID()}` };
};

/** Picks the driver from SMS_DRIVER, so real texts only go out when that is set on purpose. */
export function createSmsSender(): SmsSender {
  switch (process.env.SMS_DRIVER) {
    case "twilio":
      return createTwilioSender();
    case "console":
      return consoleSender;
    default:
      throw new Error('SMS_DRIVER must be "twilio" or "console"');
  }
}
