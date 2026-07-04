"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ScoreDial from "@/components/ScoreDial";
import { api, getSession } from "@/lib/api";

const STATUS_COLOR = {
  shortlisted: "text-good border-good/40",
  reviewed: "text-cyan border-cyan/40",
  hired: "text-good border-good/40",
  rejected: "text-bad border-bad/40",
  hold: "text-signal border-signal/40",
};

export default function CandidateDashboard() {
  const router = useRouter();
  const [applications, setApplications] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.role !== "candidate") {
      router.push("/login");
      return;
    }
    api.myApplications().then(setApplications).catch((e) => setError(e.message));
  }, [router]);

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="font-display text-3xl font-semibold mb-1">My applications</h1>
        <p className="text-subtext text-sm mb-8">Track how each application scored and where it stands.</p>

        {error && <div className="text-bad">{error}</div>}

        {applications?.length === 0 && (
          <div className="card p-10 text-center text-subtext">
            No applications yet. <Link href="/apply" className="text-signal">Browse open roles →</Link>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {applications?.map((a) => (
            <div key={a.id} className="card p-5 flex items-center gap-5">
              <ScoreDial score={a.overallMatch} size={56} />
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <div className="font-display text-lg font-semibold">{a.campaign?.title}</div>
                  <span className={`mono-tag border rounded px-2 py-0.5 ${STATUS_COLOR[a.status] || "text-subtext border-line"}`}>
                    {a.status}
                  </span>
                </div>
                <div className="text-subtext text-sm">{a.campaign?.company}</div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {a.matchedSkills.map((s) => (
                    <span key={s} className="mono-tag border border-good/40 text-good rounded px-2 py-0.5">{s}</span>
                  ))}
                  {a.missingSkills.map((s) => (
                    <span key={s} className="mono-tag border border-bad/30 text-bad/80 rounded px-2 py-0.5">{s} missing</span>
                  ))}
                </div>
              </div>
              <Link href="/coding" className="btn-ghost !py-1.5 !px-3">Take coding test</Link>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
