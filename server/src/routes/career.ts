import { Router } from 'express';
import { requireAuth, requireCsrf, type AuthRequest } from '../middleware/auth.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import Resume from '../models/Resume.js';
import {
  classifySkillGaps,
  generateWeeklyRoadmap,
  calculateRoadmapSummary
} from '../services/skillGapService.js';
import { extractResumeSkills } from '../services/jobMatching.js';
import { scoreResume } from '../services/scoring.js';

const router = Router();

/**
 * GET /api/career/roadmap
 * Retrieve current learning roadmap and skill gap analysis for authenticated user
 */
router.get('/roadmap', requireAuth, async (req: AuthRequest, res) => {
  try {
    const resumeId = typeof req.query.resumeId === 'string' ? req.query.resumeId : null;
    let query: any = { userId: req.userId };
    if (resumeId) {
      query.resumeId = resumeId;
    }
    let roadmap = await LearningRoadmap.findOne(query).sort({ updatedAt: -1 });
    if (!roadmap && resumeId) {
      roadmap = await LearningRoadmap.findOne({ userId: req.userId }).sort({ updatedAt: -1 });
    }
    res.json({ roadmap: roadmap || null });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to fetch roadmap.' });
  }
});

/**
 * POST /api/career/analyze-gaps
 * Generate or re-generate personalized skill gaps and learning roadmap
 */
router.post('/analyze-gaps', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    const {
      resumeId,
      targetRole = 'Full Stack Developer',
      targetJobTitle = '',
      targetJobDescription = '',
      studyHoursPerWeek = 10,
      experienceLevel = 'intermediate'
    } = req.body;

    // Fetch user resume
    let resume = null;
    if (resumeId) {
      resume = await Resume.findOne({ _id: resumeId, userId: req.userId });
    }
    if (!resume) {
      const user = await Resume.db.model('User').findById(req.userId).select('activeResumeId').lean() as any;
      if (user?.activeResumeId) {
        resume = await Resume.findOne({ _id: user.activeResumeId, userId: req.userId });
      }
    }
    if (!resume) {
      resume = await Resume.findOne({ userId: req.userId }).sort({ updatedAt: -1 });
    }

    // Extract text and skills
    const resumeSkills = resume ? extractResumeSkills(resume) : [];
    const resumeText = resume
      ? `${resume.profile?.fullName || ''} ${resume.profile?.headline || ''} ${(resume as any).summary || ''} ${(resume.skills || []).join(' ')} ${((resume.experience as any) || []).map((e: any) => `${e.role} ${e.company} ${(e.bullets || []).join(' ')}`).join(' ')}`
      : '';

    // Calculate current ATS score against target job description or role
    const effectiveJobDesc = targetJobDescription || `${targetRole} software engineer developer requirements: programming, systems design, testing, deployment.`;
    const initialAnalysis = scoreResume(resumeText, effectiveJobDesc);

    // Classify 4-way skill gaps
    const skillGaps = classifySkillGaps(
      resumeSkills,
      resumeText,
      targetRole,
      effectiveJobDesc
    );

    // Generate weekly milestones
    const weeklyMilestones = generateWeeklyRoadmap(
      skillGaps,
      targetRole,
      studyHoursPerWeek,
      experienceLevel
    );

    // Initial summary
    const summary = calculateRoadmapSummary({ skillGaps, weeklyMilestones });

    // Upsert roadmap document
    const query = resume?._id ? { userId: req.userId, resumeId: resume._id } : { userId: req.userId };
    const roadmap = await LearningRoadmap.findOneAndUpdate(
      query,
      {
        userId: req.userId,
        resumeId: resume?._id,
        targetRole,
        targetJobTitle,
        targetJobDescription: effectiveJobDesc,
        studyHoursPerWeek,
        experienceLevel,
        currentAtsScore: initialAnalysis.score,
        skillGaps,
        weeklyMilestones,
        summary
      },
      { upsert: true, new: true }
    );

    res.json({ roadmap });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to generate skill gap analysis.' });
  }
});

/**
 * PUT /api/career/topic-progress
 * Update progress of a specific learning topic in weekly milestones
 */
router.put('/topic-progress', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    const { topicId, status } = req.body;
    if (!topicId || !status) {
      return res.status(400).json({ error: 'topicId and status are required.' });
    }

    const roadmap = await LearningRoadmap.findOne({ userId: req.userId });
    if (!roadmap) {
      return res.status(404).json({ error: 'Learning roadmap not found.' });
    }

    let found = false;
    for (const week of roadmap.weeklyMilestones) {
      for (const topic of week.topics) {
        if (topic.id === topicId) {
          topic.status = status;
          found = true;
          break;
        }
      }
      if (found) break;
    }

    if (!found) {
      return res.status(404).json({ error: 'Topic not found in roadmap.' });
    }

    roadmap.summary = calculateRoadmapSummary(roadmap);
    await roadmap.save();

    res.json({ roadmap });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update topic progress.' });
  }
});

/**
 * PUT /api/career/skill-status
 * Confirm user proficiency (I already know this skill, currently learning, want to learn)
 */
router.put('/skill-status', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    const { skill, userProficiencyStatus, evidenceLink } = req.body;
    if (!skill || !userProficiencyStatus) {
      return res.status(400).json({ error: 'skill and userProficiencyStatus are required.' });
    }

    const roadmap = await LearningRoadmap.findOne({ userId: req.userId });
    if (!roadmap) {
      return res.status(404).json({ error: 'Learning roadmap not found.' });
    }

    const targetGap = roadmap.skillGaps.find(
      g => g.skill.toLowerCase() === skill.toLowerCase()
    );

    if (!targetGap) {
      return res.status(404).json({ error: 'Skill not found in gap analysis.' });
    }

    targetGap.userProficiencyStatus = userProficiencyStatus;
    if (evidenceLink !== undefined) {
      targetGap.evidenceLink = evidenceLink;
    }

    if (userProficiencyStatus === 'confirmed_known') {
      targetGap.confirmedAt = new Date();
      targetGap.category = 'demonstrated';
    }

    roadmap.summary = calculateRoadmapSummary(roadmap);
    await roadmap.save();

    res.json({ roadmap });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update skill status.' });
  }
});

/**
 * PUT /api/career/project-progress
 * Update practical project status and repository link
 */
router.put('/project-progress', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    const { skill, status, projectUrl } = req.body;
    if (!skill || !status) {
      return res.status(400).json({ error: 'skill and status are required.' });
    }

    const roadmap = await LearningRoadmap.findOne({ userId: req.userId });
    if (!roadmap) {
      return res.status(404).json({ error: 'Learning roadmap not found.' });
    }

    const targetGap = roadmap.skillGaps.find(
      g => g.skill.toLowerCase() === skill.toLowerCase()
    );

    if (!targetGap) {
      return res.status(404).json({ error: 'Skill not found in gap analysis.' });
    }

    targetGap.practicalProject.status = status;
    if (projectUrl !== undefined) {
      targetGap.practicalProject.projectUrl = projectUrl;
    }

    // If project is completed, prompt confirmation of skill
    if (status === 'completed' && targetGap.userProficiencyStatus !== 'confirmed_known') {
      targetGap.userProficiencyStatus = 'confirmed_known';
      targetGap.confirmedAt = new Date();
    }

    roadmap.summary = calculateRoadmapSummary(roadmap);
    await roadmap.save();

    res.json({ roadmap });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to update project status.' });
  }
});

/**
 * POST /api/career/approve-bullet
 * User reviews, edits, and approves a suggested resume bullet to incorporate into active resume
 */
router.post('/approve-bullet', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    const { skill, action, editedBullet, resumeId } = req.body;
    if (!skill || !action) {
      return res.status(400).json({ error: 'skill and action are required.' });
    }

    const roadmap = await LearningRoadmap.findOne({ userId: req.userId });
    if (!roadmap) {
      return res.status(404).json({ error: 'Learning roadmap not found.' });
    }

    const targetGap = roadmap.skillGaps.find(
      g => g.skill.toLowerCase() === skill.toLowerCase()
    );

    if (!targetGap) {
      return res.status(404).json({ error: 'Skill not found in gap analysis.' });
    }

    if (action === 'reject') {
      targetGap.suggestedBullet.status = 'rejected';
      await roadmap.save();
      return res.json({ roadmap, message: 'Bullet rejected.' });
    }

    const bulletToAdd = (editedBullet || targetGap.suggestedBullet.bullet || '').trim();
    if (!bulletToAdd) {
      return res.status(400).json({ error: 'Cannot approve an empty bullet point.' });
    }

    // Find target resume to update
    const query = resumeId ? { _id: resumeId, userId: req.userId } : { userId: req.userId };
    let resume = await Resume.findOne(query).sort({ updatedAt: -1 });

    if (!resume) {
      return res.status(404).json({ error: 'No active resume found to update.' });
    }

    // Add bullet to the first experience item, or create one if none exists
    const exps = ((resume.experience as any) || []);
    if (exps.length > 0) {
      exps[0].bullets = [...(exps[0].bullets || []), bulletToAdd];
      resume.markModified('experience');
    } else {
      (resume as any).experience = [{
        company: 'Portfolio & Independent Projects',
        role: roadmap.targetRole || 'Software Engineer',
        dates: 'Recent',
        location: 'Remote',
        bullets: [bulletToAdd]
      }];
    }

    // Ensure skill is also added to the resume skills list if not present
    const skillsList = [...(resume.skills || [])];
    if (!skillsList.some(s => s.toLowerCase() === skill.toLowerCase())) {
      skillsList.push(skill);
      resume.skills = skillsList as any;
      resume.markModified('skills');
    }

    await resume.save();

    // Mark bullet as applied
    targetGap.suggestedBullet.status = 'applied';
    targetGap.suggestedBullet.appliedAt = new Date();
    targetGap.suggestedBullet.bullet = bulletToAdd;
    targetGap.userProficiencyStatus = 'confirmed_known';
    targetGap.category = 'demonstrated';

    // Re-score updated resume against target role to show ATS score increase!
    const updatedResumeText = `${resume.profile?.fullName || ''} ${resume.profile?.headline || ''} ${(resume as any).summary || ''} ${(resume.skills || []).join(' ')} ${((resume.experience as any) || []).map((e: any) => `${e.role} ${e.company} ${(e.bullets || []).join(' ')}`).join(' ')}`;
    const newScoreResult = scoreResume(updatedResumeText, roadmap.targetJobDescription || roadmap.targetRole);
    roadmap.currentAtsScore = newScoreResult.score;

    roadmap.summary = calculateRoadmapSummary(roadmap);
    await roadmap.save();

    res.json({
      roadmap,
      updatedResume: resume,
      newAtsScore: newScoreResult.score,
      message: `Approved bullet added to "${resume.title}". ATS score updated to ${newScoreResult.score}/100.`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to approve resume bullet.' });
  }
});

/**
 * DELETE /api/career/roadmap
 * Reset or delete the roadmap
 */
router.delete('/roadmap', requireAuth, requireCsrf, async (req: AuthRequest, res) => {
  try {
    await LearningRoadmap.deleteOne({ userId: req.userId });
    res.json({ ok: true, message: 'Learning roadmap deleted.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to delete roadmap.' });
  }
});

export default router;
