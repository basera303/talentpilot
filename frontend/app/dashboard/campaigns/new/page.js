"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";

export default function NewCampaign() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "", company: "", skillsInput: "", minExperience: 0,
    education: "", salary: "", shortlistPercent: 70,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const requiredSkills = form.skillsInput
        .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
      const campaign = await api.createCampaign({
        title: form.title,
        company: form.company,
        requiredSkills,
        minExperience: Number(form.minExperience),
        education: form.education,
        salary: form.salary,
        shortlistPercent: Number(form.shortlistPercent),
      });
      router.push(`/dashboard/campaigns/${campaign.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-6 py-10">
        <h1 className="font-display text-3xl font-semibold mb-1">New hiring campaign</h1>
        <p className="text-subtext text-sm mb-8">Define the role. TalentPilot will rank every resume against it.</p>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div>
            <label className="mono-tag text-subtext block mb-1">Job title</label>
            <input className="input" required placeholder="Frontend Developer"
              value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="mono-tag text-subtext block mb-1">Company</label>
            <input className="input" required placeholder="Acme Inc"
              value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
          <div>
            <label className="mono-tag text-subtext block mb-1">Required skills (comma separated)</label>
            <input className="input" placeholder="react, node.js, docker"
              value={form.skillsInput} onChange={(e) => setForm({ ...form, skillsInput: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mono-tag text-subtext block mb-1">Min. experience (years)</label>
              <input className="input" type="number" min="0"
                value={form.minExperience} onChange={(e) => setForm({ ...form, minExperience: e.target.value })} />
            </div>
            <div>
              <label className="mono-tag text-subtext block mb-1">AI shortlist threshold (%)</label>
              <input className="input" type="number" min="0" max="100"
                value={form.shortlistPercent} onChange={(e) => setForm({ ...form, shortlistPercent: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="mono-tag text-subtext block mb-1">Education requirement</label>
            <input className="input" placeholder="B.Tech in Computer Science or equivalent"
              value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })} />
          </div>
          <div>
            <label className="mono-tag text-subtext block mb-1">Salary range</label>
            <input className="input" placeholder="₹12–18 LPA"
              value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
          </div>
          {error && <div className="text-bad text-sm">{error}</div>}
          <button className="btn-primary mt-2" disabled={loading}>
            {loading ? "Creating…" : "Create campaign"}
          </button>
        </form>
      </main>
    </>
  );
}
