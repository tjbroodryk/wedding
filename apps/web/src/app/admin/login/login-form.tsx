"use client";

import { createAuthClient } from "better-auth/react";
import { useState } from "react";

const authClient = createAuthClient();

export function LoginForm({ rejected }: { rejected: boolean }) {
  const [error, setError] = useState(
    rejected ? "That didn't work. Only the wedding Google account can sign in." : null,
  );
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    setError(null);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/admin/guests",
      errorCallbackURL: "/admin/login",
    });
    // Otherwise the browser is already on its way to Google.
    if (result.error) {
      setPending(false);
      setError("Google sign-in isn't available right now.");
    }
  }

  return (
    <div className="grid gap-4">
      {error && (
        <p role="alert" className="text-burgundy">
          {error}
        </p>
      )}
      <button type="button" onClick={signIn} disabled={pending} className="button">
        Sign in with Google
      </button>
    </div>
  );
}
