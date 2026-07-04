const { v4: uuidv4 } = require('uuid');
const db = require('../db');

/**
 * Sends (logs) an automated email. In this MVP, "sending" means writing a
 * timestamped record to the emails collection and printing to the console —
 * so the whole automation trigger chain (status change -> templated email ->
 * delivery) is real and inspectable via GET /api/emails/:resumeId.
 *
 * ---- Wiring in real delivery ----
 * Replace the body of `sendEmail` with e.g. nodemailer:
 *   const transporter = nodemailer.createTransport({ ...smtp config... });
 *   await transporter.sendMail({ to, subject, html: body });
 * Keep the same log-write so the in-app email history keeps working.
 */
function sendEmail({ to, subject, body, resumeId, kind }) {
  const record = {
    id: uuidv4(),
    to,
    subject,
    body,
    resumeId: resumeId || null,
    kind, // 'shortlist_invite' | 'rejection' | 'hire_offer' | 'hold_notice'
    sentAt: new Date().toISOString()
  };
  db.get('emails').push(record).write();
  console.log(`[email] -> ${to} :: ${subject}`);
  return record;
}

const TEMPLATES = {
  shortlist_invite: (resume, campaign) => ({
    subject: `You've been shortlisted for ${campaign.title} at ${campaign.company}`,
    body: `Hi ${resume.name},\n\nGreat news — based on your resume, you're a strong match ` +
      `(${resume.overallMatch}%) for the ${campaign.title} role at ${campaign.company}. ` +
      `You matched on: ${resume.matchedSkills.join(', ') || 'core requirements'}.\n\n` +
      `Next step: complete your AI interview and coding assessment through your candidate ` +
      `dashboard.\n\nBest,\n${campaign.company} Hiring Team`
  }),
  rejection: (resume, campaign) => ({
    subject: `Update on your application for ${campaign.title} at ${campaign.company}`,
    body: `Hi ${resume.name},\n\nThank you for applying to the ${campaign.title} role at ` +
      `${campaign.company}. After review, we won't be moving forward at this time.\n\n` +
      (resume.missingSkills.length
        ? `To strengthen future applications, consider building experience with: ${resume.missingSkills.join(', ')}.\n\n`
        : '') +
      `We encourage you to apply again as your experience grows.\n\nBest,\n${campaign.company} Hiring Team`
  }),
  hire_offer: (resume, campaign) => ({
    subject: `Offer: ${campaign.title} at ${campaign.company}`,
    body: `Hi ${resume.name},\n\nCongratulations! We'd like to move forward with an offer for ` +
      `the ${campaign.title} role at ${campaign.company}. Our team will follow up with details.\n\n` +
      `Best,\n${campaign.company} Hiring Team`
  }),
  hold_notice: (resume, campaign) => ({
    subject: `Your application for ${campaign.title} is on hold`,
    body: `Hi ${resume.name},\n\nYour application for ${campaign.title} at ${campaign.company} ` +
      `is currently on hold while we finish evaluating candidates. We'll update you soon.\n\n` +
      `Best,\n${campaign.company} Hiring Team`
  })
};

/** Send the right templated email for a resume status transition. */
function notifyStatusChange(resume, campaign, status) {
  const kindMap = { shortlisted: 'shortlist_invite', rejected: 'rejection', hired: 'hire_offer', hold: 'hold_notice' };
  const kind = kindMap[status];
  if (!kind || !resume.email) return null;
  const { subject, body } = TEMPLATES[kind](resume, campaign);
  return sendEmail({ to: resume.email, subject, body, resumeId: resume.id, kind });
}

module.exports = { sendEmail, notifyStatusChange };
