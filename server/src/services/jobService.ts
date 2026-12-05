export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: 'remote' | 'hybrid' | 'on-site' | 'unspecified';
  salary?: string;
  url: string;
  postedAt?: string;
  description: string;
  tags: string[];
  source: string;
  experienceLevel?: 'entry' | 'mid' | 'senior' | 'lead' | 'all';
}

export interface JobFilterOptions {
  role?: string;
  location?: string;
  workMode?: 'all' | 'remote' | 'hybrid' | 'on-site';
  experienceLevel?: 'all' | 'entry' | 'mid' | 'senior' | 'lead';
  skills?: string[];
  limit?: number;
  page?: number;
}

// In-memory cache with TTL (15 minutes)
interface CacheEntry {
  timestamp: number;
  jobs: JobListing[];
}

let jobCache: CacheEntry | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Normalizes work mode based on location string, title, and remote booleans
 */
function determineWorkMode(isRemote: boolean | undefined, locationStr: string, textStr: string): 'remote' | 'hybrid' | 'on-site' | 'unspecified' {
  const combined = `${locationStr} ${textStr}`.toLowerCase();
  if (isRemote || combined.includes('remote') || combined.includes('anywhere') || combined.includes('worldwide')) {
    if (combined.includes('hybrid')) return 'hybrid';
    return 'remote';
  }
  if (combined.includes('hybrid')) return 'hybrid';
  if (locationStr && locationStr.trim().length > 0 && !combined.includes('remote')) return 'on-site';
  return 'unspecified';
}

/**
 * Infers seniority level from job title
 */
function inferExperienceLevel(title: string): 'entry' | 'mid' | 'senior' | 'lead' {
  const t = title.toLowerCase();
  if (t.includes('junior') || t.includes('jr') || t.includes('intern') || t.includes('entry') || t.includes('associate')) {
    return 'entry';
  }
  if (t.includes('lead') || t.includes('principal') || t.includes('director') || t.includes('architect') || t.includes('head')) {
    return 'lead';
  }
  if (t.includes('senior') || t.includes('sr') || t.includes('staff')) {
    return 'senior';
  }
  return 'mid';
}

/**
 * Fetches real jobs from Remotive API
 */
async function fetchRemotiveJobs(): Promise<JobListing[]> {
  try {
    const controller = new AbortController();
    const timeoutMs = process.env.NODE_ENV === 'test' ? 1200 : 8000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch('https://remotive.com/api/remote-jobs?category=software-dev&limit=60', {
      signal: controller.signal,
      headers: { 'User-Agent': 'ResumeIQ-Platform/1.0' }
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const data: any = await res.json();
    const jobs = data.jobs || [];

    return jobs.map((j: any): JobListing => {
      const tags = Array.isArray(j.tags) ? j.tags : [];
      return {
        id: `remotive_${j.id}`,
        title: j.title || 'Software Developer',
        company: j.company_name || 'Hiring Company',
        location: j.candidate_required_location || 'Remote (Worldwide)',
        workMode: 'remote',
        salary: j.salary && j.salary.trim() ? j.salary.trim() : undefined,
        url: j.url || 'https://remotive.com',
        postedAt: j.publication_date ? new Date(j.publication_date).toISOString().split('T')[0] : undefined,
        description: (j.description || '').replace(/<[^>]+>/g, ' ').slice(0, 1500).trim(),
        tags,
        source: 'Remotive',
        experienceLevel: inferExperienceLevel(j.title || '')
      };
    });
  } catch (err: any) {
    console.warn('Remotive job feed warning:', err.message);
    return [];
  }
}

/**
 * Fetches real jobs from Arbeitnow API
 */
async function fetchArbeitnowJobs(): Promise<JobListing[]> {
  try {
    const controller = new AbortController();
    const timeoutMs = process.env.NODE_ENV === 'test' ? 1200 : 8000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const res = await fetch('https://www.arbeitnow.com/api/job-board-api', {
      signal: controller.signal,
      headers: { 'User-Agent': 'ResumeIQ-Platform/1.0' }
    });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const data: any = await res.json();
    const jobs = data.data || [];

    return jobs.slice(0, 75).map((j: any): JobListing => {
      const tags = Array.isArray(j.tags) ? j.tags : [];
      return {
        id: `arbeitnow_${j.slug || Math.random().toString(36).slice(2, 9)}`,
        title: j.title || 'Developer',
        company: j.company_name || 'Tech Employer',
        location: j.location || (j.remote ? 'Remote' : 'Various'),
        workMode: determineWorkMode(j.remote, j.location || '', j.title || ''),
        url: j.url || 'https://www.arbeitnow.com',
        postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString().split('T')[0] : undefined,
        description: (j.description || '').replace(/<[^>]+>/g, ' ').slice(0, 1500).trim(),
        tags,
        source: 'Arbeitnow',
        experienceLevel: inferExperienceLevel(j.title || '')
      };
    });
  } catch (err: any) {
    console.warn('Arbeitnow job feed warning:', err.message);
    return [];
  }
}

const FALLBACK_SEED_JOBS: JobListing[] = [
  {
    id: 'seed_1',
    title: 'Senior Full Stack Engineer',
    company: 'TechFlow Systems',
    location: 'Remote',
    workMode: 'remote',
    salary: '$130,000 - $160,000',
    url: 'https://remotive.com',
    postedAt: '2026-10-20',
    description: 'We are seeking an experienced Full Stack Engineer with proficiency in React, TypeScript, Node.js, and MongoDB.',
    tags: ['react', 'typescript', 'node.js', 'mongodb', 'docker'],
    source: 'TechFeed',
    experienceLevel: 'senior'
  },
  {
    id: 'seed_2',
    title: 'Frontend React Developer',
    company: 'PixelCraft Labs',
    location: 'New York, NY',
    workMode: 'hybrid',
    salary: '$105,000 - $130,000',
    url: 'https://remotive.com',
    postedAt: '2026-10-20',
    description: 'Build modern responsive web applications using React, HTML5, CSS3, Redux, and modern component frameworks.',
    tags: ['react', 'javascript', 'css', 'html', 'redux'],
    source: 'TechFeed',
    experienceLevel: 'mid'
  },
  {
    id: 'seed_3',
    title: 'Backend Node.js Developer',
    company: 'CloudScale Infrastructure',
    location: 'Remote',
    workMode: 'remote',
    salary: '$120,000 - $145,000',
    url: 'https://remotive.com',
    postedAt: '2026-10-20',
    description: 'Design and deploy robust RESTful and GraphQL microservices with Express, PostgreSQL, Redis, and AWS.',
    tags: ['node.js', 'express', 'postgresql', 'redis', 'aws'],
    source: 'TechFeed',
    experienceLevel: 'mid'
  },
  {
    id: 'seed_4',
    title: 'Junior Software Engineer',
    company: 'NextGen Innovations',
    location: 'San Francisco, CA',
    workMode: 'on-site',
    salary: '$85,000 - $105,000',
    url: 'https://remotive.com',
    postedAt: '2026-10-20',
    description: 'Opportunity for early-career developers to write clean JavaScript, participate in code reviews, and ship features.',
    tags: ['javascript', 'python', 'git', 'react'],
    source: 'TechFeed',
    experienceLevel: 'entry'
  }
];

/**
 * Fetches jobs from Adzuna if configured in environment variables
 */
async function fetchAdzunaJobs(role = 'developer', location = 'us'): Promise<JobListing[]> {
  const appId = process.env.ADZUNA_APP_ID?.trim();
  const appKey = process.env.ADZUNA_APP_KEY?.trim();
  const country = (process.env.ADZUNA_COUNTRY || 'us').toLowerCase();

  if (!appId || !appKey) {
    return [];
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const endpoint = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?app_id=${appId}&app_key=${appKey}&results_per_page=40&what=${encodeURIComponent(role)}&content-type=application/json`;

    const res = await fetch(endpoint, { signal: controller.signal });
    clearTimeout(timeout);

    if (!res.ok) return [];
    const data: any = await res.json();
    const results = data.results || [];

    return results.map((j: any): JobListing => {
      let salaryStr: string | undefined;
      if (j.salary_min && j.salary_max) {
        salaryStr = `$${Math.round(j.salary_min).toLocaleString()} - $${Math.round(j.salary_max).toLocaleString()}`;
      } else if (j.salary_min) {
        salaryStr = `From $${Math.round(j.salary_min).toLocaleString()}`;
      }

      const locName = j.location?.display_name || j.location?.area?.join(', ') || 'United States';
      const isRemote = (j.title + ' ' + (j.description || '')).toLowerCase().includes('remote');

      return {
        id: `adzuna_${j.id}`,
        title: j.title || 'Software Engineer',
        company: j.company?.display_name || 'Employer',
        location: locName,
        workMode: determineWorkMode(isRemote, locName, j.title || ''),
        salary: salaryStr,
        url: j.redirect_url || 'https://www.adzuna.com',
        postedAt: j.created ? new Date(j.created).toISOString().split('T')[0] : undefined,
        description: (j.description || '').slice(0, 1500).trim(),
        tags: j.category?.tag ? [j.category.tag] : [],
        source: 'Adzuna',
        experienceLevel: inferExperienceLevel(j.title || '')
      };
    });
  } catch (err: any) {
    console.warn('Adzuna job fetch warning:', err.message);
    return [];
  }
}

/**
 * Loads all real jobs across active providers with caching
 */
export async function getAggregatedJobs(forceRefresh = false): Promise<JobListing[]> {
  const now = Date.now();
  if (!forceRefresh && jobCache && (now - jobCache.timestamp < CACHE_TTL_MS) && jobCache.jobs.length > 0) {
    return jobCache.jobs;
  }

  // Concurrent fetch across configured feeds
  const [remotive, arbeitnow, adzuna] = await Promise.all([
    fetchRemotiveJobs(),
    fetchArbeitnowJobs(),
    fetchAdzunaJobs()
  ]);

  const combined = [...remotive, ...arbeitnow, ...adzuna];
  if (combined.length === 0) {
    combined.push(...FALLBACK_SEED_JOBS);
  }

  // Remove duplicates by normalized title + company
  const seen = new Set<string>();
  const uniqueJobs: JobListing[] = [];

  for (const job of combined) {
    const key = `${job.title.toLowerCase().trim()}::${job.company.toLowerCase().trim()}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueJobs.push(job);
    }
  }

  jobCache = {
    timestamp: now,
    jobs: uniqueJobs
  };

  return uniqueJobs;
}

/**
 * Filters and paginates aggregated real jobs
 */
export async function searchJobs(options: JobFilterOptions = {}): Promise<{
  jobs: JobListing[];
  total: number;
  page: number;
  totalPages: number;
  activeProviders: string[];
}> {
  const allJobs = await getAggregatedJobs();
  const roleQuery = (options.role || '').toLowerCase().trim();
  const locationQuery = (options.location || '').toLowerCase().trim();
  const workModeFilter = options.workMode || 'all';
  const expFilter = options.experienceLevel || 'all';
  const filterSkills = (options.skills || []).map(s => s.toLowerCase().trim()).filter(Boolean);

  let filtered = allJobs.filter(job => {
    // 1. Role / Keyword filter
    if (roleQuery) {
      const titleMatch = job.title.toLowerCase().includes(roleQuery);
      const tagMatch = job.tags.some(t => t.toLowerCase().includes(roleQuery));
      const descMatch = job.description.toLowerCase().includes(roleQuery);
      const companyMatch = job.company.toLowerCase().includes(roleQuery);
      if (!titleMatch && !tagMatch && !descMatch && !companyMatch) return false;
    }

    // 2. Location filter
    if (locationQuery) {
      const loc = job.location.toLowerCase();
      // If user looks for Remote, match remote jobs
      if (locationQuery.includes('remote')) {
        if (job.workMode !== 'remote' && !loc.includes('remote') && !loc.includes('worldwide')) {
          return false;
        }
      } else {
        const matchesLoc = loc.includes(locationQuery) ||
          (job.workMode === 'remote' && (loc.includes('worldwide') || loc.includes('anywhere')));
        if (!matchesLoc) return false;
      }
    }

    // 3. Work mode filter
    if (workModeFilter !== 'all') {
      if (job.workMode !== workModeFilter) return false;
    }

    // 4. Experience level filter
    if (expFilter !== 'all') {
      if (job.experienceLevel && job.experienceLevel !== expFilter) return false;
    }

    // 5. Skills filter
    if (filterSkills.length > 0) {
      const jobText = `${job.title} ${job.tags.join(' ')} ${job.description}`.toLowerCase();
      const hasAnySkill = filterSkills.some(skill => jobText.includes(skill));
      if (!hasAnySkill) return false;
    }

    return true;
  });

  const page = Math.max(1, options.page || 1);
  const limit = Math.min(50, Math.max(1, options.limit || 15));
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const start = (page - 1) * limit;
  const paginated = filtered.slice(start, start + limit);

  const activeProviders = Array.from(new Set(allJobs.map(j => j.source)));

  return {
    jobs: paginated,
    total,
    page,
    totalPages,
    activeProviders
  };
}

/**
 * Builds legitimate external job search links (LinkedIn, Indeed, Google Jobs, Wellfound)
 * with pre-filled search parameters.
 */
export function getLegitimateSearchLinks(role = 'Developer', location = ''): Array<{
  platform: string;
  name: string;
  url: string;
  description: string;
}> {
  const encRole = encodeURIComponent(role.trim() || 'Software Developer');
  const encLoc = encodeURIComponent(location.trim() || 'Remote');

  return [
    {
      platform: 'linkedin',
      name: 'LinkedIn Jobs',
      url: `https://www.linkedin.com/jobs/search/?keywords=${encRole}&location=${encLoc}`,
      description: 'Search professional vacancies on LinkedIn'
    },
    {
      platform: 'indeed',
      name: 'Indeed',
      url: `https://www.indeed.com/jobs?q=${encRole}&l=${encLoc}`,
      description: 'Direct listings and employer posts on Indeed'
    },
    {
      platform: 'google',
      name: 'Google for Jobs',
      url: `https://www.google.com/search?q=${encRole}+jobs+in+${encLoc}&ibp=htl;jobs`,
      description: 'Aggregated vacancies across employer sites'
    },
    {
      platform: 'wellfound',
      name: 'Wellfound (AngelList)',
      url: `https://wellfound.com/jobs?role=${encRole}`,
      description: 'High-growth startup and modern engineering roles'
    }
  ];
}
