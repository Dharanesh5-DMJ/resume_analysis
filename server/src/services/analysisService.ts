import crypto from 'crypto';
import Resume from '../models/Resume.js';
import ResumeAnalysis, { IResumeAnalysis } from '../models/ResumeAnalysis.js';
import { scoreResume, ResumeAnalysisResult } from './scoring.js';
import { classifySkillGaps, VERIFIED_SKILLS_CATALOG } from './skillGapService.js';
import { extractResumeSkills } from './jobMatching.js';

/**
 * Calculates a deterministic SHA-256 hash of a resume's content.
 */
export function computeResumeContentHash(resume: any): string {
  if (!resume) return '';
  const payload = JSON.stringify({
    title: resume.title || '',
    template: resume.template || '',
    profile: resume.profile || {},
    summary: resume.summary || '',
    skills: resume.skills || [],
    experience: resume.experience || [],
    education: resume.education || [],
    projects: resume.projects || [],
    rawText: (resume.rawText || '').trim()
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

/**
 * Compiles a rich textual representation of a resume for parsing and ATS heuristic evaluation.
 */
export function compileResumeText(resume: any): string {
  if (!resume) return '';

  if (resume.rawText && resume.rawText.trim().length >= 30) {
    return resume.rawText.trim();
  }

  const parts: string[] = [];

  // Profile
  if (resume.profile) {
    const p = resume.profile;
    if (p.fullName) parts.push(p.fullName);
    if (p.headline) parts.push(p.headline);
    if (p.email) parts.push(p.email);
    if (p.phone) parts.push(p.phone);
    if (p.location) parts.push(p.location);
    if (p.linkedin) parts.push(p.linkedin);
    if (p.github) parts.push(p.github);
    if (p.website) parts.push(p.website);
  }

  // Summary
  if (resume.summary) {
    parts.push(resume.summary);
  }

  // Skills
  if (Array.isArray(resume.skills) && resume.skills.length > 0) {
    parts.push(`Technical Skills: ${resume.skills.join(', ')}`);
  }

  // Experience
  if (Array.isArray(resume.experience) && resume.experience.length > 0) {
    parts.push('Professional Experience:');
    for (const exp of resume.experience) {
      const expLine = `${exp.role || ''} at ${exp.company || ''} (${exp.dates || ''}) ${exp.location || ''}`;
      parts.push(expLine);
      if (Array.isArray(exp.bullets)) {
        for (const b of exp.bullets) {
          if (b) parts.push(`• ${b}`);
        }
      }
    }
  }

  // Projects
  if (Array.isArray(resume.projects) && resume.projects.length > 0) {
    parts.push('Projects:');
    for (const proj of resume.projects) {
      if (typeof proj === 'string') {
        parts.push(proj);
      } else {
        parts.push(`${proj.name || ''} — ${proj.role || ''} (${proj.dates || ''}): ${proj.description || ''}`);
        if (Array.isArray(proj.bullets)) {
          for (const b of proj.bullets) {
            if (b) parts.push(`• ${b}`);
          }
        }
      }
    }
  }

  // Education
  if (Array.isArray(resume.education) && resume.education.length > 0) {
    parts.push('Education:');
    for (const edu of resume.education) {
      if (typeof edu === 'string') {
        parts.push(edu);
      } else {
        parts.push(`${edu.degree || ''} — ${edu.school || ''} (${edu.dates || ''}) ${edu.details || ''}`);
      }
    }
  }

  return parts.filter(Boolean).join('\n\n');
}

/**
 * Extracts candidate skills from plain text by matching against known skill definitions.
 */
export function extractSkillsFromText(text: string): string[] {
  const found = new Set<string>();
  const normalized = text.toLowerCase();

  for (const [canonicalName, meta] of Object.entries(VERIFIED_SKILLS_CATALOG)) {
    const terms = [canonicalName, ...(meta.aliases || [])];
    for (const term of terms) {
      const escaped = term.toLowerCase().replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      if (regex.test(normalized)) {
        found.add(canonicalName);
        break;
      }
    }
  }

  return Array.from(found);
}

/**
 * Generates explainable strengths, weaknesses, and suggestions from rubric scoring.
 */
function deriveInsights(scoreResult: ResumeAnalysisResult, resume: any, targetRole: string) {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const suggestions: string[] = [];

  for (const cat of scoreResult.categories) {
    if (cat.score >= cat.max * 0.8) {
      strengths.push(`${cat.name}: ${cat.feedback}`);
    } else if (cat.score <= cat.max * 0.5) {
      weaknesses.push(`${cat.name}: Needs improvement. ${cat.feedback}`);
    }
    if (cat.tips && cat.tips.length > 0) {
      suggestions.push(...cat.tips);
    }
  }

  if (scoreResult.actionVerbsFound.length >= 4) {
    strengths.push(`Strong action verbs utilized (${scoreResult.actionVerbsFound.slice(0, 5).join(', ')}).`);
  } else {
    weaknesses.push('Few quantified action verbs detected. Use active power verbs like "architected", "streamlined", "optimized".');
    suggestions.push('Begin every bullet point with an impactful action verb describing your direct technical contribution.');
  }

  if (scoreResult.metricsFound.length >= 2) {
    strengths.push(`Measurable quantitative impact evidenced (${scoreResult.metricsFound.length} metric instances).`);
  } else {
    weaknesses.push('Lack of quantified results. Recruiters and ATS engines favor measurable percentage increases, latency drops, and team scales.');
    suggestions.push('Add real metrics to bullet points (e.g., "reduced latency by 35%", "scaled API to 10k req/sec").');
  }

  if (targetRole) {
    suggestions.push(`Tailor headline and top summary towards ${targetRole} expectations.`);
  }

  return { strengths, weaknesses, suggestions: Array.from(new Set(suggestions)).slice(0, 8) };
}

/**
 * Core analysis engine: retrieves cached analysis if fresh or re-runs and persists results.
 */
export async function runOrGetResumeAnalysis(
  userId: string,
  resumeId: string,
  options?: {
    targetRole?: string;
    targetJobDescription?: string;
    forceReanalyze?: boolean;
  }
): Promise<IResumeAnalysis> {
  const resume = await Resume.findOne({ _id: resumeId, userId });
  if (!resume) {
    throw new Error('Resume not found or unauthorized access.');
  }

  const currentContentHash = computeResumeContentHash(resume);
  const targetRole = (options?.targetRole || '').trim();
  const targetJobDescription = (options?.targetJobDescription || '').trim();

  // Check for existing valid analysis
  if (!options?.forceReanalyze) {
    const existing = await ResumeAnalysis.findOne({
      userId,
      resumeId,
      targetRole
    }).sort({ updatedAt: -1 });

    if (existing && existing.contentHash === currentContentHash && !existing.isStale) {
      return existing;
    }
  }

  // Compile resume text
  const resumeText = compileResumeText(resume);
  const resumeSkills = extractResumeSkills(resume);

  // Score resume against target role / job description
  const effectiveJobDesc = targetJobDescription || (targetRole
    ? `${targetRole} software engineer developer requirements: programming, systems design, testing, deployment, cloud infrastructure.`
    : '');

  const scoreResult = scoreResume(resumeText, effectiveJobDesc);
  const wordCount = (resumeText.match(/[a-z0-9+#.]+/gi) || []).length;

  // Classify skill gaps against target role
  const skillGaps = classifySkillGaps(resumeSkills, resumeText, targetRole || 'Software Engineer', effectiveJobDesc);
  const demonstratedSkills = skillGaps.filter(g => g.category === 'demonstrated').map(g => g.skill);
  const notDemonstratedSkills = skillGaps.filter(g => g.category === 'missing').map(g => g.skill);

  // Derive explainable insights
  const { strengths, weaknesses, suggestions } = deriveInsights(scoreResult, resume, targetRole);

  const scoreCategory = scoreResult.score >= 75
    ? 'Strong foundation'
    : scoreResult.score >= 50
    ? 'Room to improve'
    : 'Start with the basics';

  // Upsert persisted analysis
  const analysisDoc = await ResumeAnalysis.findOneAndUpdate(
    {
      userId,
      resumeId,
      targetRole
    },
    {
      jobDescription: targetJobDescription,
      contentHash: currentContentHash,
      score: scoreResult.score,
      scoreCategory,
      categories: scoreResult.categories,
      skills: Array.from(new Set([...resumeSkills, ...demonstratedSkills])),
      missingKeywords: scoreResult.missingKeywords || [],
      matchedKeywords: scoreResult.matchedKeywords || [],
      keywordOverlapPercentage: scoreResult.keywordOverlapPercentage || 0,
      strengths,
      weaknesses,
      skillsNotDemonstrated: notDemonstratedSkills,
      suggestions,
      actionVerbCount: scoreResult.actionVerbsFound.length,
      metricCount: scoreResult.metricsFound.length,
      wordCount,
      isStale: false
    },
    { upsert: true, new: true, runValidators: true }
  );

  // Sync latest score and content hash to resume
  resume.atsScore = scoreResult.score;
  resume.contentHash = currentContentHash;
  await resume.save();

  return analysisDoc;
}

/**
 * Marks all persisted analysis records for a resume as stale when edits occur.
 */
export async function invalidateResumeAnalysis(resumeId: string): Promise<void> {
  await ResumeAnalysis.updateMany({ resumeId }, { $set: { isStale: true } });
}

/**
 * Creates a persisted Resume document from an uploaded file (PDF / DOCX / Image OCR).
 */
export async function createResumeFromUpload(
  userId: string,
  filename: string,
  text: string
): Promise<any> {
  // Extract contact info heuristics
  const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
  const phoneMatch = text.match(/\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/);

  // Extract skills from text
  const extractedSkills = extractSkillsFromText(text);

  // Clean filename title
  const cleanTitle = filename.replace(/\.[^/.]+$/, '').replace(/[_\\-]/g, ' ').trim() || 'Uploaded Resume';

  // Create new resume
  const newResume = await Resume.create({
    userId,
    title: cleanTitle.slice(0, 100),
    template: 'ats',
    source: 'upload',
    rawText: text,
    skills: extractedSkills.slice(0, 40),
    profile: {
      fullName: cleanTitle.split(' ')[0] || 'Candidate',
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0] : '',
      location: 'Remote'
    },
    summary: text.slice(0, 1000)
  });

  // Calculate content hash and run initial analysis
  newResume.contentHash = computeResumeContentHash(newResume);
  await newResume.save();

  // Generate initial analysis
  await runOrGetResumeAnalysis(userId, newResume._id.toString());

  return newResume;
}
