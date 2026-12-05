import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Resume from '../models/Resume.js';
import JobPreference from '../models/JobPreference.js';
import SavedJob from '../models/SavedJob.js';

describe('Location-Based Job Recommendations API', () => {
  const userOneEmail = `job_tester_1_${Date.now()}@example.com`;
  const userTwoEmail = `job_tester_2_${Date.now()}@example.com`;

  let authCookie1: string[];
  let csrfToken1: string;
  let user1Id: string;

  let authCookie2: string[];
  let csrfToken2: string;
  let user2Id: string;

  function extractCsrf(cookies: string[]): string {
    const csrfCookie = cookies.find(c => c.startsWith('resumeiq_csrf='));
    return csrfCookie ? csrfCookie.split(';')[0].split('=')[1] : '';
  }

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resumeiq');
    }

    // Register User 1
    const reg1 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Job Hunter One', email: userOneEmail, password: 'SecurePassword123!' });

    const c1 = reg1.headers['set-cookie'] || [];
    authCookie1 = Array.isArray(c1) ? c1 : [c1];
    csrfToken1 = extractCsrf(authCookie1);
    user1Id = reg1.body.user.id;

    // Register User 2 (for authorization checks)
    const reg2 = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Job Hunter Two', email: userTwoEmail, password: 'SecurePassword123!' });

    const c2 = reg2.headers['set-cookie'] || [];
    authCookie2 = Array.isArray(c2) ? c2 : [c2];
    csrfToken2 = extractCsrf(authCookie2);
    user2Id = reg2.body.user.id;

    // Create a rich resume for User 1 with React, Node.js, and Full Stack skills
    await Resume.create({
      userId: user1Id,
      title: 'Senior Full Stack Engineer Resume',
      profile: {
        fullName: 'Job Hunter One',
        headline: 'Senior Full Stack Developer (React & Node)',
        email: userOneEmail,
        location: 'San Francisco, CA'
      },
      skills: ['React', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'Git'],
      experience: [
        {
          company: 'Acme Cloud Corp',
          role: 'Full Stack Engineer',
          dates: '2022 - Present',
          bullets: [
            'Built responsive web applications with React, TypeScript, and Node.js.',
            'Architected MongoDB schemas and implemented secure Express REST APIs.'
          ]
        }
      ]
    });
  });

  afterAll(async () => {
    await User.deleteMany({ email: { $in: [userOneEmail, userTwoEmail] } });
    await Resume.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await JobPreference.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await SavedJob.deleteMany({ userId: { $in: [user1Id, user2Id] } });
  });

  it('GET /api/jobs/search returns real jobs with pagination and deep search links', async () => {
    const res = await request(app)
      .get('/api/jobs/search?role=developer&page=1&limit=5');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.jobs)).toBe(true);
    expect(res.body.jobs.length).toBeGreaterThan(0);
    expect(res.body.total).toBeGreaterThan(0);
    expect(res.body.externalSearchLinks).toBeDefined();
    expect(res.body.externalSearchLinks.length).toBeGreaterThan(0);

    const firstJob = res.body.jobs[0];
    expect(firstJob.id).toBeDefined();
    expect(firstJob.title).toBeDefined();
    expect(firstJob.company).toBeDefined();
    expect(firstJob.url).toBeDefined();
    expect(firstJob.source).toBeDefined();
  }, 15000);

  it('GET /api/jobs/search filters properly by workMode (remote)', async () => {
    const res = await request(app)
      .get('/api/jobs/search?workMode=remote&limit=5');

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.jobs)).toBe(true);
    if (res.body.jobs.length > 0) {
      for (const j of res.body.jobs) {
        expect(j.workMode).toBe('remote');
      }
    }
  }, 15000);

  it('GET /api/jobs/recommended rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/jobs/recommended');
    expect(res.status).toBe(401);
  });

  it('GET /api/jobs/recommended calculates explainable match scores for user with resume', async () => {
    const res = await request(app)
      .get('/api/jobs/recommended')
      .set('Cookie', authCookie1);

    expect(res.status).toBe(200);
    expect(res.body.hasResume).toBe(true);
    expect(res.body.resumeTitle).toBe('Senior Full Stack Engineer Resume');
    expect(Array.isArray(res.body.jobs)).toBe(true);
    expect(res.body.jobs.length).toBeGreaterThan(0);

    const topMatch = res.body.jobs[0];
    expect(topMatch.matchScore).toBeGreaterThanOrEqual(25);
    expect(topMatch.matchScore).toBeLessThanOrEqual(100);
    expect(topMatch.matchReason).toBeDefined();
    expect(typeof topMatch.matchReason).toBe('string');
    expect(Array.isArray(topMatch.matchedSkills)).toBe(true);
    expect(Array.isArray(topMatch.missingSkills)).toBe(true);
  }, 20000);

  it('PUT & GET /api/jobs/preferences stores and retrieves user location preferences', async () => {
    const updateRes = await request(app)
      .put('/api/jobs/preferences')
      .set('Cookie', authCookie1)
      .set('X-CSRF-Token', csrfToken1)
      .send({
        city: 'San Francisco',
        state: 'CA',
        country: 'US',
        radiusMiles: 50,
        workModes: ['remote', 'hybrid'],
        preferredRoles: ['Full Stack Developer', 'Software Engineer'],
        experienceLevel: 'senior',
        geoShared: true
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.preference.city).toBe('San Francisco');
    expect(updateRes.body.preference.radiusMiles).toBe(50);
    expect(updateRes.body.preference.workModes).toContain('remote');

    // Retrieve preferences
    const getRes = await request(app)
      .get('/api/jobs/preferences')
      .set('Cookie', authCookie1);

    expect(getRes.status).toBe(200);
    expect(getRes.body.preference.city).toBe('San Francisco');
    expect(getRes.body.preference.experienceLevel).toBe('senior');
  });

  it('POST & GET /api/jobs/saved bookmarks a job and retrieves saved listings', async () => {
    const jobPayload = {
      jobId: 'remotive_test_12345',
      title: 'Senior TypeScript Engineer',
      company: 'TechFlow Systems',
      location: 'Remote (US)',
      workMode: 'remote',
      salary: '$120,000 - $140,000',
      url: 'https://remotive.com/jobs/test-12345',
      requiredSkills: ['TypeScript', 'React', 'Node.js'],
      matchScore: 92,
      matchReason: 'High skill match in React and TypeScript. Aligns with Remote preference.',
      missingSkills: ['GraphQL'],
      source: 'Remotive'
    };

    const saveRes = await request(app)
      .post('/api/jobs/saved')
      .set('Cookie', authCookie1)
      .set('X-CSRF-Token', csrfToken1)
      .send(jobPayload);

    expect(saveRes.status).toBe(201);
    expect(saveRes.body.savedJob.jobId).toBe('remotive_test_12345');
    expect(saveRes.body.savedJob.salary).toBe('$120,000 - $140,000');

    // Retrieve saved jobs for user 1
    const listRes = await request(app)
      .get('/api/jobs/saved')
      .set('Cookie', authCookie1);

    expect(listRes.status).toBe(200);
    expect(listRes.body.savedJobs.length).toBe(1);
    expect(listRes.body.savedJobs[0].title).toBe('Senior TypeScript Engineer');
  });

  it('Enforces user isolation: User 2 cannot see or delete User 1 saved jobs', async () => {
    // User 2 lists saved jobs: should be empty
    const listRes2 = await request(app)
      .get('/api/jobs/saved')
      .set('Cookie', authCookie2);

    expect(listRes2.status).toBe(200);
    expect(listRes2.body.savedJobs.length).toBe(0);

    // User 2 attempts to delete User 1's bookmarked job
    const delRes2 = await request(app)
      .delete('/api/jobs/saved/remotive_test_12345')
      .set('Cookie', authCookie2)
      .set('X-CSRF-Token', csrfToken2);

    expect(delRes2.status).toBe(404);

    // User 1 successfully deletes own bookmarked job
    const delRes1 = await request(app)
      .delete('/api/jobs/saved/remotive_test_12345')
      .set('Cookie', authCookie1)
      .set('X-CSRF-Token', csrfToken1);

    expect(delRes1.status).toBe(200);

    // Verify list is now empty for User 1
    const checkRes = await request(app)
      .get('/api/jobs/saved')
      .set('Cookie', authCookie1);

    expect(checkRes.body.savedJobs.length).toBe(0);
  });
});
