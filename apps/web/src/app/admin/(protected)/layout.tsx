import Link from "next/link";
import { requireAdmin } from "@/server/require-admin";
import { signOut } from "./actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="px-5 py-8 sm:px-8">
      <header className="mb-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-b-2 border-ink pb-4">
        <Link href="/" className="font-display text-2xl text-burgundy">
          Wedding HQ
        </Link>
        <nav className="flex gap-5 font-medium">
          <Link href="/admin/guests" className="hover:underline">
            Guests
          </Link>
          <Link href="/admin/sections" className="hover:underline">
            Sections
          </Link>
          <Link href="/admin/messages" className="hover:underline">
            Messages
          </Link>
        </nav>
        <form action={signOut} className="ml-auto flex items-center gap-3 text-sm">
          <span>{admin.name}</span>
          <button className="underline">Sign out</button>
        </form>
      </header>
      <main>{children}</main>
    </div>
  );
}
