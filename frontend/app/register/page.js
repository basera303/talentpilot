"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { api, saveSession } from "@/lib/api";

export default function Register() {
  const router = useRouter();
  const [role, setRole] = useState("recruiter");
  const [form, setForm] = useState({ name: "", email: "", password: "", company: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await api.register({ ...form, role });
      saveSession(data.token, data.user);
      router.push(role === "candidate" ? "/apply" : "/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-md mx-auto px-6 pt-16">
        <h1 className="font-display text-3xl font-semibold mb-1">Create your account</h1>
        <p className="text-subtext text-sm mb-8">Hiring? Job hunting? Pick your side.</p>

        <div className="flex gap-2 mb-6">
          {["recruiter", "candidate"].map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`flex-1 py-2 rounded-md mono-tag border ${
                role === r ? "border-signal text-signal" : "border-line text-subtext"
              }`}
            >
              {r === "recruiter" ? "Recruiter" : "Candidate"}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-3">
          <input className="input" placeholder="Full name" required
            value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" placeholder="Email" type="email" required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {role === "recruiter" && (
            <input className="input" placeholder="Company"
              value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          )}
          <input className="input" placeholder="Password" type="password" required minLength={6}
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {error && <div className="text-bad text-sm">{error}</div>}
          <button className="btn-primary mt-2" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-subtext text-sm mt-6">
          Already have an account? <Link href="/login" className="text-signal">Log in</Link>
        </p>
      </main>
    </>
  );
}
