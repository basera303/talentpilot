"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import ScoreDial from "@/components/ScoreDial";
import { api } from "@/lib/api";

export default function CandidateDetail() {
  const { id } = useParams();
  const [resume, setResume] = useState(null);
  const [interview, setInterview] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [emails, setEmails] = useState([]);
  const [error, setError] = useState("");
  const [genLoading, setGenLoading] = useState(false);

  async function refresh() {
    try {
      const r = await api.getResume(id);
      setResume(r);
      const subs = await api.submissionsFor(id);
      setSubmissions(subs);
      const mail = await api.emailsForResume(id);
      setEmails(mail);
    } catch (e) {
      setError(e.message);
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { refresh(); }, [id]);

  async function generateInterview() {
    setGenLoading(true);
    try {
      const iv = await api.generateInterview(id);
      setInterview(iv);
    } catch (e) {
      setError(e.message);
    } finally {
      setGenLoading(false);
    }
  }

  async function setStatus(status) {
    try {
      const updated = await api.updateResumeStatus(id, status);
      setResume(updated);
    } catch (e) {
      setError(e.message);
    }
  }

  if (!resume) return (<><Navbar /><main className="max-w-4xl mx-auto px-6 py-10 text-subtext">Loading…</main></>);

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <Link href={`/dashboard/campaigns/${resume.campaignId}`} className="mono-tag text-subtext hover:text-signal">← Back to candidates</Link>

        <div className="card p-6 mt-4 flex items-center gap-6">
          <ScoreDial score={resume.overallMatch} size={80} label="OVERALL" />
          <div className="flex-1">
            <div className="font-display text-2xl font-semibold">{resume.name}</div>
            <div className="text-subtext text-sm">{resume.email} {resume.phone ? `· ${resume.phone}` : ""}</div>
            <div className="flex gap-3 mt-2 mono-tag text-subtext">
              {resume.links?.github && <a href={resume.links.github} target="_blank" className="hover:text-signal">GitHub</a>}
              {resume.links?.linkedin && <a href={resume.links.linkedin} target="_blank" className="hover:text-signal">LinkedIn</a>}
            </div>
          </div>
          <div className="flex gap-2">
            {["shortlisted", "hold", "hired", "rejected"].map((s) => (
              <button key={s} onClick={() => setStatus(s)}
                className={`mono-tag px-3 py-1.5 rounded border ${resume.status === s ? "border-signal text-signal" : "border-line text-subtext"}`}>
                {s}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
          {[
            ["Skill match", resume.skillMatchPct],
            ["Experience", resume.experienceScore],
            ["Projects", resume.projectScore],
            ["Education", resume.educationScore],
          ].map(([label, val]) => (
            <div key={label} className="card p-4 text-center">
              <div className="mono-tag text-subtext mb-1">{label}</div>
              <div className="font-mono text-xl">{val}%</div>
            </div>
          ))}
        </div>

        <div className="card p-5 mt-4">
          <div className="font-display text-lg mb-3">Why this score</div>
          <ul className="flex flex-col gap-1.5 text-sm text-subtext">
            {resume.reasons?.map((r, i) => <li key={i}>· {r}</li>)}
          </ul>
        </div>

        <div className="card p-5 mt-4">
          <div className="font-display text-lg mb-3">AI interview</div>
          {!interview ? (
            <button className="btn-primary" onClick={generateInterview} disabled={genLoading}>
              {genLoading ? "Generating…" : "Generate personalized questions"}
            </button>
          ) : (
            <div className="flex flex-col gap-3">
              {interview.questions.map((q) => (
                <div key={q.id} className="border border-line rounded-md p-3">
                  <div className="mono-tag text-signal mb-1">{q.difficulty} · {q.source}</div>
                  <div className="text-sm">{q.text}</div>
                </div>
              ))}
            </div>
          )}
          {error && <div className="text-bad text-sm mt-2">{error}</div>}
        </div>

        <div className="card p-5 mt-4">
          <div className="font-display text-lg mb-3">Coding assessment results</div>
          {submissions.length === 0 ? (
            <div className="text-subtext text-sm">No submissions yet. Candidate can submit from the <Link href="/coding" className="text-signal">coding page</Link>.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {submissions.map((s) => (
                <div key={s.id} className="flex justify-between items-center border border-line rounded-md p-3">
                  <div className="mono-tag">{s.problemId}</div>
                  <div className="flex items-center gap-4">
                    {s.integrity && (
                      <div className="mono-tag text-subtext">
                        {s.integrity.tabSwitches > 0 && <span className="text-signal mr-2">{s.integrity.tabSwitches} tab switch(es)</span>}
                        {s.integrity.pasteEvents > 0 && <span className="text-signal mr-2">{s.integrity.pasteEvents} paste(s)</span>}
                        {s.integrity.timeSpentSeconds ? `${Math.round(s.integrity.timeSpentSeconds / 60)}m spent` : ""}
                      </div>
                    )}
                    <div className="font-mono">{s.passed}/{s.total} tests · {s.score}%</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="card p-5 mt-4">
          <div className="font-display text-lg mb-3">Email history</div>
          {emails.length === 0 ? (
            <div className="text-subtext text-sm">No automated emails sent for this candidate yet.</div>
          ) : (
            <div className="flex flex-col gap-2">
              {emails.map((e) => (
                <div key={e.id} className="border border-line rounded-md p-3">
                  <div className="flex justify-between">
                    <div className="text-sm font-medium">{e.subject}</div>
                    <div className="mono-tag text-subtext">{new Date(e.sentAt).toLocaleDateString()}</div>
                  </div>
                  <div className="mono-tag text-subtext mt-1">to: {e.to}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
