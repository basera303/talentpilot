"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { api, getSession } from "@/lib/api";

export default function Dashboard() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.role === "candidate") {
      router.push("/login");
      return;
    }
    api.listCampaigns().then(setCampaigns).catch((e) => setError(e.message));
  }, [router]);

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold">Hiring campaigns</h1>
            <p className="text-subtext text-sm mt-1">Every open role you&apos;re running through TalentPilot.</p>
          </div>
          <Link href="/dashboard/campaigns/new" className="btn-primary">+ New campaign</Link>
        </div>

        {error && <div className="text-bad">{error}</div>}

        {campaigns && campaigns.length === 0 && (
          <div className="card p-10 text-center text-subtext">
            No campaigns yet. Create one to start uploading resumes.
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-4">
          {campaigns?.map((c) => (
            <Link key={c.id} href={`/dashboard/campaigns/${c.id}`} className="card p-5 hover:border-signal transition-colors">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-display text-xl font-semibold">{c.title}</div>
                  <div className="text-subtext text-sm">{c.company}</div>
                </div>
                <div className="mono-tag text-cyan">{c.minExperience}+ yrs</div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {c.requiredSkills.map((s) => (
                  <span key={s} className="mono-tag border border-line rounded px-2 py-1 text-subtext">{s}</span>
                ))}
              </div>
              <div className="mono-tag text-subtext mt-4">Shortlist ≥ {c.shortlistPercent}%</div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
