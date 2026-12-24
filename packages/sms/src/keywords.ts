// These mirror Twilio's default opt-out handling, which blocks and unblocks the
// number on its side. We track the same words so our guest list agrees with it.
const STOP = new Set(["STOP", "STOPALL", "UNSUBSCRIBE", "CANCEL", "END", "QUIT", "OPTOUT", "REVOKE"]);
const START = new Set(["START", "UNSTOP", "YES"]);

export function parseOptKeyword(body: string): "opt-out" | "opt-in" | null {
  const word = body.trim().toUpperCase();
  if (STOP.has(word)) return "opt-out";
  if (START.has(word)) return "opt-in";
  return null;
}
