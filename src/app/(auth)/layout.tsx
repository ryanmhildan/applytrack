import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-12">
      <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-ink-strong">
        <span aria-hidden className="size-2.5 rounded-full bg-accent" />
        ApplyTrack
      </Link>
      {children}
    </main>
  );
}
