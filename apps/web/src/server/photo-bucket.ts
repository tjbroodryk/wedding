import { createHash, createSign } from "node:crypto";
import { z } from "zod";

const HOST = "storage.googleapis.com";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

const keySchema = z.object({ client_email: z.string(), private_key: z.string() });
const tokenSchema = z.object({ access_token: z.string() });

type Key = z.infer<typeof keySchema>;

export type PhotoBucket = {
  /** A link anyone can open, from the time given until it expires. A week is the longest allowed. */
  link(file: string, from: Date, seconds: number): string;
  upload(file: string, body: Blob, type: string): Promise<void>;
  remove(file: string): Promise<void>;
};

export class BucketError extends Error {
  constructor(
    readonly status: number,
    details: string,
  ) {
    super(`Google said ${status}: ${details}`);
  }
}

/** The private bucket of photos, or null if it hasn't been set up. */
export async function openPhotoBucket(): Promise<PhotoBucket | null> {
  const { GCS_BUCKET: bucket, GCS_KEY: setting } = process.env;
  if (!bucket || !setting) return null;
  const key = await readKey(setting);
  const path = `b/${encodeURIComponent(bucket)}/o`;
  return {
    link: (file, from, seconds) => signLink(bucket, key, file, from, seconds),
    async upload(file, body, type) {
      // Generation 0 means "only if it's new", so nothing is ever overwritten.
      const query = new URLSearchParams({
        uploadType: "media",
        name: file,
        ifGenerationMatch: "0",
      });
      await call(`https://${HOST}/upload/storage/v1/${path}?${query}`, {
        method: "POST",
        headers: { authorization: await authorize(key), "content-type": type },
        body,
      });
    },
    async remove(file) {
      try {
        await call(`https://${HOST}/storage/v1/${path}/${encodeURIComponent(file)}`, {
          method: "DELETE",
          headers: { authorization: await authorize(key) },
        });
      } catch (error) {
        // Already gone, which is what we wanted.
        if (!(error instanceof BucketError && error.status === 404)) throw error;
      }
    },
  };
}

/** The setting is either the JSON key itself or the path to it. */
async function readKey(setting: string): Promise<Key> {
  const text = setting.trimStart().startsWith("{") ? setting : await Bun.file(setting).text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    // The parser's own message could put part of the key in the logs.
    throw new Error("GCS_KEY isn't valid JSON");
  }
  return keySchema.parse(json);
}

async function authorize(key: Key): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: key.client_email,
    scope: "https://www.googleapis.com/auth/devstorage.read_write",
    aud: TOKEN_URL,
    iat: now,
    exp: now + 600,
  };
  const unsigned = [{ alg: "RS256", typ: "JWT" }, claims]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const response = await call(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${unsigned}.${sign(key, unsigned, "base64url")}`,
    }),
  });
  return `Bearer ${tokenSchema.parse(await response.json()).access_token}`;
}

/** Google's V4 signing: https://cloud.google.com/storage/docs/access-control/signing-urls-manually */
function signLink(bucket: string, key: Key, file: string, from: Date, seconds: number): string {
  const time = from.toISOString().replace(/[-:]|\.\d+/g, "");
  const scope = `${time.slice(0, 8)}/auto/storage/goog4_request`;
  const path = `/${bucket}/${encodeURIComponent(file)}`;
  const query = new URLSearchParams({
    "X-Goog-Algorithm": "GOOG4-RSA-SHA256",
    "X-Goog-Credential": `${key.client_email}/${scope}`,
    "X-Goog-Date": time,
    "X-Goog-Expires": String(seconds),
    "X-Goog-SignedHeaders": "host",
  });
  const request = ["GET", path, query, `host:${HOST}`, "", "host", "UNSIGNED-PAYLOAD"].join("\n");
  const hash = createHash("sha256").update(request).digest("hex");
  const signature = sign(key, ["GOOG4-RSA-SHA256", time, scope, hash].join("\n"), "hex");
  return `https://${HOST}${path}?${query}&X-Goog-Signature=${signature}`;
}

function sign(key: Key, text: string, encoding: "hex" | "base64url"): string {
  return createSign("RSA-SHA256").update(text).sign(key.private_key, encoding);
}

async function call(url: string, init: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new BucketError(response.status, await response.text());
  return response;
}
