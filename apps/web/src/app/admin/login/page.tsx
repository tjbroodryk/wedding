import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xs content-center gap-6 px-5">
      <h1 className="font-display text-4xl text-burgundy">Wedding HQ</h1>
      <LoginForm />
    </main>
  );
}
