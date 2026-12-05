import type { JobListing } from './jobService.js';
import type { IJobPreference } from '../models/JobPreference.js';

export interface MatchedJobListing extends JobListing {
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  matchReason: string;
  improvementTip?: string;
  targetNow?: boolean;
  skillsToUnlock?: string[];
  recommendedNextStep?: string;
}

const COMMON_TECH_SKILLS = [
  'react', 'typescript', 'javascript', 'node.js', 'nodejs', 'express', 'mongodb', 'sql',
  'postgresql', 'postgres', 'python', 'django', 'fastapi', 'flask', 'aws', 'docker',
  'kubernetes', 'k8s', 'git', 'github', 'ci/cd', 'graphql', 'rest', 'rest api', 'tailwind',
  'css', 'html', 'next.js', 'nextjs', 'vue', 'angular', 'c#', 'c++', 'java', 'spring',
  'golang', 'go', 'redis', 'kafka', 'gcp', 'azure', 'linux', 'devops', 'microservices',
  'unit testing', 'jest', 'vitest', 'cypress', 'system design', 'agile', 'scrum'
];

/**
 * Extracts all verified skills from a user's resume
 */
export function extractResumeSkills(resume: any): string[] {
  const skillsSet = new Set<string>();

  // Explicit skills array
  if (Array.isArray(resume?.skills)) {
    for (const s of resume.skills) {
      if (typeof s === 'string' && s.trim()) {
        skillsSet.add(s.trim());
      }
    }
  }

  // Scan experience bullets for common tech terms
  const bulletsText = (resume?.experience || [])
    .map((e: any) => `${e.role || ''} ${e.company || ''} ${(e.bullets || []).join(' ')}`)
    .join(' ')
    .toLowerCase();

  for (const tech of COMMON_TECH_SKILLS) {
    if (bulletsText.includes(tech)) {
      skillsSet.add(tech);
    }
  }

  return Array.from(skillsSet);
}

/**
 * Evaluates skill overlap between user's resume and job posting
 */
function evaluateSkills(userSkills: string[], job: JobListing): {
  matched: string[];
  missing: string[];
  skillScore: number;
} {
  const jobText = `${job.title} ${job.tags.join(' ')} ${job.description}`.toLowerCase();
  const matchedSet = new Set<string>();
  const missingSet = new Set<string>();

  // Identify which user skills appear in the job
  for (const skill of userSkills) {
    const sLower = skill.toLowerCase();
    if (jobText.includes(sLower) || job.tags.some(t => t.toLowerCase() === sLower)) {
      matchedSet.add(skill);
    }
  }

  // Identify important technical skills required by the job that the user lacks
  for (const tech of COMMON_TECH_SKILLS) {
    if (jobText.includes(tech) || job.tags.some(t => t.toLowerCase() === tech)) {
      const alreadyHas = userSkills.some(us => us.toLowerCase() === tech);
      if (!alreadyHas && missingSet.size < 5) {
        missingSet.add(tech.charAt(0).toUpperCase() + tech.slice(1));
      }
    }
  }

  const matched = Array.from(matchedSet);
  const missing = Array.from(missingSet);

  // Score calculation: up to 45 points based on matched skills count & proportion
  let skillScore = 0;
  if (matched.length >= 5) skillScore = 45;
  else if (matched.length === 4) skillScore = 40;
  else if (matched.length === 3) skillScore = 32;
  else if (matched.length === 2) skillScore = 24;
  else if (matched.length === 1) skillScore = 14;
  else skillScore = 5;

  return { matched, missing, skillScore };
}

/**
 * Evaluates role & title relevance (up to 25 points)
 */
function evaluateRoleFit(userRoles: string[], jobTitle: string): {
  roleScore: number;
  reason: string;
} {
  const jt = jobTitle.toLowerCase();
  let maxRoleScore = 8;
  let matchedRole = '';

  for (const role of userRoles) {
    const rLower = role.toLowerCase().trim();
    if (!rLower) continue;

    if (jt.includes(rLower)) {
      maxRoleScore = 25;
      matchedRole = role;
      break;
    }

    // Partial term match (e.g. 'Frontend', 'Backend', 'Full Stack', 'Engineer')
    const words = rLower.split(/\s+/).filter(w => w.length > 3);
    const matchedWords = words.filter(w => jt.includes(w));
    if (matchedWords.length >= 2) {
      maxRoleScore = Math.max(maxRoleScore, 20);
      matchedRole = role;
    } else if (matchedWords.length === 1) {
      maxRoleScore = Math.max(maxRoleScore, 14);
      matchedRole = role;
    }
  }

  return {
    roleScore: maxRoleScore,
    reason: matchedRole ? `Title matches your experience in ${matchedRole}` : 'Relevant software engineering vacancy'
  };
}

/**
 * Evaluates location and work mode alignment (up to 20 points)
 */
function evaluateLocationFit(
  job: JobListing,
  pref?: Partial<IJobPreference> | null,
  userLocation = ''
): { locScore: number; locReason: string } {
  const targetWorkModes = pref?.workModes || ['remote', 'hybrid', 'on-site'];
  const userCity = (pref?.city || userLocation || '').toLowerCase().trim();
  const userCountry = (pref?.country || '').toLowerCase().trim();
  const jobLoc = job.location.toLowerCase();

  let locScore = 10;
  let locReason = 'Flexible location';

  // Remote match
  if (job.workMode === 'remote') {
    if (targetWorkModes.includes('remote')) {
      locScore = 20;
      locReason = '100% Remote - matches your work mode preference';
    } else {
      locScore = 12;
      locReason = 'Remote vacancy';
    }
    return { locScore, locReason };
  }

  // Location string check
  if (userCity && jobLoc.includes(userCity)) {
    locScore = 20;
    locReason = `Located in your preferred city (${pref?.city || userLocation})`;
    return { locScore, locReason };
  }

  if (userCountry && jobLoc.includes(userCountry)) {
    locScore = 16;
    locReason = `Located in your preferred country (${pref?.country})`;
    return { locScore, locReason };
  }

  if (job.workMode === 'hybrid' && targetWorkModes.includes('hybrid')) {
    locScore = 15;
    locReason = 'Hybrid role';
  }

  return { locScore, locReason };
}

/**
 * Evaluates experience level alignment (up to 10 points)
 */
function evaluateExperienceFit(
  jobExp: 'entry' | 'mid' | 'senior' | 'lead' | 'all' | undefined,
  userExpCount: number,
  prefExp?: string
): number {
  if (!jobExp || jobExp === 'all') return 8;

  let userLevel: 'entry' | 'mid' | 'senior' | 'lead' = 'mid';
  if (prefExp && prefExp !== 'all') {
    userLevel = prefExp as any;
  } else {
    if (userExpCount <= 1) userLevel = 'entry';
    else if (userExpCount <= 4) userLevel = 'mid';
    else if (userExpCount <= 8) userLevel = 'senior';
    else userLevel = 'lead';
  }

  if (jobExp === userLevel) return 10;
  if ((jobExp === 'mid' && userLevel === 'senior') || (jobExp === 'senior' && userLevel === 'mid')) return 7;
  return 4;
}

/**
 * Matches and ranks actual jobs against user's resume and location preferences
 */
export function rankJobsForResume(
  jobs: JobListing[],
  resume: any,
  preference?: Partial<IJobPreference> | null
): MatchedJobListing[] {
  const userSkills = extractResumeSkills(resume);
  const headline = resume?.profile?.headline || '';
  const experienceRoles = (resume?.experience || []).map((e: any) => e.role).filter(Boolean);
  const preferredRoles = preference?.preferredRoles || [];
  const allCandidateRoles = Array.from(new Set([headline, ...preferredRoles, ...experienceRoles]));
  const userLocation = resume?.profile?.location || '';
  const expCount = (resume?.experience || []).length;

  const matched = jobs.map((job): MatchedJobListing => {
    // 1. Skill analysis
    const { matched: matchedSkills, missing: missingSkills, skillScore } = evaluateSkills(userSkills, job);

    // 2. Role relevance
    const { roleScore } = evaluateRoleFit(allCandidateRoles, job.title);

    // 3. Location & work mode fit
    const { locScore, locReason } = evaluateLocationFit(job, preference, userLocation);

    // 4. Seniority / Experience fit
    const expScore = evaluateExperienceFit(job.experienceLevel, expCount, preference?.experienceLevel);

    // Total Score (0-100)
    const rawScore = skillScore + roleScore + locScore + expScore;
    const finalScore = Math.min(98, Math.max(25, rawScore));

    // Construct human-readable explainable match reason
    const matchPoints: string[] = [];
    if (matchedSkills.length > 0) {
      matchPoints.push(`Matches ${matchedSkills.length} of your verified skills (${matchedSkills.slice(0, 3).join(', ')}${matchedSkills.length > 3 ? ` +${matchedSkills.length - 3} more` : ''})`);
    }
    matchPoints.push(locReason);

    const matchReason = matchPoints.join('. ') + '.';

    // Construct constructive improvement advice
    let improvementTip: string | undefined;
    if (missingSkills.length > 0) {
      improvementTip = `Highlighting experience with ${missingSkills.slice(0, 2).join(' or ')} could strengthen your candidacy for this role.`;
    }

    const targetNow = finalScore >= 70 || missingSkills.length === 0;
    const skillsToUnlock = missingSkills;
    const recommendedNextStep = targetNow
      ? 'Strong profile alignment: ready to target now.'
      : `Mastering ${missingSkills.slice(0, 2).join(' and ')} in your learning roadmap unlocks optimal role fit.`;

    return {
      ...job,
      matchScore: finalScore,
      matchedSkills,
      missingSkills,
      matchReason,
      improvementTip,
      targetNow,
      skillsToUnlock,
      recommendedNextStep
    };
  });

  // Sort by highest match score first, then newest
  return matched.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return (b.postedAt || '').localeCompare(a.postedAt || '');
  });
}
