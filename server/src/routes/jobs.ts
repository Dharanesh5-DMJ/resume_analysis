import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireCsrf, type AuthRequest } from '../middleware/auth.js';
import Resume from '../models/Resume.js';
import User from '../models/User.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import JobPreference from '../models/JobPreference.js';
import SavedJob from '../models/SavedJob.js';
import { searchJobs, getAggregatedJobs, getLegitimateSearchLinks } from '../services/jobService.js';
import { rankJobsForResume } from '../services/jobMatching.js';

const router = Router();

// Validation schemas
const preferenceSchema = z.object({
  city: z.string().trim().max(100).optional().default(''),
  state: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().max(100).optional().default(''),
  radiusMiles: z.number().min(5).max(200).optional().default(25),
  workModes: z.array(z.enum(['remote', 'hybrid', 'on-site'])).optional().default(['remote', 'hybrid', 'on-site']),
  preferredRoles: z.array(z.string().trim().max(100)).max(10).optional().default([]),
  experienceLevel: z.enum(['all', 'entry', 'mid', 'senior', 'lead']).optional().default('all'),
  geoShared: z.boolean().optional().default(false)
});

const saveJobSchema = z.object({
  jobId: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(150),
  location: z.string().trim().max(150).optional().default('Worldwide'),
  workMode: z.enum(['remote', 'hybrid', 'on-site', 'unspecified']).optional().default('unspecified'),
  salary: z.string().trim().max(100).optional(),
  url: z.string().trim().url().max(1000),
  postedAt: z.string().max(80).optional(),
  description: z.string().max(5000).optional().default(''),
  requiredSkills: z.array(z.string().max(80)).optional().default([]),
  matchScore: z.number().min(0).max(100).optional().default(0),
  matchReason: z.string().max(1500).optional().default(''),
  missingSkills: z.array(z.string().max(80)).optional().default([]),
  source: z.string().max(60).optional().default('JobFeed')
});

/**
 * GET /api/jobs/search
 * Public/General job search with filtering, pagination & verified external deep search links
 */
router.get('/search', async (req, res, next) => {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const location = typeof req.query.location === 'string' ? req.query.location : undefined;
    const workMode = (typeof req.query.workMode === 'string' && ['all', 'remote', 'hybrid', 'on-site'].includes(req.query.workMode))
      ? req.query.workMode as any : 'all';
    const experienceLevel = (typeof req.query.experienceLevel === 'string' && ['all', 'entry', 'mid', 'senior', 'lead'].includes(req.query.experienceLevel))
      ? req.query.experienceLevel as any : 'all';

    let skills: string[] = [];
    if (typeof req.query.skills === 'string') {
      skills = req.query.skills.split(',').map(s => s.trim()).filter(Boolean);
    }

    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 15;

    const result = await searchJobs({
      role,
      location,
      workMode,
      experienceLevel,
      skills,
      page,
      limit
    });

    const searchLinks = getLegitimateSearchLinks(role || 'Software Developer', location || 'Remote');

    res.json({
      ...result,
      externalSearchLinks: searchLinks
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/jobs/recommended
 * Authenticated personalized recommendations tailored to user's resume & location preferences
 */
router.get('/recommended', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.userId!;
    const requestedResumeId = typeof req.query.resumeId === 'string' ? req.query.resumeId : null;

    // Check if user has ANY resumes
    const totalUserResumes = await Resume.countDocuments({ userId });

    // Fetch user preferences and aggregated vacancies
    const [preference, allJobs, user] = await Promise.all([
      JobPreference.findOne({ userId }),
      getAggregatedJobs(),
      User.findById(userId).select('activeResumeId').lean()
    ]);

    if (totalUserResumes === 0) {
      // User has genuinely no resumes yet
      const targetLoc = preference?.city || preference?.country || '';
      const targetRole = preference?.preferredRoles?.[0] || 'Developer';
      const searchLinks = getLegitimateSearchLinks(targetRole, targetLoc || 'Remote');

      const initialJobs = allJobs.slice(0, 15).map(j => ({
        ...j,
        matchScore: undefined,
        matchedSkills: [],
        missingSkills: [],
        matchReason: 'General tech vacancy. Create or upload a resume to calculate tailored ATS match scores and missing skill gaps.'
      }));

      return res.json({
        hasResume: false,
        totalResumes: 0,
        resumeId: null,
        resumeTitle: null,
        atsScore: null,
        isAnalysisStale: false,
        preference: preference || null,
        jobs: initialJobs,
        externalSearchLinks: searchLinks
      });
    }

    // Resolve which resume to use:
    // 1. Explicitly requested resumeId (if valid and owned)
    // 2. User's activeResumeId
    // 3. Latest updated resume
    let selectedResume = null;
    if (requestedResumeId) {
      selectedResume = await Resume.findOne({ _id: requestedResumeId, userId });
    }
    if (!selectedResume && user?.activeResumeId) {
      selectedResume = await Resume.findOne({ _id: user.activeResumeId, userId });
    }
    if (!selectedResume) {
      selectedResume = await Resume.findOne({ userId }).sort({ updatedAt: -1 });
    }

    if (!selectedResume) {
      return res.status(404).json({ error: 'Resume not found.' });
    }

    // Update active resume on user record if different
    if (!user?.activeResumeId || user.activeResumeId.toString() !== selectedResume._id.toString()) {
      await User.findByIdAndUpdate(userId, { activeResumeId: selectedResume._id });
    }

    // Check if analysis exists and whether it is stale
    const latestAnalysis = await ResumeAnalysis.findOne({ resumeId: selectedResume._id }).sort({ updatedAt: -1 }).lean();
    const isAnalysisStale = latestAnalysis ? latestAnalysis.isStale : true;
    const atsScore = selectedResume.atsScore ?? (latestAnalysis ? latestAnalysis.score : 0);

    // Rank real jobs against the chosen resume and preferences
    const rankedJobs = rankJobsForResume(allJobs, selectedResume, preference);
    const searchRole = selectedResume.profile?.headline || preference?.preferredRoles?.[0] || 'Software Developer';
    const searchLoc = preference?.city || selectedResume.profile?.location || 'Remote';
    const searchLinks = getLegitimateSearchLinks(searchRole, searchLoc);

    res.json({
      hasResume: true,
      totalResumes: totalUserResumes,
      resumeId: selectedResume._id.toString(),
      resumeTitle: selectedResume.title,
      atsScore,
      isAnalysisStale,
      preference: preference || null,
      jobs: rankedJobs.slice(0, 30),
      totalAvailable: rankedJobs.length,
      externalSearchLinks: searchLinks
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/jobs/preferences
 * Returns user's location and job preferences
 */
router.get('/preferences', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const pref = await JobPreference.findOne({ userId: req.userId! });
    if (!pref) {
      return res.json({
        preference: {
          city: '',
          state: '',
          country: '',
          radiusMiles: 25,
          workModes: ['remote', 'hybrid', 'on-site'],
          preferredRoles: [],
          experienceLevel: 'all',
          geoShared: false
        }
      });
    }
    res.json({ preference: pref });
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/jobs/preferences
 * Saves or updates user's location and work mode preferences
 */
router.put('/preferences', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const data = preferenceSchema.parse(req.body);

    const updated = await JobPreference.findOneAndUpdate(
      { userId: req.userId! },
      { $set: data },
      { new: true, upsert: true }
    );

    res.json({
      message: 'Location preferences saved successfully.',
      preference: updated
    });
  } catch (e: any) {
    if (e?.name === 'ZodError') {
      return res.status(400).json({ error: e.errors[0]?.message || 'Invalid preference data.' });
    }
    next(e);
  }
});

/**
 * DELETE /api/jobs/preferences
 * Resets user's location preferences
 */
router.delete('/preferences', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    await JobPreference.deleteOne({ userId: req.userId! });
    res.json({ message: 'Location preferences reset.' });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/jobs/saved
 * Retrieves all bookmarked jobs for the authenticated user
 */
router.get('/saved', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const saved = await SavedJob.find({ userId: req.userId! }).sort({ createdAt: -1 });
    res.json({ savedJobs: saved });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/jobs/saved
 * Bookmarks a real job listing for the authenticated user
 */
router.post('/saved', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const data = saveJobSchema.parse(req.body);

    const saved = await SavedJob.findOneAndUpdate(
      { userId: req.userId!, jobId: data.jobId },
      { $set: { ...data, userId: req.userId! } },
      { new: true, upsert: true }
    );

    res.status(201).json({
      message: 'Job bookmarked successfully.',
      savedJob: saved
    });
  } catch (e: any) {
    if (e?.name === 'ZodError') {
      return res.status(400).json({ error: e.errors[0]?.message || 'Invalid job data.' });
    }
    next(e);
  }
});

/**
 * DELETE /api/jobs/saved/:jobId
 * Removes a bookmarked job, enforcing user isolation
 */
router.delete('/saved/:jobId', requireAuth, requireCsrf, async (req: AuthRequest, res, next) => {
  try {
    const jobId = String(req.params.jobId || '');
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(jobId);

    const deleted = await SavedJob.findOneAndDelete({
      userId: req.userId!,
      ...(isObjectId ? { $or: [{ jobId }, { _id: jobId }] } : { jobId })
    });

    if (!deleted) {
      return res.status(404).json({ error: 'Saved job not found or unauthorized.' });
    }

    res.json({ message: 'Job removed from bookmarks.' });
  } catch (err) {
    next(err);
  }
});

export default router;
