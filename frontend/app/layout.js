import "./globals.css";

export const metadata = {
  title: "TalentPilot AI — Recruitment Operating System",
  description: "AI-powered hiring: resume parsing, ranking, adaptive interviews, and coding assessments.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-ink text-text font-body min-h-screen">
        {children}
      </body>
    </html>
  );
}
