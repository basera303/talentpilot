const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("tp_token");
}

async function request(path, { method = "GET", body, isForm = false, auth = true } = {}) {
  const headers = {};
  if (!isForm) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload, auth: false }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload, auth: false }),

  createCampaign: (payload) => request("/campaigns", { method: "POST", body: payload }),
  listCampaigns: () => request("/campaigns"),
  publicCampaigns: () => request("/campaigns/public", { auth: false }),
  getCampaign: (id) => request(`/campaigns/${id}`),

  uploadResumes: (campaignId, formData) =>
    request(`/resumes/upload/${campaignId}`, { method: "POST", body: formData, isForm: true }),
  applyToCampaign: (campaignId, formData) =>
    request(`/resumes/apply/${campaignId}`, { method: "POST", body: formData, isForm: true }),
  myApplications: () => request("/resumes/mine"),
  rankedCandidates: (campaignId) => request(`/resumes/campaign/${campaignId}`),
  getResume: (id) => request(`/resumes/${id}`),
  updateResumeStatus: (id, status) => request(`/resumes/${id}/status`, { method: "PATCH", body: { status } }),

  generateInterview: (resumeId) => request(`/interviews/generate/${resumeId}`, { method: "POST" }),
  getInterview: (id) => request(`/interviews/${id}`),
  answerInterview: (id, payload) => request(`/interviews/${id}/answer`, { method: "POST", body: payload }),
  completeInterview: (id) => request(`/interviews/${id}/complete`, { method: "PATCH" }),

  codingProblems: () => request("/coding/problems"),
  submitCode: (payload) => request("/coding/submit", { method: "POST", body: payload }),
  submissionsFor: (resumeId) => request(`/coding/submissions/${resumeId}`),

  emailLog: () => request("/emails"),
  emailsForResume: (resumeId) => request(`/emails/resume/${resumeId}`),
};

export function saveSession(token, user) {
  localStorage.setItem("tp_token", token);
  localStorage.setItem("tp_user", JSON.stringify(user));
}

export function getSession() {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("tp_token");
  const userRaw = localStorage.getItem("tp_user");
  if (!token || !userRaw) return null;
  return { token, user: JSON.parse(userRaw) };
}

export function clearSession() {
  localStorage.removeItem("tp_token");
  localStorage.removeItem("tp_user");
}
