"use client";
import { useEffect, useRef, useState } from "react";
import Navbar from "@/components/Navbar";
import { api, getSession } from "@/lib/api";

export default function CodingPage() {
  const [problems, setProblems] = useState([]);
  const [active, setActive] = useState(null);
  const [code, setCode] = useState("");
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState(null);
  const [applications, setApplications] = useState([]);
  const [resumeId, setResumeId] = useState("");

  // ---- real integrity monitoring: tab switches + paste events + time spent ----
  const integrity = useRef({ tabSwitches: 0, pasteEvents: 0, startedAt: Date.now() });
  const [integrityDisplay, setIntegrityDisplay] = useState({ tabSwitches: 0, pasteEvents: 0 });

  useEffect(() => {
    const s = getSession();
    setSession(s);
    api.codingProblems().then((p) => {
      setProblems(p);
      if (p.length) selectProblem(p[0]);
    }).catch((e) => setError(e.message));
    if (s?.user.role === "candidate") {
      api.myApplications().then((apps) => {
        setApplications(apps);
        if (apps.length) setResumeId(apps[0].id);
      }).catch(() => {});
    }

    function onVisibility() {
      if (document.hidden) {
        integrity.current.tabSwitches += 1;
        setIntegrityDisplay((d) => ({ ...d, tabSwitches: integrity.current.tabSwitches }));
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  function selectProblem(p) {
    setActive(p);
    setCode(p.starterCode);
    setResult(null);
    integrity.current = { tabSwitches: 0, pasteEvents: 0, startedAt: Date.now() };
    setIntegrityDisplay({ tabSwitches: 0, pasteEvents: 0 });
  }

  function onPaste() {
    integrity.current.pasteEvents += 1;
    setIntegrityDisplay((d) => ({ ...d, pasteEvents: integrity.current.pasteEvents }));
  }

  async function runCode() {
    setRunning(true);
    setResult(null);
    setError("");
    try {
      const timeSpentSeconds = Math.round((Date.now() - integrity.current.startedAt) / 1000);
      const res = await api.submitCode({
        problemId: active.id,
        code,
        resumeId: resumeId || null,
        integrity: {
          tabSwitches: integrity.current.tabSwitches,
          pasteEvents: integrity.current.pasteEvents,
          timeSpentSeconds,
        },
      });
      setResult(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-6 py-10">
        <h1 className="font-display text-3xl font-semibold mb-1">Coding assessment</h1>
        <p className="text-subtext text-sm mb-6">
          Solve the problem in JavaScript. Your code runs against hidden test cases.
          Tab switches and pasted code are tracked and shown to the recruiter as an integrity signal.
        </p>

        {session?.user.role === "candidate" && applications.length > 0 && (
          <div className="mb-6 flex items-center gap-3">
            <label className="mono-tag text-subtext">Attach to application:</label>
            <select className="input !w-auto" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
              {applications.map((a) => (
                <option key={a.id} value={a.id}>{a.campaign?.title} — {a.campaign?.company}</option>
              ))}
            </select>
          </div>
        )}

        <div className="grid md:grid-cols-[240px_1fr] gap-6">
          <div className="flex flex-col gap-2">
            {problems.map((p) => (
              <button key={p.id} onClick={() => selectProblem(p)}
                className={`text-left card p-3 ${active?.id === p.id ? "border-signal" : ""}`}>
                <div className="font-medium text-sm">{p.title}</div>
                <div className="mono-tag text-subtext flex gap-2">
                  <span>{p.difficulty}</span>
                  {p.type === "debug" && <span className="text-signal">debug</span>}
                </div>
              </button>
            ))}
          </div>

          {active && (
            <div className="flex flex-col gap-4">
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-1">
                  <div className="font-display text-lg">{active.title}</div>
                  {active.type === "debug" && (
                    <span className="mono-tag border border-signal/40 text-signal rounded px-2 py-0.5">debugging round</span>
                  )}
                </div>
                <p className="text-subtext text-sm">{active.description}</p>
              </div>

              <textarea
                className="input font-mono text-sm h-56 resize-y"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onPaste={onPaste}
                spellCheck={false}
              />

              <div className="flex items-center gap-4">
                <button className="btn-primary" onClick={runCode} disabled={running}>
                  {running ? "Running…" : "Run & submit"}
                </button>
                <div className="mono-tag text-subtext flex gap-3">
                  <span className={integrityDisplay.tabSwitches > 0 ? "text-signal" : ""}>
                    tab switches: {integrityDisplay.tabSwitches}
                  </span>
                  <span className={integrityDisplay.pasteEvents > 0 ? "text-signal" : ""}>
                    pastes: {integrityDisplay.pasteEvents}
                  </span>
                </div>
              </div>

              {error && <div className="text-bad text-sm">{error}</div>}

              {result && (
                <div className="card p-4">
                  <div className="font-mono text-lg mb-3">
                    {result.passed}/{result.total} tests passed · {result.score}%
                  </div>
                  <div className="flex flex-col gap-2">
                    {result.results.map((r, i) => (
                      <div key={i} className={`mono-tag border rounded p-2 ${r.pass ? "border-good/40 text-good" : "border-bad/40 text-bad"}`}>
                        input: {JSON.stringify(r.args)} → expected {JSON.stringify(r.expected)}, got {r.error ? `error: ${r.error}` : JSON.stringify(r.actual)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
