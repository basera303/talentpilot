/**
 * Scores a parsed resume against a campaign's requirements.
 * This is a deterministic, explainable heuristic engine — see README for
 * how to swap in a real LLM-based scorer (e.g. Claude) behind the same
 * `scoreResume` function signature.
 */
function scoreResume(parsedResume, campaign) {
  const requiredSkills = (campaign.requiredSkills || []).map(s => s.toLowerCase());
  const candidateSkills = (parsedResume.skills || []).map(s => s.toLowerCase());

  const matchedSkills = requiredSkills.filter(s => candidateSkills.includes(s));
  const missingSkills = requiredSkills.filter(s => !candidateSkills.includes(s));

  const skillMatchPct = requiredSkills.length
    ? Math.round((matchedSkills.length / requiredSkills.length) * 100)
    : 100;

  const minExperience = campaign.minExperience || 0;
  const experienceScore = minExperience === 0
    ? 100
    : Math.min(100, Math.round((parsedResume.experienceYears / minExperience) * 100));

  const projectScore = Math.min(100, (parsedResume.projects?.length || 0) * 20);

  const educationScore = /b\.?tech|bachelor|b\.?sc|m\.?tech|master|university|college/i
    .test(parsedResume.rawText || '')
    ? 100
    : 50;

  // Weighted overall score
  const overall = Math.round(
    skillMatchPct * 0.5 +
    experienceScore * 0.25 +
    projectScore * 0.15 +
    educationScore * 0.10
  );

  return {
    overallMatch: Math.min(overall, 100),
    skillMatchPct,
    experienceScore,
    projectScore,
    educationScore,
    matchedSkills,
    missingSkills,
    reasons: [
      matchedSkills.length ? `Strong match on: ${matchedSkills.join(', ')}` : 'No required skills matched',
      parsedResume.experienceYears >= minExperience
        ? `Meets minimum experience (${parsedResume.experienceYears}+ yrs)`
        : `Below minimum experience (has ${parsedResume.experienceYears}, needs ${minExperience})`,
      parsedResume.projects?.length ? `${parsedResume.projects.length} relevant project(s) detected` : 'No clear projects detected'
    ]
  };
}

module.exports = { scoreResume };
