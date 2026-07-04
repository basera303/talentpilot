import Link from "next/link";
import Navbar from "@/components/Navbar";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-6 pt-24 pb-16">
        <div className="mono-tag text-signal mb-4">RECRUITMENT OPERATING SYSTEM</div>
        <h1 className="font-display text-5xl md:text-6xl font-semibold leading-[1.05] max-w-3xl">
          Screen a thousand resumes before your coffee gets cold.
        </h1>
        <p className="text-subtext text-lg mt-6 max-w-xl">
          TalentPilot parses resumes, ranks candidates against the role, runs adaptive
          AI interviews, and grades live code — so recruiters spend their time deciding,
          not sorting.
        </p>
        <div className="flex gap-3 mt-8">
          <Link href="/register" className="btn-primary">Start hiring →</Link>
          <Link href="/apply" className="btn-ghost">I&apos;m a candidate</Link>
        </div>

        <div className="grid md:grid-cols-4 gap-4 mt-20">
          {[
            ["01", "Parse", "Resumes → structured candidate data in seconds."],
            ["02", "Rank", "Explainable match scores against the job requirements."],
            ["03", "Interview", "Adaptive, resume-aware questions — no two interviews alike."],
            ["04", "Decide", "Recruiter makes the final call. AI only assists."],
          ].map(([n, title, desc]) => (
            <div key={n} className="card p-5">
              <div className="mono-tag text-signal mb-3">{n}</div>
              <div className="font-display text-lg mb-1">{title}</div>
              <div className="text-subtext text-sm">{desc}</div>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
