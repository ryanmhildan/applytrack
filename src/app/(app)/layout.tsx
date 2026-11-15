import Link from "next/link";
import { logout } from "@/actions/auth";
import { requireUser } from "@/lib/dal";
import { NavLink } from "@/components/nav-link";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-6 px-6">
          <Link href="/dashboard" className="font-semibold tracking-tight">ApplyTrack</Link>
          <nav className="flex gap-1 text-sm">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/board">Board</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/applications/new" className="btn-primary py-1.5">+ Lamaran</Link>
            <span className="hidden text-stone-500 sm:inline">{user.name}</span>
            <form action={logout}>
              <button className="text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
