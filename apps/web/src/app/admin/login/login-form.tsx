"use client";

import { createAuthClient } from "better-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

const authClient = createAuthClient();

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const result = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Couldn't sign in");
      return;
    }
    router.push("/admin/guests");
    router.refresh();
  }

  return (
    <form method="post" onSubmit={signIn} className="grid gap-4">
      <label className="grid gap-1 text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="username" required className="field" />
      </label>
      <label className="grid gap-1 text-sm font-medium">
        Password
        <input name="password" type="password" autoComplete="current-password" required className="field" />
      </label>
      {error && (
        <p role="alert" className="text-burgundy">
          {error}
        </p>
      )}
      <button disabled={pending} className="button">
        Sign in
      </button>
    </form>
  );
}
