"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { api, getSession } from "@/lib/api";

const KIND_LABEL = {
  shortlist_invite: "Shortlist invite",
  rejection: "Rejection",
  hire_offer: "Offer",
  hold_notice: "On hold",
};

export default function EmailLog() {
  const router = useRouter();
  const [emails, setEmails] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const session = getSession();
    if (!session || session.user.role === "candidate") {
      router.push("/login");
      return;
    }
    api.emailLog().then(setEmails).catch((e) => setError(e.message));
  }, [router]);

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="font-display text-3xl font-semibold mb-1">Email automation log</h1>
        <p className="text-subtext text-sm mb-8">
          Every shortlist invite, rejection, offer, and hold notice sent automatically on status change.
        </p>
        {error && <div className="text-bad">{error}</div>}
        {emails?.length === 0 && <div className="card p-10 text-center text-subtext">No emails sent yet.</div>}
        <div className="flex flex-col gap-2">
          {emails?.map((e) => (
            <div key={e.id} className="card p-4 cursor-pointer" onClick={() => setExpanded(expanded === e.id ? null : e.id)}>
              <div className="flex justify-between items-center">
                <div>
                  <span className="mono-tag border border-line rounded px-2 py-0.5 text-subtext mr-2">
                    {KIND_LABEL[e.kind] || e.kind}
                  </span>
                  <span className="text-sm">{e.subject}</span>
                </div>
                <div className="mono-tag text-subtext">{new Date(e.sentAt).toLocaleString()}</div>
              </div>
              <div className="mono-tag text-subtext mt-1">to: {e.to}</div>
              {expanded === e.id && (
                <pre className="text-sm text-subtext whitespace-pre-wrap mt-3 border-t border-line pt-3">{e.body}</pre>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
