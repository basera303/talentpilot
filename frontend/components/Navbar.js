"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSession, clearSession } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const [session, setSession] = useState(null);
  const router = useRouter();

  useEffect(() => {
    setSession(getSession());
  }, []);

  function logout() {
    clearSession();
    router.push("/login");
  }

  return (
    <nav className="border-b border-line bg-panel/60 backdrop-blur sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="w-2 h-2 rounded-full bg-signal inline-block" />
          TalentPilot <span className="text-subtext font-normal">AI</span>
        </Link>
        <div className="flex items-center gap-4 mono-tag text-subtext">
          {session ? (
            <>
              {session.user.role === "candidate" ? (
                <>
                  <Link href="/apply" className="hover:text-signal">Open roles</Link>
                  <Link href="/candidate/dashboard" className="hover:text-signal">My applications</Link>
                  <Link href="/coding" className="hover:text-signal">Coding test</Link>
                </>
              ) : (
                <>
                  <Link href="/dashboard" className="hover:text-signal">Campaigns</Link>
                  <Link href="/dashboard/emails" className="hover:text-signal">Email log</Link>
                </>
              )}
              <span>{session.user.name}</span>
              <button onClick={logout} className="btn-ghost !py-1.5 !px-3">Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-signal">Log in</Link>
              <Link href="/register" className="btn-primary !py-1.5 !px-3">Get started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
