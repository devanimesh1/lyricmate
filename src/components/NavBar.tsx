"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";

function NavLink({
  href,
  label,
  emoji,
  active,
}: {
  href: string;
  label: string;
  emoji: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-center gap-1 text-xs ${
        active ? "text-white" : "text-zinc-400"
      }`}
    >
      <span className="text-xl">{emoji}</span>
      <span>{label}</span>
    </Link>
  );
}

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export function NavBar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-zinc-900 bg-black/80 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <Link
            href="/"
            className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-xl font-bold tracking-tight text-transparent"
          >
            LyricMate
          </Link>
          <div className="flex items-center gap-3">
            {status === "authenticated" ? (
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-900"
              >
                Sign out
              </button>
            ) : status === "unauthenticated" ? (
              <button
                onClick={() => signIn("google", { callbackUrl: "/" })}
                className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-black"
              >
                Sign in
              </button>
            ) : null}
            {session?.user?.image ? (
              <Link href="/profile" aria-label="profile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={session.user.image}
                  alt="me"
                  className="h-8 w-8 rounded-full ring-2 ring-fuchsia-500"
                />
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-900 bg-black/90 backdrop-blur">
        <div className="mx-auto flex max-w-xl items-center justify-around px-4 py-3">
          <NavLink href="/" label="Reels" emoji="🎵" active={isActive(pathname, "/")} />
          <NavLink
            href="/search"
            label="Search"
            emoji="🔎"
            active={isActive(pathname, "/search")}
          />
          <NavLink
            href="/suggestions"
            label="Friends"
            emoji="✨"
            active={isActive(pathname, "/suggestions")}
          />
          <NavLink
            href="/stories/new"
            label="Story"
            emoji="➕"
            active={isActive(pathname, "/stories/new")}
          />
          <NavLink
            href="/profile"
            label="Profile"
            emoji="👤"
            active={isActive(pathname, "/profile")}
          />
        </div>
      </nav>
    </>
  );
}
