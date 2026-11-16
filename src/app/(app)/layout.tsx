import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { avatarUrl } from "@/lib/avatar-url";
import { NavLink } from "@/components/nav-link";
import { UserMenu } from "@/components/user-menu";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-surface/75 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 sm:h-14 sm:flex-nowrap sm:px-6 sm:py-0">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong">
            <span aria-hidden className="size-2.5 rounded-full bg-accent" />
            ApplyTrack
          </Link>
          <nav aria-label="Navigasi utama" className="order-last flex w-full gap-1 text-sm sm:order-none sm:w-auto">
            <NavLink href="/dashboard">Dashboard</NavLink>
            <NavLink href="/board">Board</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-2 text-sm sm:gap-3">
            <Link href="/applications/new" className="btn-primary py-1.5">
              <span aria-hidden>+</span> Lamaran
            </Link>
            <UserMenu name={user.name} email={user.email} avatarSrc={avatarUrl(user)} plan={user.plan} />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
