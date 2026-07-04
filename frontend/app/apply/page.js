"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api, getSession } from "@/lib/api";

export default function Apply() {
  const [campaigns, setCampaigns] = useState([]);
  const [session, setSession] = useState(null);
  const [applyingTo, setApplyingTo] = useState(null);
  const [status, setStatus] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    setSession(getSession());
    api.publicCampaigns().then(setCampaigns).catch((e) => setError(e.message));
  }, []);

  async function onApply(campaignId, file) {
    if (!file) return;
    setStatus((s) => ({ ...s, [campaignId]: "uploading" }));
    setError("");
    try {
      const fd = new FormData();
      fd.append("resume", file);
      const result = await api.applyToCampaign(campaignId, fd);
      setStatus((s) => ({ ...s, [campaignId]: `applied — ${result.overallMatch}% match, status: ${result.status}` }));
    } catch (e) {
      setStatus((s) => ({ ...s, [campaignId]: null }));
      setError(e.message);
    } finally {
      setApplyingTo(null);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-1">
          <h1 className="font-display text-3xl font-semibold">Open roles</h1>
          {session?.user.role === "candidate" && (
            <Link href="/candidate/dashboard" className="mono-tag text-signal">My applications →</Link>
          )}
        </div>
        <p className="text-subtext text-sm mb-8">
          Upload your resume directly to apply — it&apos;s parsed and scored instantly by the same
          engine recruiters use.
        </p>
        {error && <div className="text-bad mb-4">{error}</div>}
        {!session && (
          <div className="card p-4 mb-6 text-sm text-subtext">
            <Link href="/login" className="text-signal">Log in</Link> or{" "}
            <Link href="/register" className="text-signal">create a candidate account</Link> to apply.
          </div>
        )}
        <div className="flex flex-col gap-3">
          {campaigns.map((c) => (
            <div key={c.id} className="card p-5">
              <div className="font-display text-lg font-semibold">{c.title}</div>
              <div className="text-subtext text-sm">{c.company} · {c.minExperience}+ yrs · {c.salary}</div>
              <div className="flex flex-wrap gap-1.5 mt-3">
                {c.requiredSkills.map((s) => (
                  <span key={s} className="mono-tag border border-line rounded px-2 py-0.5 text-subtext">{s}</span>
                ))}
              </div>

              {session?.user.role === "candidate" && (
                <div className="mt-4 pt-4 border-t border-line">
                  {status[c.id] ? (
                    <div className="mono-tag text-good">{status[c.id]}</div>
                  ) : (
                    <label className="btn-ghost cursor-pointer inline-block">
                      {applyingTo === c.id ? "Uploading…" : "Apply with resume"}
                      <input
                        type="file" accept=".pdf,.docx,.txt" className="hidden"
                        onChange={(e) => { setApplyingTo(c.id); onApply(c.id, e.target.files[0]); }}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          ))}
          {campaigns.length === 0 && !error && (
            <div className="card p-10 text-center text-subtext">No open roles right now.</div>
          )}
        </div>
      </main>
    </>
  );
}
