import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Resume from '../models/Resume.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';
import {
  classifySkillGaps,
  generateWeeklyRoadmap,
  calculateRoadmapSummary
} from '../services/skillGapService.js';

describe('Career Growth, Skill Gap Analyzer & Learning Roadmap', () => {
  let userCookie: string;
  let csrfToken: string;
  let userId: string;
  let resumeId: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resumeiq_test');
    }

    const testEmail = `career_${Date.now()}@example.com`;

    // 1. Fetch CSRF token
    const csrfRes = await request(app).get('/api/auth/csrf-token');
    const setCookie = csrfRes.headers['set-cookie'];
    const csrfCookie = Array.isArray(setCookie) ? setCookie[0] : setCookie;
    csrfToken = csrfRes.body.csrfToken;

    // 2. Register user
    const regRes = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrfCookie)
      .send({
        name: 'Alex Developer',
        email: testEmail,
        password: 'Password12345!'
      });

    const rawCookies = regRes.headers['set-cookie'] || [];
    const regCookies = Array.isArray(rawCookies) ? rawCookies : [rawCookies];
    userCookie = regCookies.join('; ');
    userId = regRes.body.user.id;

    const csrfCookieItem = regCookies.find((c: string) => c.startsWith('resumeiq_csrf='));
    if (csrfCookieItem) {
      csrfToken = csrfCookieItem.split(';')[0].split('=')[1];
    }

    // 3. Create a test resume with some skills
    const resResume = await request(app)
      .post('/api/resumes')
      .set('Cookie', userCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({
        title: 'Alex Developer Resume',
        template: 'ats',
        profile: {
          fullName: 'Alex Developer',
          headline: 'Junior React Developer',
          email: testEmail,
          location: 'San Francisco, CA'
        },
        summary: 'Passionate frontend developer building React web interfaces.',
        skills: ['React', 'JavaScript', 'HTML', 'CSS'],
        experience: [
          {
            company: 'Tech Startup Inc',
            role: 'Junior Frontend Developer',
            dates: '2023 - Present',
            location: 'Remote',
            bullets: [
              'Built reusable React components for core web dashboard.',
              'Styled responsive layouts using CSS flexbox and media queries.'
            ]
          }
        ]
      });

    resumeId = resResume.body.resume._id;
  });

  afterAll(async () => {
    if (userId) {
      await User.deleteOne({ _id: userId });
      await Resume.deleteMany({ userId });
      await LearningRoadmap.deleteMany({ userId });
    }
  });

  describe('1. Skill Gap Classification Engine', () => {
    it('classifies demonstrated, missing, strengthen, and optional skills with explainable reasons', () => {
      const userSkills = ['React', 'JavaScript', 'HTML'];
      const resumeText = 'Alex Developer. React engineer. Built reusable React components and interactive UI.';
      const targetRole = 'Full Stack Developer';
      const targetJobDesc = 'Looking for a Full Stack Developer with React, TypeScript, Node.js, and Docker.';

      const gaps = classifySkillGaps(userSkills, resumeText, targetRole, targetJobDesc);

      expect(Array.isArray(gaps)).toBe(true);
      expect(gaps.length).toBeGreaterThan(0);

      // React should be demonstrated (in skills and in practical context)
      const reactGap = gaps.find(g => g.skill.toLowerCase().includes('react'));
      expect(reactGap).toBeDefined();
      expect(reactGap?.category).toBe('demonstrated');

      // TypeScript and Node.js should be missing ("Not demonstrated in resume")
      const tsGap = gaps.find(g => g.skill.toLowerCase().includes('typescript'));
      expect(tsGap).toBeDefined();
      expect(tsGap?.category).toBe('missing');
      expect(tsGap?.userProficiencyStatus).toBe('unconfirmed');
      expect(tsGap?.evidenceGap).toContain('Not demonstrated in resume');
      expect(tsGap?.whyItMatters).toBeTruthy();

      // Docker should be identified as missing or optional
      const dockerGap = gaps.find(g => g.skill.toLowerCase().includes('docker'));
      expect(dockerGap).toBeDefined();
    });

    it('generates structured weekly milestones based on study hours per week', () => {
      const userSkills = ['JavaScript'];
      const resumeText = 'Alex Developer';
      const gaps = classifySkillGaps(userSkills, resumeText, 'Full Stack Developer');

      const weeklyMilestones = generateWeeklyRoadmap(gaps, 'Full Stack Developer', 15, 'intermediate');

      expect(Array.isArray(weeklyMilestones)).toBe(true);
      expect(weeklyMilestones.length).toBeGreaterThanOrEqual(2);
      expect(weeklyMilestones[0].weekNumber).toBe(1);
      expect(weeklyMilestones[0].topics.length).toBeGreaterThan(0);
      expect(weeklyMilestones[0].topics[0].status).toBe('not_started');
      expect(weeklyMilestones[0].estimatedHours).toBeGreaterThanOrEqual(15);
    });
  });

  describe('2. Career Roadmap API Endpoints', () => {
    it('rejects unauthenticated requests to career endpoints', async () => {
      const res = await request(app).get('/api/career/roadmap');
      expect(res.status).toBe(401);
    });

    it('POST /api/career/analyze-gaps generates and persists personalized roadmap in MongoDB', async () => {
      const res = await request(app)
        .post('/api/career/analyze-gaps')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({
          resumeId,
          targetRole: 'Full Stack Engineer',
          targetJobTitle: 'Full Stack Web Developer',
          targetJobDescription: 'Seeking Full Stack Engineer proficient in React, TypeScript, Node.js, and MongoDB.',
          studyHoursPerWeek: 12,
          experienceLevel: 'intermediate'
        });

      expect(res.status).toBe(200);
      expect(res.body.roadmap).toBeDefined();
      expect(res.body.roadmap.userId).toBe(userId);
      expect(res.body.roadmap.targetRole).toBe('Full Stack Engineer');
      expect(res.body.roadmap.skillGaps.length).toBeGreaterThan(0);
      expect(res.body.roadmap.weeklyMilestones.length).toBeGreaterThan(0);
      expect(res.body.roadmap.currentAtsScore).toBeGreaterThanOrEqual(0);
    });

    it('GET /api/career/roadmap retrieves the saved roadmap for authenticated user', async () => {
      const res = await request(app)
        .get('/api/career/roadmap')
        .set('Cookie', userCookie);

      expect(res.status).toBe(200);
      expect(res.body.roadmap).toBeDefined();
      expect(res.body.roadmap.targetRole).toBe('Full Stack Engineer');
    });

    it('PUT /api/career/topic-progress updates milestone topic progress and recalculates completion percentage', async () => {
      // First get a topic ID from the roadmap
      const getRes = await request(app)
        .get('/api/career/roadmap')
        .set('Cookie', userCookie);

      const topicId = getRes.body.roadmap.weeklyMilestones[0].topics[0].id;
      expect(topicId).toBeDefined();

      const putRes = await request(app)
        .put('/api/career/topic-progress')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({
          topicId,
          status: 'completed'
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.roadmap.summary.completedMilestones).toBeGreaterThanOrEqual(1);
      expect(putRes.body.roadmap.summary.completionPercentage).toBeGreaterThan(0);
    });

    it('PUT /api/career/skill-status allows user to confirm knowledge or set learning status with evidence', async () => {
      const res = await request(app)
        .put('/api/career/skill-status')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({
          skill: 'TypeScript',
          userProficiencyStatus: 'confirmed_known',
          evidenceLink: 'https://github.com/alex/typescript-utility-demo'
        });

      expect(res.status).toBe(200);
      const tsGap = res.body.roadmap.skillGaps.find((g: any) => g.skill === 'TypeScript');
      expect(tsGap).toBeDefined();
      expect(tsGap.userProficiencyStatus).toBe('confirmed_known');
      expect(tsGap.category).toBe('demonstrated');
      expect(tsGap.evidenceLink).toBe('https://github.com/alex/typescript-utility-demo');
    });

    it('PUT /api/career/project-progress tracks practical project completion and repository URL', async () => {
      const res = await request(app)
        .put('/api/career/project-progress')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({
          skill: 'Node.js & Express',
          status: 'completed',
          projectUrl: 'https://github.com/alex/secure-rest-api'
        });

      expect(res.status).toBe(200);
      const nodeGap = res.body.roadmap.skillGaps.find((g: any) => g.skill.includes('Node'));
      expect(nodeGap).toBeDefined();
      expect(nodeGap.practicalProject.status).toBe('completed');
      expect(nodeGap.practicalProject.projectUrl).toBe('https://github.com/alex/secure-rest-api');
    });

    it('POST /api/career/approve-bullet adds approved bullet to active resume and updates ATS score', async () => {
      const res = await request(app)
        .post('/api/career/approve-bullet')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({
          skill: 'TypeScript',
          action: 'approve',
          editedBullet: 'Architected type-safe TypeScript utilities with strict interfaces, cutting runtime defects by 30%.'
        });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('Approved bullet added');
      expect(res.body.updatedResume).toBeDefined();

      // Check that the bullet was added to the active resume
      const expBullets = res.body.updatedResume.experience[0].bullets;
      expect(expBullets).toContain('Architected type-safe TypeScript utilities with strict interfaces, cutting runtime defects by 30%.');

      // Check that ATS score is updated
      expect(res.body.newAtsScore).toBeGreaterThan(0);
    });

    it('DELETE /api/career/roadmap resets the user roadmap', async () => {
      const delRes = await request(app)
        .delete('/api/career/roadmap')
        .set('Cookie', userCookie)
        .set('X-CSRF-Token', csrfToken);

      expect(delRes.status).toBe(200);
      expect(delRes.body.ok).toBe(true);

      const getRes = await request(app)
        .get('/api/career/roadmap')
        .set('Cookie', userCookie);

      expect(getRes.status).toBe(200);
      expect(getRes.body.roadmap).toBeNull();
    });
  });
});
