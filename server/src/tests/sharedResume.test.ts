import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Resume from '../models/Resume.js';
import ResumeAnalysis from '../models/ResumeAnalysis.js';
import { LearningRoadmap } from '../models/LearningRoadmap.js';

describe('Shared Resume Intelligence, Analysis Persistence & Multi-Page Sync', () => {
  const user1Email = `shared_user1_${Date.now()}@example.com`;
  const user2Email = `shared_user2_${Date.now()}@example.com`;

  let authCookie1: string[] = [];
  let csrfToken1 = '';
  let user1Id = '';

  let authCookie2: string[] = [];
  let csrfToken2 = '';
  let user2Id = '';

  let resumeAId = '';
  let resumeBId = '';

  function extractCsrf(cookies: string[]): string {
    const item = cookies.find(c => c.startsWith('resumeiq_csrf='));
    return item ? item.split(';')[0].split('=')[1] : '';
  }

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resumeiq');
    }

    // Register User 1
    const reg1 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Shared Tester One', email: user1Email, password: 'SecurePassword123!' });
    const rawC1 = reg1.headers['set-cookie'] || [];
    authCookie1 = Array.isArray(rawC1) ? rawC1 : [rawC1];
    csrfToken1 = extractCsrf(authCookie1);
    user1Id = reg1.body.user.id;

    // Register User 2
    const reg2 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Shared Tester Two', email: user2Email, password: 'SecurePassword123!' });
    const rawC2 = reg2.headers['set-cookie'] || [];
    authCookie2 = Array.isArray(rawC2) ? rawC2 : [rawC2];
    csrfToken2 = extractCsrf(authCookie2);
    user2Id = reg2.body.user.id;

    // Create Resume A for User 1 (React Frontend focus)
    const resA = await request(app)
      .post('/api/resumes')
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({
        title: 'Frontend React Specialist',
        template: 'modern',
        profile: {
          fullName: 'Tester Frontend',
          headline: 'Senior React & TypeScript Developer',
          email: user1Email,
          location: 'San Francisco, CA'
        },
        summary: 'Expert React developer with 5 years building scalable client applications.',
        skills: ['React', 'TypeScript', 'JavaScript', 'HTML5', 'CSS3', 'Redux', 'Tailwind CSS'],
        experience: [{
          company: 'Web Innovations',
          role: 'React Engineer',
          dates: '2021 – Present',
          location: 'San Francisco',
          bullets: [
            'Architected component system in React and TypeScript serving 100k users.',
            'Optimized client bundle size, reducing page load latency by 40%.'
          ]
        }]
      });
    resumeAId = resA.body.resume._id;

    // Create Resume B for User 1 (Python Backend focus)
    const resB = await request(app)
      .post('/api/resumes')
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({
        title: 'Python Backend Engineer',
        template: 'ats',
        profile: {
          fullName: 'Tester Backend',
          headline: 'Backend Python & Django Specialist',
          email: user1Email,
          location: 'Austin, TX'
        },
        summary: 'Backend engineer specializing in distributed systems, Python, and PostgreSQL.',
        skills: ['Python', 'Django', 'PostgreSQL', 'Docker', 'Redis', 'REST APIs'],
        experience: [{
          company: 'Data Pipelines Inc',
          role: 'Python Developer',
          dates: '2020 – Present',
          location: 'Austin, TX',
          bullets: [
            'Scaled microservices processing 50,000 requests per minute with Redis and Celery.',
            'Engineered PostgreSQL schema migrations, improving query throughput by 55%.'
          ]
        }]
      });
    resumeBId = resB.body.resume._id;
  });

  afterAll(async () => {
    await ResumeAnalysis.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await LearningRoadmap.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await Resume.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await User.deleteMany({ _id: { $in: [user1Id, user2Id] } });
  });

  it('1. User with existing saved resumes gets active resume and list without being forced to create new resume', async () => {
    const res = await request(app)
      .get('/api/resumes')
      .set('Cookie', authCookie1.join('; '));

    expect(res.status).toBe(200);
    expect(res.body.resumes).toHaveLength(2);
    expect(res.body.activeResumeId).toBeDefined();
    // Latest resume created was resumeBId
    expect(res.body.activeResumeId).toBe(resumeBId);
  });

  it('2. Recommended Jobs automatically resolves existing resume and ranks jobs without empty-state prompt', async () => {
    const res = await request(app)
      .get('/api/jobs/recommended')
      .set('Cookie', authCookie1.join('; '));

    expect(res.status).toBe(200);
    expect(res.body.hasResume).toBe(true);
    expect(res.body.totalResumes).toBe(2);
    expect(res.body.resumeId).toBe(resumeBId);
    expect(res.body.resumeTitle).toBe('Python Backend Engineer');
    expect(Array.isArray(res.body.jobs)).toBe(true);
  });

  it('3. Recommended Jobs supports explicit resumeId query param and recalculates matches for that specific resume', async () => {
    // Rank for Resume A (Frontend React)
    const resA = await request(app)
      .get(`/api/jobs/recommended?resumeId=${resumeAId}`)
      .set('Cookie', authCookie1.join('; '));

    expect(resA.status).toBe(200);
    expect(resA.body.resumeId).toBe(resumeAId);
    expect(resA.body.resumeTitle).toBe('Frontend React Specialist');

    // Rank for Resume B (Backend Python)
    const resB = await request(app)
      .get(`/api/jobs/recommended?resumeId=${resumeBId}`)
      .set('Cookie', authCookie1.join('; '));

    expect(resB.status).toBe(200);
    expect(resB.body.resumeId).toBe(resumeBId);
    expect(resB.body.resumeTitle).toBe('Python Backend Engineer');

    // Match rankings and reasons should reflect the specific resume skills
    const frontendMatch = resA.body.jobs.find((j: any) =>
      j.title.toLowerCase().includes('react') || j.description.toLowerCase().includes('react')
    );
    if (frontendMatch) {
      expect(frontendMatch.matchedSkills).toContain('react');
    }
  });

  it('4. Running analysis persists ResumeAnalysis and caches result on subsequent fetches', async () => {
    // 1. Analyze Resume A
    const analyzeRes = await request(app)
      .post(`/api/analyze/resume/${resumeAId}`)
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({ targetRole: 'Frontend Engineer', forceReanalyze: true });

    expect(analyzeRes.status).toBe(200);
    expect(analyzeRes.body.analysis).toBeDefined();
    expect(analyzeRes.body.analysis.score).toBeGreaterThan(0);
    expect(analyzeRes.body.analysis.isStale).toBe(false);
    expect(analyzeRes.body.analysis.categories).toHaveLength(6);
    expect(analyzeRes.body.analysis.skills).toContain('react');

    // 2. Fetch analysis again (should return cached analysis)
    const getRes = await request(app)
      .get(`/api/analyze/resume/${resumeAId}?targetRole=Frontend Engineer`)
      .set('Cookie', authCookie1.join('; '));

    expect(getRes.status).toBe(200);
    expect(getRes.body.analysis._id).toBe(analyzeRes.body.analysis._id);
    expect(getRes.body.analysis.isStale).toBe(false);
  });

  it('5. Editing a resume via PUT /api/resumes/:id invalidates cached analysis and marks isStale true', async () => {
    // Update Resume A
    const updateRes = await request(app)
      .put(`/api/resumes/${resumeAId}`)
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({
        title: 'Frontend React Specialist Updated',
        skills: ['React', 'TypeScript', 'Next.js', 'GraphQL'],
        summary: 'Updated summary with more cloud and GraphQL focus.'
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.resume.title).toBe('Frontend React Specialist Updated');

    // Check that previous analysis is marked stale
    const checkAnalysis = await ResumeAnalysis.findOne({ resumeId: resumeAId });
    expect(checkAnalysis).not.toBeNull();
    expect(checkAnalysis!.isStale).toBe(true);
  });

  it('6. Career Growth Roadmap accepts resumeId and aligns roadmap milestones with target role', async () => {
    const roadmapRes = await request(app)
      .post('/api/career/analyze-gaps')
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({
        resumeId: resumeAId,
        targetRole: 'Full Stack Engineer',
        studyHoursPerWeek: 15,
        experienceLevel: 'intermediate'
      });

    expect(roadmapRes.status).toBe(200);
    expect(roadmapRes.body.roadmap).toBeDefined();
    expect(roadmapRes.body.roadmap.targetRole).toBe('Full Stack Engineer');
    expect(roadmapRes.body.roadmap.weeklyMilestones.length).toBeGreaterThan(0);
  });

  it('7. Strict Cross-User Isolation: User 2 cannot access or analyze User 1 resume', async () => {
    // User 2 attempts to fetch User 1 resume
    const getRes = await request(app)
      .get(`/api/resumes/${resumeAId}`)
      .set('Cookie', authCookie2.join('; '));
    expect(getRes.status).toBe(404);

    // User 2 attempts to analyze User 1 resume
    const analyzeRes = await request(app)
      .post(`/api/analyze/resume/${resumeAId}`)
      .set('Cookie', authCookie2.join('; '))
      .set('X-CSRF-Token', csrfToken2)
      .send({ targetRole: 'Hacker Role' });
    expect(analyzeRes.status).toBe(404);

    // User 2 attempts to get recommendations using User 1 resumeId
    const jobsRes = await request(app)
      .get(`/api/jobs/recommended?resumeId=${resumeAId}`)
      .set('Cookie', authCookie2.join('; '));
    // Since User 2 has no resumes, returns hasResume: false
    expect(jobsRes.body.hasResume).toBe(false);
  });

  it('8. User can update active resume via PUT /api/analyze/active-resume and auth /me reflects it', async () => {
    const putRes = await request(app)
      .put('/api/analyze/active-resume')
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1)
      .send({ resumeId: resumeAId });

    expect(putRes.status).toBe(200);
    expect(putRes.body.ok).toBe(true);
    expect(putRes.body.activeResumeId).toBe(resumeAId);

    // Verify /me returns activeResumeId
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', authCookie1.join('; '));
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.activeResumeId).toBe(resumeAId);
  });

  it('9. Deleting a resume cascades cleanup to ResumeAnalysis and re-assigns active resume', async () => {
    const delRes = await request(app)
      .delete(`/api/resumes/${resumeAId}`)
      .set('Cookie', authCookie1.join('; '))
      .set('X-CSRF-Token', csrfToken1);

    expect(delRes.status).toBe(200);

    // Verify ResumeAnalysis deleted
    const count = await ResumeAnalysis.countDocuments({ resumeId: resumeAId });
    expect(count).toBe(0);

    // Verify User 1 activeResumeId was reassigned to remaining resume (resumeBId)
    const user = await User.findById(user1Id);
    expect(user!.activeResumeId?.toString()).toBe(resumeBId);
  });
});
