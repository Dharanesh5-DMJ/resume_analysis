import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Resume from '../models/Resume.js';
import User from '../models/User.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import { requireAuth, requireCsrf, type AuthRequest } from '../middleware/auth.js';
import { generateResumeDocx } from '../services/docxExport.js';
import { invalidateResumeAnalysis, computeResumeContentHash } from '../services/analysisService.js';

const router = Router();

const educationItem = z.union([
  z.string().max(1000),
  z.object({
    school: z.string().max(150).optional(),
    degree: z.string().max(150).optional(),
    dates: z.string().max(100).optional(),
    location: z.string().max(120).optional(),
    details: z.string().max(1000).optional()
  })
]);

const projectItem = z.union([
  z.string().max(1500),
  z.object({
    name: z.string().max(150).optional(),
    role: z.string().max(150).optional(),
    link: z.string().max(300).optional(),
    dates: z.string().max(100).optional(),
    description: z.string().max(1000).optional(),
    bullets: z.array(z.string().max(1000)).max(30).optional()
  })
]);

const resumeInput = z.object({
  title: z.string().trim().min(1).max(120),
  template: z.enum(['modern', 'minimal', 'ats', 'executive', 'tech']).optional(),
  profile: z.object({
    fullName: z.string().max(120).optional(),
    headline: z.string().max(160).optional(),
    email: z.string().max(254).optional(),
    phone: z.string().max(40).optional(),
    location: z.string().max(120).optional(),
    linkedin: z.string().max(300).optional(),
    github: z.string().max(300).optional(),
    website: z.string().max(300).optional()
  }).optional(),
  summary: z.string().max(3000).optional(),
  skills: z.array(z.string().max(100)).max(80).optional(),
  education: z.array(educationItem).max(30).optional(),
  experience: z.array(z.object({
    company: z.string().max(150).optional(),
    role: z.string().max(150).optional(),
    dates: z.string().max(100).optional(),
    location: z.string().max(120).optional(),
    bullets: z.array(z.string().max(1000)).max(30).optional()
  })).max(30).optional(),
  projects: z.array(projectItem).max(40).optional()
});

// EXPORT direct draft to DOCX (stateless generation from provided JSON payload)
router.post('/export/docx', async (req, res, next) => {
  try {
    const data = resumeInput.parse(req.body);
    const buffer = await generateResumeDocx(data);
    const safeTitle = (data.title || 'resume').replace(/[^a-zA-Z0-9_\-]/g, '_');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.docx"`);
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
    res.send(buffer);
  } catch (e: any) {
    if (e?.name === 'ZodError') return res.status(400).json({ error: 'Invalid resume data for export.' });
    next(e);
  }
});

// All routes below interact with user database records and require full session auth + CSRF validation
router.use(requireAuth);
router.use(requireCsrf);

// GET all resumes for authenticated user
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const [resumes, user] = await Promise.all([
      Resume.find({ userId: req.userId }).sort({ updatedAt: -1 }).lean(),
      User.findById(req.userId).select('activeResumeId').lean()
    ]);
    const activeResumeId = user?.activeResumeId || (resumes[0]?._id ? resumes[0]._id.toString() : null);
    res.json({ resumes, activeResumeId });
  } catch (e) {
    next(e);
  }
});

// CREATE resume
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = resumeInput.parse(req.body);
    const resume = await Resume.create({ ...data, userId: req.userId });
    resume.contentHash = computeResumeContentHash(resume);
    await resume.save();

    // Set as active resume
    await User.findByIdAndUpdate(req.userId, { activeResumeId: resume._id });

    res.status(201).json({ resume });
  } catch (e: any) {
    if (e?.name === 'ZodError') return res.status(400).json({ error: 'Invalid resume data.', details: e.errors });
    next(e);
  }
});

// GET single resume (Strictly verifies ownership)
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });
    res.json({ resume });
  } catch (e) {
    next(e);
  }
});

// UPDATE single resume (Strictly verifies ownership & invalidates stale analysis)
router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const data = resumeInput.parse(req.body);
    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      data,
      { new: true, runValidators: true }
    );
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });

    // Update content hash and invalidate stale analysis cache
    resume.contentHash = computeResumeContentHash(resume);
    await resume.save();
    await invalidateResumeAnalysis(resume._id.toString());

    res.json({ resume });
  } catch (e: any) {
    if (e?.name === 'ZodError') return res.status(400).json({ error: 'Invalid resume data.', details: e.errors });
    next(e);
  }
});

// DELETE single resume (Strictly verifies ownership & cascades cleanup)
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const deleted = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ error: 'Resume not found.' });

    // Cascade delete persisted analysis and learning roadmaps
    await ResumeAnalysis.deleteMany({ resumeId: req.params.id });
    await LearningRoadmap.deleteMany({ resumeId: req.params.id });

    // Update user activeResumeId if it matched deleted resume
    const user = await User.findById(req.userId);
    let newActiveId: string | null = null;
    if (user && user.activeResumeId?.toString() === req.params.id) {
      const fallback = await Resume.findOne({ userId: req.userId }).sort({ updatedAt: -1 });
      user.activeResumeId = fallback ? (fallback._id as any) : null;
      newActiveId = fallback ? fallback._id.toString() : null;
      await user.save();
    } else if (user?.activeResumeId) {
      newActiveId = user.activeResumeId.toString();
    }

    res.json({ ok: true, activeResumeId: newActiveId });
  } catch (e) {
    next(e);
  }
});

// EXPORT saved resume to DOCX
router.get('/:id/export/docx', async (req: AuthRequest, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Resume not found.' });
    }
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId }).lean();
    if (!resume) return res.status(404).json({ error: 'Resume not found.' });

    const buffer = await generateResumeDocx(resume as any);
    const safeTitle = (resume.title || 'resume').replace(/[^a-zA-Z0-9_\-]/g, '_');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${safeTitle}.docx"`);
    res.send(buffer);
  } catch (e) {
    next(e);
  }
});

export default router;
