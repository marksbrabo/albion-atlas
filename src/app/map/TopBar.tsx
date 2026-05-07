"use client";

import Link from "next/link";

export default function TopBar({ username }: { username: string }) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4">
      <Link href="/map" className="text-lg font-bold">
        Albion<span className="text-amber-400">Atlas</span>
      </Link>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-zinc-400">{username}</span>
        <form action="/auth/signout" method="POST">
          <button
            type="submit"
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs hover:bg-zinc-900 transition"
          >
            Sair
          </button>
        </form>
      </div>
    </header>
  );
}
