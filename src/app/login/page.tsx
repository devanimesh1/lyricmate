"use client";

import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";

function LoginInner() {
  const { status } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const callbackUrl = search.get("callbackUrl") ?? "/";

  useEffect(() => {
    if (status === "authenticated") router.replace(callbackUrl);
  }, [status, router, callbackUrl]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 text-center">
      <div className="space-y-2">
        <h1 className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-4xl font-bold tracking-tight text-transparent">
          LyricMate
        </h1>
        <p className="max-w-xs text-sm text-zinc-400">
          Find friends through the lines you both love. Tap the lyrics that hit.
          We&apos;ll introduce you to the people who hear them the same way.
        </p>
      </div>
      <button
        onClick={() => signIn("google", { callbackUrl })}
        className="flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black shadow hover:bg-zinc-100"
      >
        <svg width="18" height="18" viewBox="0 0 48 48">
          <path
            fill="#FFC107"
            d="M43.6 20.5H42V20H24v8h11.3C33.7 32.4 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.1 29 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21 21-9.4 21-21c0-1.2-.1-2.3-.4-3.5z"
          />
          <path
            fill="#FF3D00"
            d="M6.3 14.7l6.6 4.8C14.7 15.4 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.1 29 3 24 3 16.3 3 9.7 7.4 6.3 14.7z"
          />
          <path
            fill="#4CAF50"
            d="M24 45c5 0 9.6-1.9 13-5l-6-5c-1.9 1.3-4.3 2-7 2-5.3 0-9.7-3.6-11.3-8.4L6 33c3.3 7 10.1 12 18 12z"
          />
          <path
            fill="#1976D2"
            d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.3 4.1-4.3 5.4l6 5C40.1 35.4 44 30.1 44 24c0-1.2-.1-2.3-.4-3.5z"
          />
        </svg>
        Continue with Google
      </button>
      <p className="max-w-xs text-xs text-zinc-500">
        By continuing you agree to be delightfully surprised by strangers who
        love the same lines as you.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-zinc-500">loading…</div>}>
      <LoginInner />
    </Suspense>
  );
}
