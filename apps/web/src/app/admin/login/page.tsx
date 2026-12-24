import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto grid min-h-dvh max-w-xs content-center gap-6 px-5">
      <h1 className="font-display text-4xl text-burgundy">Wedding HQ</h1>
      <LoginForm rejected={error !== undefined} />
    </main>
  );
}
