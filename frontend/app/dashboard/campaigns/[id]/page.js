"use client";
import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ScoreDial from "@/components/ScoreDial";
import { api } from "@/lib/api";

const STATUS_COLOR = {
  shortlisted: "text-good border-good/40",
  reviewed: "text-cyan border-cyan/40",
  hired: "text-good border-good/40",
  rejected: "text-bad border-bad/40",
  hold: "text-signal border-signal/40",
};

export default function CampaignDetail() {
  const { id } = useParams();
  const router = useRouter();
  const fileRef = useRef(null);

  const [campaign, setCampaign] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [error, setError] = useState("");

  async function refresh() {
    try {
      const [c, r] = await Promise.all([api.getCampaign(id), api.rankedCandidates(id)]);
      setCampaign(c);
      setCandidates(r);
    } catch (e) {
      setError(e.message);
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { refresh(); }, [id]);

  async function onUpload(e) {
    const files = e.target.files;
    if (!files || !files.length) return;
    setUploading(true);
    setUploadResult(null);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("resumes", f));
      const result = await api.uploadResumes(id, fd);
      setUploadResult(result);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (!campaign) return (<><Navbar /><main className="max-w-6xl mx-auto px-6 py-10 text-subtext">Loading…</main></>);

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-6 py-10">
        <Link href="/dashboard" className="mono-tag text-subtext hover:text-signal">← All campaigns</Link>
        <div className="flex items-center justify-between mt-3 mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold">{campaign.title}</h1>
            <p className="text-subtext text-sm mt-1">{campaign.company} · {campaign.minExperience}+ yrs · shortlist ≥ {campaign.shortlistPercent}%</p>
          </div>
          <label className="btn-primary cursor-pointer">
            {uploading ? "Processing…" : "Upload resumes"}
            <input ref={fileRef} type="file" multiple accept=".pdf,.docx,.txt" className="hidden" onChange={onUpload} disabled={uploading} />
          </label>
        </div>

        {error && <div className="text-bad mb-4">{error}</div>}

        {uploadResult && (
          <div className="card p-4 mb-6 mono-tag">
            <div className="text-subtext mb-2">Processed {uploadResult.processed} file(s)</div>
            {uploadResult.results.map((r, i) => (
              <div key={i} className={r.status === "error" ? "text-bad" : r.status === "duplicate" ? "text-subtext" : "text-good"}>
                {r.file} — {r.status}{r.overallMatch !== undefined ? ` (${r.overallMatch}%)` : ""}{r.error ? `: ${r.error}` : ""}
              </div>
            ))}
          </div>
        )}

        <div className="mono-tag text-subtext mb-3">{candidates.length} candidate(s) ranked</div>

        {candidates.length === 0 && (
          <div className="card p-10 text-center text-subtext">
            No resumes uploaded yet. Upload PDF, DOCX, or TXT files to get ranked candidates.
          </div>
        )}

        <div className="flex flex-col gap-3">
          {candidates.map((c) => (
            <Link key={c.id} href={`/dashboard/candidates/${c.id}`} className="card p-5 flex items-center gap-5 hover:border-signal transition-colors">
              <ScoreDial score={c.overallMatch} size={56} />
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <div className="font-display text-lg font-semibold">{c.name}</div>
                  <span className={`mono-tag border rounded px-2 py-0.5 ${STATUS_COLOR[c.status] || "text-subtext border-line"}`}>
                    {c.status}
                  </span>
                </div>
                <div className="text-subtext text-sm">{c.email} · {c.experienceYears} yrs experience</div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {c.matchedSkills.map((s) => (
                    <span key={s} className="mono-tag border border-good/40 text-good rounded px-2 py-0.5">{s}</span>
                  ))}
                  {c.missingSkills.map((s) => (
                    <span key={s} className="mono-tag border border-bad/30 text-bad/80 rounded px-2 py-0.5">{s} missing</span>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
