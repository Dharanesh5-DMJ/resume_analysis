import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Sparkles,
  LayoutDashboard,
  SearchCheck,
  Plus,
  Download,
  Trash2,
  Upload,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  WandSparkles,
  ChevronUp,
  ChevronDown,
  Printer,
  FileDown,
  Cloud,
  ExternalLink,
  Briefcase,
  GraduationCap,
  Code2,
  User as UserIcon,
  Globe,
  ShieldCheck,
  FileJson,
  Lock,
  Eye,
  EyeOff,
  Bookmark,
  BookmarkCheck,
  MapPin,
  SlidersHorizontal,
  Filter,
  DollarSign,
  Navigation,
  RefreshCw,
  Clock,
  Building2,
  Compass,
  CheckSquare,
  Square,
  BookOpen,
  Award,
  TrendingUp,
  HelpCircle,
  Send,
  Edit3,
  Target,
  Check
} from 'lucide-react';
import { API_BASE, api, json, setCsrfToken } from './api';

type User = { id: string; name: string; email: string };

export type JobItem = {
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
  experienceLevel?: string;
  matchScore?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  matchReason?: string;
  improvementTip?: string;
  targetNow?: boolean;
  skillsToUnlock?: string[];
  recommendedNextStep?: string;
};

export type JobPreferenceData = {
  city: string;
  state: string;
  country: string;
  radiusMiles: number;
  workModes: ('remote' | 'hybrid' | 'on-site')[];
  preferredRoles: string[];
  experienceLevel: 'all' | 'entry' | 'mid' | 'senior' | 'lead';
  geoShared: boolean;
};

export type SkillCategory = 'demonstrated' | 'missing' | 'strengthen' | 'optional';
export type UserProficiency = 'unconfirmed' | 'confirmed_known' | 'learning' | 'want_to_learn';

export interface SkillGapItem {
  skill: string;
  category: SkillCategory;
  userProficiencyStatus: UserProficiency;
  importance: 'essential' | 'beneficial';
  targetProficiency: 'beginner' | 'intermediate' | 'advanced';
  whyItMatters: string;
  jobContext: string;
  evidenceGap: string;
  evidenceLink?: string;
  confirmedAt?: string;
  learningPath: {
    objectives: string[];
    resources: Array<{ title: string; url: string; platform: string; isFree: boolean; type: string }>;
    handsOnTasks: string[];
    estimatedHours: number;
    checklist: Array<{ id: string; item: string; completed: boolean }>;
    assessment: Array<{ question: string; options: string[]; answerIndex: number; explanation: string }>;
  };
  practicalProject: {
    title: string;
    objective: string;
    acceptanceCriteria: string[];
    suggestedTechnologies: string[];
    steps: string[];
    testingDeploymentTips: string[];
    githubGuidance: string;
    status: 'not_started' | 'in_progress' | 'completed';
    projectUrl?: string;
  };
  suggestedBullet: {
    bullet: string;
    explanation: string;
    status: 'pending' | 'approved' | 'rejected' | 'applied';
    appliedAt?: string;
  };
}

export interface WeeklyMilestoneItem {
  weekNumber: number;
  theme: string;
  topics: Array<{
    id: string;
    title: string;
    description: string;
    status: 'not_started' | 'in_progress' | 'completed';
  }>;
  practicalMilestone: string;
  estimatedHours: number;
}

export interface LearningRoadmapData {
  _id?: string;
  userId: string;
  resumeId?: string;
  targetRole: string;
  targetJobTitle?: string;
  targetJobDescription?: string;
  studyHoursPerWeek: number;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  currentAtsScore: number;
  skillGaps: SkillGapItem[];
  weeklyMilestones: WeeklyMilestoneItem[];
  summary: {
    totalMilestones: number;
    completedMilestones: number;
    completionPercentage: number;
    confirmedSkillsCount: number;
    projectsCompletedCount: number;
    pendingBulletsCount: number;
  };
}

export type ExperienceItem = {
  company: string;
  role: string;
  dates: string;
  location?: string;
  bullets: string[];
};

export type EducationItem = {
  school: string;
  degree: string;
  dates: string;
  location?: string;
  details?: string;
};

export type ProjectItem = {
  name: string;
  role?: string;
  link?: string;
  dates?: string;
  description?: string;
  bullets?: string[];
};

export type ResumeProfile = {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  website?: string;
};

export type ResumeTemplate = 'ats' | 'modern' | 'minimal' | 'executive' | 'tech';

export type Resume = {
  _id: string;
  title: string;
  template: ResumeTemplate;
  profile: ResumeProfile;
  summary: string;
  skills: string[];
  education: Array<string | EducationItem>;
  experience: ExperienceItem[];
  projects: Array<string | ProjectItem>;
  source?: 'builder' | 'upload';
  rawText?: string;
  atsScore?: number;
  contentHash?: string;
  createdAt?: string;
  updatedAt?: string;
};

const SUGGESTED_SKILLS = [
  'React', 'TypeScript', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL',
  'JavaScript', 'Python', 'Docker', 'AWS', 'REST APIs', 'GraphQL',
  'Tailwind CSS', 'Git', 'CI/CD', 'Agile', 'System Design'
];

function normalizeEducation(item: string | EducationItem): EducationItem {
  if (typeof item === 'string') {
    const parts = item.split(/[·—–-]/).map(s => s.trim()).filter(Boolean);
    return {
      degree: parts[0] || item,
      school: parts[1] || '',
      dates: parts[2] || '',
      location: '',
      details: parts.slice(3).join(' · ')
    };
  }
  return {
    school: item.school || '',
    degree: item.degree || '',
    dates: item.dates || '',
    location: item.location || '',
    details: item.details || ''
  };
}

function normalizeProject(item: string | ProjectItem): ProjectItem {
  if (typeof item === 'string') {
    const parts = item.split(/[—–-]/).map(s => s.trim()).filter(Boolean);
    return {
      name: parts[0] || item,
      description: parts.slice(1).join(' — '),
      role: '',
      link: '',
      dates: '',
      bullets: []
    };
  }
  return {
    name: item.name || '',
    role: item.role || '',
    link: item.link || '',
    dates: item.dates || '',
    description: item.description || '',
    bullets: item.bullets || []
  };
}

const blankResume = (): Partial<Resume> => ({
  title: 'My Professional Resume',
  template: 'ats',
  profile: {
    fullName: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    website: ''
  },
  summary: '',
  skills: ['React', 'TypeScript', 'Node.js'],
  education: [
    {
      school: 'University Name',
      degree: 'B.S. in Computer Science',
      dates: '2019 – 2023',
      location: 'City, State',
      details: 'Dean’s Honor List'
    }
  ],
  experience: [
    {
      company: 'Innovate Tech Labs',
      role: 'Full Stack Software Engineer',
      dates: '2023 – Present',
      location: 'San Francisco, CA',
      bullets: [
        'Built full-stack React and Express web applications serving 50,000+ monthly active users.',
        'Optimized MongoDB queries and caching strategies, reducing latency by 35%.'
      ]
    }
  ],
  projects: [
    {
      name: 'ResumeIQ Cloud',
      role: 'Creator & Lead Developer',
      link: 'https://github.com/example/resumeiq',
      dates: '2024',
      description: 'AI-assisted resume optimizer with automated ATS rubric checking.',
      bullets: ['Implemented end-to-end PDF/DOCX parsing and real-time template switching.']
    }
  ]
});

function JobCard({
  job,
  isSaved,
  onToggleSave,
  isExpanded,
  onToggleExpand,
  onLearnSkills
}: {
  job: JobItem;
  isSaved: boolean;
  onToggleSave: () => void;
  isExpanded?: boolean;
  onToggleExpand?: () => void;
  onLearnSkills?: () => void;
}) {
  const matchClass = (job.matchScore || 0) >= 80 ? 'high' : (job.matchScore || 0) >= 60 ? 'mid' : 'low';

  return (
    <article className="job-card">
      <div className="job-card-top">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="job-company-row">
            <Building2 size={13} />
            <span>{job.company}</span>
          </div>
          <h3 className="job-card-title">{job.title}</h3>
        </div>
        <button
          type="button"
          className={`job-bookmark-btn ${isSaved ? 'saved' : ''}`}
          onClick={onToggleSave}
          title={isSaved ? 'Remove bookmark' : 'Bookmark job'}
          aria-label={isSaved ? 'Remove from saved jobs' : 'Save job to bookmarks'}
        >
          {isSaved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
        </button>
      </div>

      <div className="job-meta-badges">
        <span className={`job-badge ${job.workMode || 'on-site'}`}>
          {job.workMode === 'remote' ? '🌐 Remote' : job.workMode === 'hybrid' ? '🏢 Hybrid' : '📍 On-site'}
        </span>
        <span className="job-badge location">
          <MapPin size={11} /> {job.location || 'Worldwide'}
        </span>
        {job.salary && (
          <span className="job-badge salary">
            <DollarSign size={11} /> {job.salary}
          </span>
        )}
        {job.experienceLevel && job.experienceLevel !== 'all' && (
          <span className="job-badge exp">
            {job.experienceLevel.toUpperCase()}
          </span>
        )}
      </div>

      {/* AI Match Explanation Box */}
      {job.matchScore !== undefined && job.matchScore !== null && (
        <div className="job-match-box">
          <div className="job-match-header">
            <span className={`match-score-badge ${matchClass}`}>
              <Sparkles size={12} /> {job.matchScore}% Match
            </span>
            {onToggleExpand && (
              <button
                type="button"
                className="text-action"
                style={{ fontSize: 10.5 }}
                onClick={onToggleExpand}
              >
                {isExpanded ? 'Less details' : 'Why it matches'}
              </button>
            )}
          </div>

          <p className="match-reason-text">{job.matchReason}</p>

          {isExpanded && (
            <>
              {job.matchedSkills && job.matchedSkills.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, color: '#047857', fontWeight: 700, display: 'block', marginBottom: 2 }}>
                    ✓ MATCHED SKILLS:
                  </span>
                  <div className="skills-diff-row">
                    {job.matchedSkills.map((s, idx) => (
                      <span key={idx} className="matched-skill-pill">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {job.missingSkills && job.missingSkills.length > 0 && (
                <div>
                  <span style={{ fontSize: 10, color: '#b45309', fontWeight: 700, display: 'block', marginBottom: 2 }}>
                    ⚠️ SKILL GAP OPPORTUNITIES:
                  </span>
                  <div className="skills-diff-row">
                    {job.missingSkills.map((s, idx) => (
                      <span key={idx} className="missing-skill-pill">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {job.improvementTip && (
                <p className="job-improvement-tip">
                  💡 <strong>Resume Tip:</strong> {job.improvementTip}
                </p>
              )}

              {onLearnSkills && (
                <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px dashed #e2e8f0' }}>
                  <button
                    type="button"
                    className="text-action"
                    style={{ fontSize: 11, fontWeight: 700, color: '#6d5dfc', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={onLearnSkills}
                  >
                    <GraduationCap size={14} /> Learn Missing Skills for This Role →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {job.description && (
        <p className="job-card-description">{job.description}</p>
      )}

      <div className="job-card-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="job-source-tag">
            <CheckCircle2 size={12} style={{ color: '#10b981' }} /> {job.source}
          </span>
          {job.postedAt && (
            <span style={{ color: '#94a3b8' }}>· {job.postedAt}</span>
          )}
        </div>

        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="job-apply-link"
        >
          View Job <ExternalLink size={13} />
        </a>
      </div>
    </article>
  );
}

function SharedResumeBar({
  resumes,
  currentId,
  onSwitchResume,
  onUploadClick,
  onNewResume,
  onAnalyze,
  onImproveInBuilder,
  onDeleteResume,
  currentView,
  onNavigateView,
  isAnalyzing,
  isAnalysisStale
}: {
  resumes: Resume[];
  currentId: string | null;
  onSwitchResume: (id: string) => void;
  onUploadClick: () => void;
  onNewResume: () => void;
  onAnalyze: () => void;
  onImproveInBuilder: () => void;
  onDeleteResume?: (id: string) => void;
  currentView: 'analyzer' | 'jobs' | 'career';
  onNavigateView: (view: 'analyzer' | 'jobs' | 'career') => void;
  isAnalyzing?: boolean;
  isAnalysisStale?: boolean;
}) {
  const active = resumes.find(r => r._id === currentId) || resumes[0] || null;
  const atsScore = active?.atsScore;
  const scoreClass = (atsScore || 0) >= 75 ? 'high' : (atsScore || 0) >= 50 ? 'mid' : 'low';

  return (
    <div className="shared-resume-bar-wrapper">
      {/* Tri-View Navigation Switcher */}
      <div className="connected-views-nav" role="tablist" aria-label="Resume Intelligence Views">
        <button
          type="button"
          role="tab"
          aria-selected={currentView === 'analyzer'}
          className={`connected-view-pill ${currentView === 'analyzer' ? 'active' : ''}`}
          onClick={() => onNavigateView('analyzer')}
        >
          <SearchCheck size={14} /> Resume Analyzer
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentView === 'jobs'}
          className={`connected-view-pill ${currentView === 'jobs' ? 'active' : ''}`}
          onClick={() => onNavigateView('jobs')}
        >
          <Briefcase size={14} /> Recommended Jobs
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={currentView === 'career'}
          className={`connected-view-pill ${currentView === 'career' ? 'active' : ''}`}
          onClick={() => onNavigateView('career')}
        >
          <GraduationCap size={14} /> Career Growth
        </button>
      </div>

      <div className="shared-resume-bar">
        <div className="shared-resume-left">
          <div className="shared-resume-label-group">
            <span className="shared-resume-tag">
              <FileText size={12} /> Active Resume
            </span>
            {resumes.length > 0 ? (
              <select
                className="shared-resume-dropdown"
                value={active?._id || ''}
                onChange={e => onSwitchResume(e.target.value)}
                aria-label="Select active resume"
              >
                {resumes.map(r => (
                  <option key={r._id} value={r._id}>
                    {r.title} · {r.source === 'upload' ? 'Uploaded' : 'Builder'}
                  </option>
                ))}
              </select>
            ) : (
              <span style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8' }}>
                No resumes yet
              </span>
            )}
          </div>

          {active && (
            <div className="shared-resume-meta">
              {atsScore !== undefined && atsScore !== null ? (
                <span className={`shared-ats-badge ${scoreClass}`} title="Latest ATS Rubric Score">
                  <Target size={12} /> {atsScore}/100 ATS Score
                </span>
              ) : (
                <span className="shared-ats-badge mid" title="Not analyzed yet">
                  <Clock size={12} /> Not Analyzed
                </span>
              )}

              {isAnalysisStale && (
                <span className="shared-stale-badge" title="Resume modified since last analysis">
                  <AlertCircle size={11} /> Re-Analysis Recommended
                </span>
              )}

              <span style={{ color: '#cbd5e1' }}>•</span>
              <span style={{ fontSize: 11, color: '#64748b' }}>
                Updated {new Date(active.updatedAt || Date.now()).toLocaleDateString()}
              </span>
            </div>
          )}
        </div>

        <div className="shared-resume-actions">
          <button
            type="button"
            className="shared-action-btn"
            onClick={onUploadClick}
            title="Upload a new PDF, DOCX, or scanned resume"
          >
            <Upload size={13} /> Upload Resume
          </button>

          <button
            type="button"
            className="shared-action-btn"
            onClick={onNewResume}
            title="Create a new resume in Resume Builder"
          >
            <Plus size={13} /> New in Builder
          </button>

          {active && (
            <>
              <button
                type="button"
                className="shared-action-btn primary"
                onClick={onAnalyze}
                disabled={isAnalyzing}
                title="Run or refresh ATS analysis for this resume"
              >
                <RefreshCw size={13} className={isAnalyzing ? 'spin-slow' : ''} />
                {isAnalyzing ? 'Analyzing…' : isAnalysisStale ? 'Re-Analyze Resume' : 'Analyze Resume'}
              </button>

              <button
                type="button"
                className="shared-action-btn"
                onClick={onImproveInBuilder}
                title="Edit this resume in Resume Builder"
              >
                <Edit3 size={13} /> Improve Resume
              </button>

              {onDeleteResume && (
                <button
                  type="button"
                  className="shared-action-btn danger"
                  onClick={() => onDeleteResume(active._id)}
                  title="Delete this resume permanently"
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [auth, setAuth] = useState({ name: '', email: '', password: '' });
  const [authError, setAuthError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [current, setCurrent] = useState<Partial<Resume> | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [view, setView] = useState<'dashboard' | 'builder' | 'analyzer' | 'jobs' | 'career'>('dashboard');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [analysis, setAnalysis] = useState<any>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const hiddenFileInputRef = React.useRef<HTMLInputElement>(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [suggestions, setSuggestions] = useState<any>(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [newSkillInput, setNewSkillInput] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [copiedRewriteIdx, setCopiedRewriteIdx] = useState<number | null>(null);
  const [activeRewrite, setActiveRewrite] = useState<{
    expIdx: number;
    bulletIdx: number;
    rewrite: any;
  } | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [lastExportedFile, setLastExportedFile] = useState<string>('');
  const [deleteConfirmStep, setDeleteConfirmStep] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // Job Recommendations & Location Preferences state
  const [jobsTab, setJobsTab] = useState<'recommended' | 'search' | 'saved'>('recommended');
  const [recommendedJobs, setRecommendedJobs] = useState<JobItem[]>([]);
  const [searchResults, setSearchResults] = useState<JobItem[]>([]);
  const [savedJobs, setSavedJobs] = useState<JobItem[]>([]);
  const [externalSearchLinks, setExternalSearchLinks] = useState<any[]>([]);
  const [jobPreference, setJobPreference] = useState<JobPreferenceData>({
    city: '',
    state: '',
    country: '',
    radiusMiles: 25,
    workModes: ['remote', 'hybrid', 'on-site'],
    preferredRoles: [],
    experienceLevel: 'all',
    geoShared: false
  });
  const [jobPrefModalOpen, setJobPrefModalOpen] = useState(false);
  const [geoLocating, setGeoLocating] = useState(false);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [jobLocationQuery, setJobLocationQuery] = useState('');
  const [jobWorkModeFilter, setJobWorkModeFilter] = useState<'all' | 'remote' | 'hybrid' | 'on-site'>('all');
  const [jobExpFilter, setJobExpFilter] = useState<'all' | 'entry' | 'mid' | 'senior' | 'lead'>('all');
  const [activeResumeTitleForJobs, setActiveResumeTitleForJobs] = useState<string | null>(null);
  const [expandedJobMatchId, setExpandedJobMatchId] = useState<string | null>(null);

  // Career Growth & Skill Gap Analyzer state
  const [careerSubTab, setCareerSubTab] = useState<'dashboard' | 'matrix' | 'roadmap' | 'projects'>('dashboard');
  const [matrixFilter, setMatrixFilter] = useState<'all' | 'missing' | 'strengthen' | 'demonstrated' | 'optional'>('all');
  const [roadmap, setRoadmap] = useState<LearningRoadmapData | null>(null);
  const [careerLoading, setCareerLoading] = useState(false);
  const [targetRoleInput, setTargetRoleInput] = useState('Full Stack Developer');
  const [studyHoursInput, setStudyHoursInput] = useState(10);
  const [experienceLevelInput, setExperienceLevelInput] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [targetJobDescInput, setTargetJobDescInput] = useState('');
  const [editingBulletSkill, setEditingBulletSkill] = useState<string | null>(null);
  const [editedBulletText, setEditedBulletText] = useState('');
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, number>>({});
  const [skillEvidenceLinkInputs, setSkillEvidenceLinkInputs] = useState<Record<string, string>>({});
  const [projectUrlInputs, setProjectUrlInputs] = useState<Record<string, string>>({});

  const loadCareerRoadmap = async (forResumeId?: string | null) => {
    try {
      setCareerLoading(true);
      const targetId = forResumeId !== undefined ? forResumeId : currentId;
      if (!targetId) {
        setRoadmap(null);
        return;
      }
      const url = `/career/roadmap?resumeId=${encodeURIComponent(targetId)}`;
      const res = await api<{ roadmap: LearningRoadmapData | null }>(url);
      if (res.roadmap) {
        setRoadmap(res.roadmap);
        setTargetRoleInput(res.roadmap.targetRole || 'Full Stack Developer');
        setStudyHoursInput(res.roadmap.studyHoursPerWeek || 10);
        setExperienceLevelInput(res.roadmap.experienceLevel || 'intermediate');
      } else {
        setRoadmap(null);
      }
    } catch (err: any) {
      console.warn('Could not load career roadmap:', err);
      setRoadmap(null);
    } finally {
      setCareerLoading(false);
    }
  };

  const generateCareerRoadmap = async (customRole?: string, customJobDesc?: string, customResumeId?: string) => {
    setBusy(true);
    setCareerLoading(true);
    try {
      const role = customRole || targetRoleInput || 'Full Stack Developer';
      const jobDesc = customJobDesc || targetJobDescInput || '';
      const targetResumeId = customResumeId || currentId || (resumes[0]?._id);
      const res = await api<{ roadmap: LearningRoadmapData }>('/career/analyze-gaps', json('POST', {
        resumeId: targetResumeId,
        targetRole: role,
        targetJobDescription: jobDesc,
        studyHoursPerWeek: studyHoursInput,
        experienceLevel: experienceLevelInput
      }));
      setRoadmap(res.roadmap);
      message(`Learning roadmap generated for "${role}". ATS Score: ${res.roadmap.currentAtsScore}/100.`);
    } catch (err: any) {
      message(err.message || 'Failed to generate career roadmap.');
    } finally {
      setBusy(false);
      setCareerLoading(false);
    }
  };

  const updateTopicProgress = async (topicId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'completed' ? 'not_started' : currentStatus === 'not_started' ? 'in_progress' : 'completed';
    try {
      const res = await api<{ roadmap: LearningRoadmapData }>('/career/topic-progress', json('PUT', {
        topicId,
        status: nextStatus
      }));
      setRoadmap(res.roadmap);
    } catch (err: any) {
      message(err.message || 'Failed to update topic progress.');
    }
  };

  const updateSkillStatus = async (skill: string, userProficiencyStatus: UserProficiency, evidenceLink?: string) => {
    try {
      const res = await api<{ roadmap: LearningRoadmapData }>('/career/skill-status', json('PUT', {
        skill,
        userProficiencyStatus,
        evidenceLink: evidenceLink ?? skillEvidenceLinkInputs[skill]
      }));
      setRoadmap(res.roadmap);
      message(`Proficiency confirmed for "${skill}".`);
    } catch (err: any) {
      message(err.message || 'Failed to update skill status.');
    }
  };

  const updateProjectProgress = async (skill: string, status: string, projectUrl?: string) => {
    try {
      const res = await api<{ roadmap: LearningRoadmapData }>('/career/project-progress', json('PUT', {
        skill,
        status,
        projectUrl: projectUrl ?? projectUrlInputs[skill]
      }));
      setRoadmap(res.roadmap);
      message(`Project status updated for "${skill}".`);
    } catch (err: any) {
      message(err.message || 'Failed to update project progress.');
    }
  };

  const approveResumeBullet = async (skill: string, action: 'approve' | 'reject', editedBullet?: string) => {
    setBusy(true);
    try {
      const res = await api<{ roadmap: LearningRoadmapData; updatedResume?: Resume; newAtsScore?: number; message?: string }>('/career/approve-bullet', json('POST', {
        skill,
        action,
        editedBullet,
        resumeId: currentId || (resumes[0]?._id)
      }));
      setRoadmap(res.roadmap);
      if (res.updatedResume) {
        setResumes(prev => prev.map(r => r._id === res.updatedResume!._id ? res.updatedResume! : r));
        if (current && current._id === res.updatedResume._id) {
          setCurrent(res.updatedResume);
        }
      }
      setEditingBulletSkill(null);
      message(res.message || 'Bullet approved and added to active resume!');
    } catch (err: any) {
      message(err.message || 'Failed to approve bullet.');
    } finally {
      setBusy(false);
    }
  };

  const deleteCareerRoadmap = async () => {
    if (!confirm('Are you sure you want to reset your career roadmap and skill gap analysis?')) return;
    setBusy(true);
    try {
      await api('/career/roadmap', json('DELETE', {}));
      setRoadmap(null);
      message('Career roadmap has been reset.');
    } catch (err: any) {
      message(err.message || 'Failed to delete roadmap.');
    } finally {
      setBusy(false);
    }
  };

  async function triggerAiBulletRewrite(expIdx: number, bulletIdx: number, bullet: string, role?: string) {
    if (!bullet.trim()) return;
    setBusy(true);
    try {
      const data = await api<{ rewrite: any }>('/analyze/ai-rewrite', json('POST', {
        bullet,
        targetRole: role || '',
        jobDescription
      }));
      setActiveRewrite({ expIdx, bulletIdx, rewrite: data.rewrite });
      message('AI suggested rewrite generated. Review and approve to apply.');
    } catch (err: any) {
      message(err.message || 'AI rewrite unavailable.');
    } finally {
      setBusy(false);
    }
  }

  const loadResumes = async (preferredId?: string, syncBuilder = true) => {
    try {
      const data = await api<{ resumes: Resume[]; activeResumeId?: string | null }>('/resumes');
      const list = data.resumes || [];
      setResumes(list);
      const chosenId = preferredId || (currentId && list.some(r => r._id === currentId) ? currentId : null) || data.activeResumeId || (list[0]?._id ? list[0]._id : null);
      if (chosenId && list.length > 0) {
        const found = list.find(r => r._id === chosenId) || list[0] || null;
        if (found) {
          setCurrentId(found._id);
          if (syncBuilder) {
            // Keep Resume Builder purely manual: never auto-fill or load uploaded resumes into builder
            if (found.source === 'builder') {
              setCurrent(found);
            } else {
              const builderResume = list.find(r => r.source === 'builder');
              if (builderResume) {
                setCurrent(builderResume);
              } else {
                setCurrent(blankResume());
              }
            }
          }
          setActiveResumeTitleForJobs(found.title);
          if (found.rawText || found.summary) {
            setResumeText(found.rawText || found.summary || '');
          }
        }
      } else {
        setCurrentId(null);
        if (syncBuilder) {
          setCurrent(blankResume());
        }
        setActiveResumeTitleForJobs('');
        setResumeText('');
        setAnalysis(null);
        setSuggestions(null);
      }
      return list;
    } catch (err: any) {
      console.error('Failed to load resumes:', err);
      return [];
    }
  };

  const loadResumeAnalysis = async (resumeId?: string, force = false, targetRole?: string, jobDesc?: string) => {
    const targetId = resumeId || currentId;
    if (!targetId) return;
    setAnalysisLoading(true);
    try {
      const query = new URLSearchParams();
      if (targetRole) query.set('targetRole', targetRole);
      if (jobDesc) query.set('jobDescription', jobDesc);
      if (force) query.set('force', 'true');
      const queryString = query.toString() ? `?${query.toString()}` : '';

      const res = await api<{ resume: Resume; analysis: any }>(`/analyze/resume/${targetId}${queryString}`);
      if (res.analysis) {
        setAnalysis(res.analysis);
        if (res.resume) {
          setResumes(prev => prev.map(r => r._id === res.resume._id ? { ...r, ...res.resume } : r));
          if (currentId === res.resume._id) {
            setCurrent(res.resume);
          }
        }
      }
    } catch (err: any) {
      console.warn('Could not load resume analysis:', err);
    } finally {
      setAnalysisLoading(false);
    }
  };

  const switchActiveResume = async (newId: string) => {
    setCurrentId(newId);
    const found = resumes.find(r => r._id === newId);
    if (found) {
      if (view === 'builder') {
        setCurrent(found);
      }
      setActiveResumeTitleForJobs(found.title);
      if (found.rawText || found.summary) {
        setResumeText(found.rawText || found.summary || '');
      }
    }
    // Persist active selection to server
    api('/analyze/active-resume', json('PUT', { resumeId: newId })).catch(() => {});
    // Refresh connected data for this resume
    loadResumeAnalysis(newId);
    loadRecommendedJobs(newId);
    loadCareerRoadmap(newId);
  };

  const navigateToJobs = (withResumeId?: string) => {
    const targetId = withResumeId || currentId;
    if (targetId && targetId !== currentId) {
      switchActiveResume(targetId);
    } else {
      loadRecommendedJobs(targetId || undefined);
    }
    setView('jobs');
  };

  const navigateToCareer = (withResumeId?: string, targetRole?: string, targetJobDesc?: string) => {
    const targetId = withResumeId || currentId;
    if (targetId && targetId !== currentId) {
      switchActiveResume(targetId);
    }
    if (targetRole) {
      setTargetRoleInput(targetRole);
    }
    if (targetJobDesc) {
      setTargetJobDescInput(targetJobDesc);
    }
    setView('career');
    if (targetRole || targetJobDesc) {
      generateCareerRoadmap(targetRole, targetJobDesc, targetId || undefined);
    } else {
      loadCareerRoadmap(targetId || undefined);
    }
  };

  const navigateToBuilder = (withResumeId?: string) => {
    const targetId = withResumeId || currentId;
    if (targetId) {
      const found = resumes.find(r => r._id === targetId);
      if (found) {
        setCurrentId(targetId);
        setCurrent(found);
      }
    } else if (!current) {
      newResume();
    }
    setView('builder');
  };

  const loadJobPreferences = async () => {
    try {
      const data = await api<{ preference: JobPreferenceData }>('/jobs/preferences');
      if (data?.preference) {
        setJobPreference(data.preference);
      }
    } catch (err) {
      console.warn('Could not load job preferences:', err);
    }
  };

  const loadRecommendedJobs = async (forResumeId?: string | null) => {
    setJobsLoading(true);
    try {
      const resId = forResumeId !== undefined ? forResumeId : currentId;
      const url = resId ? `/jobs/recommended?resumeId=${encodeURIComponent(resId)}` : '/jobs/recommended';
      const data = await api<{
        hasResume: boolean;
        totalResumes?: number;
        resumeId?: string | null;
        resumeTitle: string | null;
        atsScore?: number | null;
        isAnalysisStale?: boolean;
        jobs: JobItem[];
        preference: JobPreferenceData | null;
        externalSearchLinks: any[];
      }>(url);

      setRecommendedJobs(data.jobs || []);
      setActiveResumeTitleForJobs(data.resumeTitle || '');
      if (data.resumeId) {
        setCurrentId(data.resumeId);
        if (view === 'builder') {
          const match = resumes.find(r => r._id === data.resumeId);
          if (match) setCurrent(match);
        }
      } else if (forResumeId === null) {
        setCurrentId(null);
      }
      if (data.preference) setJobPreference(data.preference);
      if (data.externalSearchLinks) setExternalSearchLinks(data.externalSearchLinks);
    } catch (err: any) {
      console.warn('Could not load recommended jobs:', err);
    } finally {
      setJobsLoading(false);
    }
  };

  const loadSavedJobs = async () => {
    try {
      const data = await api<{ savedJobs: any[] }>('/jobs/saved');
      setSavedJobs((data.savedJobs || []).map((sj: any) => ({
        id: sj.jobId || sj._id,
        title: sj.title,
        company: sj.company,
        location: sj.location,
        workMode: sj.workMode,
        salary: sj.salary,
        url: sj.url,
        postedAt: sj.postedAt,
        description: sj.description,
        tags: sj.requiredSkills || [],
        source: sj.source,
        matchScore: sj.matchScore,
        matchReason: sj.matchReason,
        matchedSkills: sj.requiredSkills || [],
        missingSkills: sj.missingSkills || []
      })));
    } catch (err) {
      console.warn('Could not load saved jobs:', err);
    }
  };

  const executeJobSearch = async () => {
    setJobsLoading(true);
    try {
      const params = new URLSearchParams();
      if (jobSearchQuery.trim()) params.append('role', jobSearchQuery.trim());
      if (jobLocationQuery.trim()) params.append('location', jobLocationQuery.trim());
      if (jobWorkModeFilter !== 'all') params.append('workMode', jobWorkModeFilter);
      if (jobExpFilter !== 'all') params.append('experienceLevel', jobExpFilter);

      const data = await api<{
        jobs: JobItem[];
        externalSearchLinks: any[];
      }>(`/jobs/search?${params.toString()}`);

      setSearchResults(data.jobs || []);
      if (data.externalSearchLinks) setExternalSearchLinks(data.externalSearchLinks);
    } catch (err: any) {
      message(err.message || 'Job search failed.');
    } finally {
      setJobsLoading(false);
    }
  };

  const toggleSaveJob = async (job: JobItem) => {
    const isSaved = savedJobs.some(sj => sj.id === job.id);
    try {
      if (isSaved) {
        await api(`/jobs/saved/${job.id}`, { method: 'DELETE' });
        setSavedJobs(prev => prev.filter(sj => sj.id !== job.id));
        message(`Removed "${job.title}" from saved jobs.`);
      } else {
        await api('/jobs/saved', json('POST', {
          jobId: job.id,
          title: job.title,
          company: job.company,
          location: job.location,
          workMode: job.workMode,
          salary: job.salary,
          url: job.url,
          postedAt: job.postedAt,
          description: job.description,
          requiredSkills: job.tags || [],
          matchScore: job.matchScore || 0,
          matchReason: job.matchReason || '',
          missingSkills: job.missingSkills || [],
          source: job.source || 'JobFeed'
        }));
        setSavedJobs(prev => [job, ...prev]);
        message(`Saved "${job.title}" to your bookmarks.`);
      }
    } catch (err: any) {
      message(err.message || 'Failed to update saved job.');
    }
  };

  const saveLocationPreferences = async (newPref: JobPreferenceData) => {
    setBusy(true);
    try {
      const res = await api<{ preference: JobPreferenceData }>('/jobs/preferences', json('PUT', newPref));
      setJobPreference(res.preference);
      setJobPrefModalOpen(false);
      message('Location and job preferences saved.');
      await loadRecommendedJobs();
    } catch (err: any) {
      message(err.message || 'Failed to save preferences.');
    } finally {
      setBusy(false);
    }
  };

  const handleBrowserGeolocation = () => {
    if (!('geolocation' in navigator)) {
      message('Geolocation is not supported by your browser. Please enter your preferred city manually.');
      return;
    }

    setGeoLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`);
          const data = await res.json();
          const city = data?.address?.city || data?.address?.town || data?.address?.county || '';
          const state = data?.address?.state || '';
          const country = data?.address?.country_code ? data.address.country_code.toUpperCase() : (data?.address?.country || '');

          setJobPreference(prev => ({
            ...prev,
            city: city || prev.city,
            state: state || prev.state,
            country: country || prev.country,
            geoShared: true
          }));

          message(`Location detected: ${[city, state, country].filter(Boolean).join(', ')}. Precise coordinates are never stored.`);
        } catch {
          message('Could not reverse geocode location. Please type your city manually.');
        } finally {
          setGeoLocating(false);
        }
      },
      (error) => {
        setGeoLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          message('Device location permission was denied. You can manually enter your preferred city.');
        } else {
          message('Unable to retrieve location. Please enter your city manually.');
        }
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    api<{ user: User & { activeResumeId?: string }; csrfToken?: string }>('/auth/me')
      .then(async r => {
        if (r.csrfToken) setCsrfToken(r.csrfToken);
        setUser(r.user);
        const resList = await loadResumes(r.user?.activeResumeId);
        const actId = r.user?.activeResumeId || resList[0]?._id;
        if (actId) {
          loadResumeAnalysis(actId);
          loadRecommendedJobs(actId);
          loadCareerRoadmap(actId);
        }
        loadJobPreferences();
        loadSavedJobs();
      })
      .catch(() => {});
  }, []);

  const message = (s: string) => {
    setNotice(s);
    window.setTimeout(() => setNotice(''), 5000);
  };

  async function submitAuth(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setAuthError(null);

    const emailTrimmed = auth.email.trim();
    if (!emailTrimmed || !emailTrimmed.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    if (authMode === 'register') {
      if (!auth.name.trim()) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (auth.password.length < 10) {
        setAuthError('ResumeIQ password must be at least 10 characters long.');
        return;
      }
    } else {
      if (!auth.password) {
        setAuthError('Please enter your ResumeIQ password.');
        return;
      }
    }

    setBusy(true);
    try {
      const data = await api<{ user: User & { activeResumeId?: string }; csrfToken?: string }>(
        `/auth/${authMode === 'register' ? 'register' : 'login'}`,
        json('POST', {
          ...auth,
          email: emailTrimmed
        })
      );
      if (data.csrfToken) setCsrfToken(data.csrfToken);
      setUser(data.user);
      setAuth({ name: '', email: '', password: '' });
      setAuthError(null);
      const resList = await loadResumes(data.user?.activeResumeId);
      const actId = data.user?.activeResumeId || resList[0]?._id;
      if (actId) {
        loadResumeAnalysis(actId);
        loadRecommendedJobs(actId);
        loadCareerRoadmap(actId);
      }
      loadJobPreferences();
      loadSavedJobs();
      message(`Welcome to ResumeIQ, ${data.user.name}.`);
    } catch (e: any) {
      const errMsg = e.message || 'Authentication failed. Please check your credentials.';
      setAuthError(errMsg);
      message(errMsg);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api('/auth/logout', json('POST'));
    } finally {
      setCsrfToken(null);
      setUser(null);
      setResumes([]);
      setCurrent(null);
      setCurrentId(null);
    }
  }

  function newResume() {
    setCurrent(blankResume());
    setCurrentId(null);
    setView('builder');
  }

  async function openResume(id: string) {
    try {
      setBusy(true);
      const data = await api<{ resume: Resume }>(`/resumes/${id}`);
      setCurrent(data.resume);
      setCurrentId(id);
      setView('builder');
    } catch (e: any) {
      message(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveResume() {
    if (!current) return;
    setBusy(true);
    try {
      const data = await api<{ resume: Resume }>(
        currentId ? `/resumes/${currentId}` : '/resumes',
        json(currentId ? 'PUT' : 'POST', current)
      );
      setCurrent(data.resume);
      setCurrentId(data.resume._id);
      await loadResumes();
      message('Resume saved successfully.');
    } catch (e: any) {
      message(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteResume(id: string) {
    if (!window.confirm('Delete this resume permanently?')) return;
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; activeResumeId?: string | null }>(`/resumes/${id}`, json('DELETE'));

      // Calculate remaining resumes
      const remaining = resumes.filter(r => r._id !== id);
      setResumes(remaining);

      // Determine next active resume
      const nextId = (res.activeResumeId && remaining.some(r => r._id === res.activeResumeId))
        ? res.activeResumeId
        : (currentId === id ? (remaining[0]?._id || null) : currentId);

      const nextResume = remaining.find(r => r._id === nextId) || null;

      // Reset Resume Builder state:
      // Clicking "Delete resume" in Builder or deleting the current editing draft ALWAYS resets the builder to a clean blank draft!
      if (view === 'builder' || (current && current._id === id)) {
        const nextBuilderResume = remaining.find(r => r.source === 'builder');
        if (nextBuilderResume) {
          setCurrent(nextBuilderResume);
        } else {
          setCurrent(blankResume());
        }
      }

      if (nextResume) {
        setCurrentId(nextResume._id);
        setActiveResumeTitleForJobs(nextResume.title);
        setResumeText(nextResume.rawText || nextResume.summary || '');
        setSuggestions(null);
        setAiError(null);

        // Automatically refresh all connected views for the next resume
        await Promise.allSettled([
          loadResumeAnalysis(nextResume._id, true),
          loadRecommendedJobs(nextResume._id),
          loadCareerRoadmap(nextResume._id)
        ]);
      } else {
        // No resumes remain: clean up all active resume states
        setCurrentId(null);
        setActiveResumeTitleForJobs('');
        setResumeText('');
        setAnalysis(null);
        setSuggestions(null);
        setAiError(null);
        setRoadmap(null);
        setCareerSubTab('dashboard');

        // Refresh recommended jobs and career growth for zero resumes
        await Promise.allSettled([
          loadRecommendedJobs(null),
          loadCareerRoadmap(null)
        ]);
      }

      message('Resume deleted successfully. Builder reset to a blank draft.');
    } catch (e: any) {
      message(e.message || 'Failed to delete resume.');
    } finally {
      setBusy(false);
    }
  }

  // Universal bulletproof download helper ensuring actual filenames with extensions
  function downloadBlob(blob: Blob, filename: string) {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = dataUrl;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (document.body.contains(a)) document.body.removeChild(a);
      }, 1000);
    };
    reader.onerror = () => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.setAttribute('download', filename);
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        if (document.body.contains(a)) document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 10000);
    };
    reader.readAsDataURL(blob);
  }

  async function exportAccountData() {
    try {
      setBusy(true);
      let payload: any;
      if (user) {
        payload = await api<any>('/auth/export-data');
      } else {
        payload = {
          exportedAt: new Date().toISOString(),
          accountType: 'guest',
          resumesCount: 1,
          resumes: [current || blankResume()]
        };
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const filename = `resumeiq_data_export_${new Date().toISOString().slice(0, 10)}.json`;
      downloadBlob(blob, filename);
      message('Account and resume data archive downloaded successfully.');
    } catch (err: any) {
      console.error('Export error:', err);
      message(err.message || 'Failed to export account data.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    try {
      setBusy(true);
      if (user) {
        await api('/auth/account', json('DELETE'));
        setUser(null);
      }
      setResumes([]);
      setCurrent(blankResume());
      setCurrentId(null);
      setDeleteConfirmStep(false);
      setDeleteConfirmText('');
      setPrivacyOpen(false);
      message('Your account and all associated resumes have been permanently removed.');
    } catch (err: any) {
      message(err.message || 'Failed to delete account.');
    } finally {
      setBusy(false);
    }
  }

  function patch<K extends keyof Resume>(key: K, value: Resume[K]) {
    setCurrent(prev => (prev ? { ...prev, [key]: value } : prev));
  }

  function patchProfile(key: keyof ResumeProfile, value: string) {
    setCurrent(prev =>
      prev ? { ...prev, profile: { ...(prev.profile || ({} as ResumeProfile)), [key]: value } } : prev
    );
  }

  // Experience Handlers
  function addExperience() {
    const newExp: ExperienceItem = {
      company: '',
      role: '',
      dates: '',
      location: '',
      bullets: ['']
    };
    setCurrent(prev =>
      prev ? { ...prev, experience: [...(prev.experience || []), newExp] } : prev
    );
  }

  function updateExperience(idx: number, patchField: Partial<ExperienceItem>) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.experience || [])];
      list[idx] = { ...list[idx], ...patchField };
      return { ...prev, experience: list };
    });
  }

  function removeExperience(idx: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = (prev.experience || []).filter((_, i) => i !== idx);
      return { ...prev, experience: list };
    });
  }

  function moveExperience(idx: number, dir: -1 | 1) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.experience || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...prev, experience: list };
    });
  }

  function addExpBullet(expIdx: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.experience || [])];
      list[expIdx] = {
        ...list[expIdx],
        bullets: [...(list[expIdx].bullets || []), '']
      };
      return { ...prev, experience: list };
    });
  }

  function updateExpBullet(expIdx: number, bulletIdx: number, val: string) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.experience || [])];
      const bullets = [...(list[expIdx].bullets || [])];
      bullets[bulletIdx] = val;
      list[expIdx] = { ...list[expIdx], bullets };
      return { ...prev, experience: list };
    });
  }

  function removeExpBullet(expIdx: number, bulletIdx: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.experience || [])];
      const bullets = (list[expIdx].bullets || []).filter((_, i) => i !== bulletIdx);
      list[expIdx] = { ...list[expIdx], bullets };
      return { ...prev, experience: list };
    });
  }

  // Skills Handlers
  function addSkill(skillName: string) {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    setCurrent(prev => {
      if (!prev) return prev;
      const existing = prev.skills || [];
      if (existing.some(s => s.toLowerCase() === trimmed.toLowerCase())) return prev;
      return { ...prev, skills: [...existing, trimmed] };
    });
    setNewSkillInput('');
  }

  function removeSkill(skillIndex: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const skills = (prev.skills || []).filter((_, i) => i !== skillIndex);
      return { ...prev, skills };
    });
  }

  // Education Handlers
  function addEducation() {
    const newEdu: EducationItem = {
      school: '',
      degree: '',
      dates: '',
      location: '',
      details: ''
    };
    setCurrent(prev =>
      prev ? { ...prev, education: [...(prev.education || []), newEdu] } : prev
    );
  }

  function updateEducation(idx: number, patchField: Partial<EducationItem>) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.education || [])];
      const cur = normalizeEducation(list[idx]);
      list[idx] = { ...cur, ...patchField };
      return { ...prev, education: list };
    });
  }

  function removeEducation(idx: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = (prev.education || []).filter((_, i) => i !== idx);
      return { ...prev, education: list };
    });
  }

  function moveEducation(idx: number, dir: -1 | 1) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.education || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...prev, education: list };
    });
  }

  // Projects Handlers
  function addProject() {
    const newProj: ProjectItem = {
      name: '',
      role: '',
      link: '',
      dates: '',
      description: '',
      bullets: ['']
    };
    setCurrent(prev =>
      prev ? { ...prev, projects: [...(prev.projects || []), newProj] } : prev
    );
  }

  function updateProject(idx: number, patchField: Partial<ProjectItem>) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.projects || [])];
      const cur = normalizeProject(list[idx]);
      list[idx] = { ...cur, ...patchField };
      return { ...prev, projects: list };
    });
  }

  function removeProject(idx: number) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = (prev.projects || []).filter((_, i) => i !== idx);
      return { ...prev, projects: list };
    });
  }

  function moveProject(idx: number, dir: -1 | 1) {
    setCurrent(prev => {
      if (!prev) return prev;
      const list = [...(prev.projects || [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      return { ...prev, projects: list };
    });
  }

  // Reliable DOCX Download (Live State Draft Export)
  async function downloadDocx() {
    if (!current) return;
    setBusy(true);
    try {
      // Send current live reactive draft state to export endpoint
      const res = await fetch(`${API_BASE}/resumes/export/docx`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(current)
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to export DOCX document');
      }
      const blob = await res.blob();
      const safeTitle = (current.title || current.profile?.fullName || 'resume')
        .trim()
        .replace(/[^a-zA-Z0-9_\-]/g, '_');
      const filename = `${safeTitle || 'resume'}.docx`;

      const url = window.URL.createObjectURL(blob);
      downloadBlob(blob, filename);

      message('DOCX resume for Microsoft Word exported successfully.');
    } catch (err: any) {
      console.error('DOCX export error:', err);
      message(err.message || 'DOCX export failed.');
    } finally {
      setBusy(false);
    }
  }

  // Reliable PDF Download (High DPI Vector-sharp Canvas to PDF)
  async function downloadPdf() {
    const element = document.getElementById('resume-preview-node');
    if (!element) {
      window.print();
      return;
    }
    setBusy(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const canvas = await (html2canvas as any)(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'a4'
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      const pageHeight = pdf.internal.pageSize.getHeight();
      const imgData = canvas.toDataURL('image/png');

      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      const safeTitle = (current?.title || current?.profile?.fullName || 'resume')
        .trim()
        .replace(/[^a-zA-Z0-9_\-]/g, '_');
      const filename = `${safeTitle || 'resume'}.pdf`;

      // Export as Blob and trigger safe download via Data URI
      const pdfBlob = pdf.output('blob');
      downloadBlob(pdfBlob, filename);

      message('PDF resume exported successfully.');
    } catch (err) {
      console.error('PDF canvas export failed, invoking print:', err);
      window.print();
    } finally {
      setBusy(false);
    }
  }

  // Export & Save to Google Drive / Docs
  async function exportToGoogleDrive() {
    if (!current) return;
    const safeTitle = (current?.title || current?.profile?.fullName || 'resume')
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, '_');
    const filename = `${safeTitle || 'resume'}.pdf`;
    setLastExportedFile(filename);

    // First download the vector-clean PDF
    await downloadPdf();
    setDriveModalOpen(true);
  }

  // Analysis Handlers
  async function analyzeText() {
    setBusy(true);
    setSuggestions(null);
    try {
      const data = await api<{ analysis: any }>('/analyze/text', json('POST', { text: resumeText, jobDescription }));
      setAnalysis(data.analysis);
    } catch (e: any) {
      message(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function uploadResume(file?: File) {
    if (!file) return;
    const form = new FormData();
    form.append('resume', file);
    setBusy(true);
    setUploadProgress('Extracting resume content (running OCR for scanned/image documents)...');
    try {
      const data = await api<{ text: string; analysis: any; filename: string; ocrUsed?: boolean; resume?: Resume }>('/analyze/upload', {
        method: 'POST',
        body: form
      });
      setResumeText(data.text);
      setAnalysis(data.analysis);
      if (data.resume) {
        await loadResumes(data.resume._id, false);
        setCurrentId(data.resume._id);
        // Explicitly decoupled: resume upload does NOT fill resume builder form (builder is strictly manual)
        setActiveResumeTitleForJobs(data.resume.title);
        loadRecommendedJobs(data.resume._id);
        loadCareerRoadmap(data.resume._id);
      }
      if (data.ocrUsed) {
        message(`Uploaded and analyzed "${data.filename}" with OCR text extraction. Saved to your resumes.`);
      } else {
        message(`Uploaded and analyzed "${data.filename}". Saved to your resumes.`);
      }
    } catch (e: any) {
      message(e.message);
    } finally {
      setBusy(false);
      setUploadProgress(null);
    }
  }

  async function getSuggestions() {
    setBusy(true);
    setAiError(null);
    try {
      const data = await api<{ suggestions: any }>(
        '/analyze/ai-suggestions',
        json('POST', { text: resumeText, jobDescription })
      );
      setSuggestions(data.suggestions);
    } catch (e: any) {
      setAiError(e.message || 'AI suggestions request failed.');
      message(e.message);
    } finally {
      setBusy(false);
    }
  }

  const scoreColor = useMemo(
    () => (analysis?.score >= 75 ? 'good' : analysis?.score >= 50 ? 'mid' : 'low'),
    [analysis]
  );

  if (!user) {
    return (
      <main className="auth-shell">
        <div className="auth-brand">
          <div className="brand-icon">
            <FileText size={25} />
          </div>
          <span>
            Resume<span className="accent">IQ</span>
          </span>
        </div>
        <section className="auth-card" aria-labelledby="auth-title">
          <div className="eyebrow">
            <Sparkles size={15} /> CAREER TOOLS, REIMAGINED
          </div>
          <h1 id="auth-title">
            {authMode === 'login' ? 'Sign in to ResumeIQ' : 'Create your ResumeIQ account'}
          </h1>
          <p className="muted">
            {authMode === 'login'
              ? 'Access your saved resumes, custom templates, and AI optimization tools.'
              : 'Sign up to build, analyze, and securely store your professional resumes.'}
          </p>

          {/* Mode Switcher Tabs */}
          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              className={`auth-mode-tab ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              className={`auth-mode-tab ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
            >
              Create Account
            </button>
          </div>

          {/* Explanatory Security Note (Requirement 13) */}
          <div className="auth-security-notice">
            <Lock size={15} style={{ color: '#6d5dfc', flexShrink: 0, marginTop: 1 }} />
            <span>
              <strong>ResumeIQ Security:</strong> The password you enter is strictly for your ResumeIQ account. Never enter your actual Google, Gmail, or personal email inbox password.
            </span>
          </div>

          {/* Inline Error Alert Banner */}
          {authError && (
            <div className="auth-error-banner" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={submitAuth} className="stack" noValidate>
            {authMode === 'register' && (
              <label>
                Full name
                <input
                  required
                  maxLength={100}
                  value={auth.name}
                  onChange={e => {
                    setAuth({ ...auth, name: e.target.value });
                    if (authError) setAuthError(null);
                  }}
                  placeholder="e.g. Alex Morgan"
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              Email address
              <input
                type="email"
                required
                value={auth.email}
                onChange={e => {
                  setAuth({ ...auth, email: e.target.value });
                  if (authError) setAuthError(null);
                }}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            <label>
              {authMode === 'register' ? 'Choose a ResumeIQ password' : 'ResumeIQ password'}
              <div className="password-toggle-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authMode === 'register' ? 10 : 1}
                  value={auth.password}
                  onChange={e => {
                    setAuth({ ...auth, password: e.target.value });
                    if (authError) setAuthError(null);
                  }}
                  placeholder={authMode === 'register' ? 'Choose at least 10 characters' : 'Enter your ResumeIQ password'}
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {authMode === 'register' && (
                <span className={`password-req-hint ${auth.password.length >= 10 ? 'valid' : ''}`}>
                  {auth.password.length >= 10 ? (
                    <>
                      <CheckCircle2 size={13} /> Minimum 10 characters requirement met
                    </>
                  ) : (
                    `Requirement: at least 10 characters (${auth.password.length}/10)`
                  )}
                </span>
              )}
            </label>

            <button className="primary full" disabled={busy} type="submit">
              {busy ? 'Please wait…' : authMode === 'login' ? 'Sign in to ResumeIQ' : 'Create ResumeIQ account'}{' '}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="auth-switch">
            {authMode === 'login' ? 'New to ResumeIQ?' : 'Already have a ResumeIQ account?'}{' '}
            <button
              className="link"
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError(null);
              }}
            >
              {authMode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>

          <div className="privacy-note">
            <CheckCircle2 size={15} /> Your resumes and uploads remain private to your account.
          </div>
        </section>
        <p className="auth-footer">AI-powered career tools · Secure email & password authentication</p>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <input
        type="file"
        ref={hiddenFileInputRef}
        style={{ display: 'none' }}
        accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
        onChange={e => {
          const file = e.target.files?.[0];
          if (file) {
            uploadResume(file);
            e.target.value = '';
          }
        }}
      />
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`} aria-label="Main Navigation">
        <div className="brand">
          <div className="brand-icon">
            <FileText size={22} />
          </div>
          <span>
            Resume<span className="accent">IQ</span>
          </span>
          <button className="icon-btn mobile-close" aria-label="Close navigation sidebar" onClick={() => setMobileNav(false)}>
            <X />
          </button>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav aria-label="Workspace navigation">
          <button
            className={view === 'dashboard' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setView('dashboard');
              setMobileNav(false);
            }}
          >
            <LayoutDashboard size={18} /> Dashboard
          </button>
          <button
            className={view === 'builder' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              if (!current || current.source === 'upload') {
                const builderResume = resumes.find(r => r.source === 'builder');
                if (builderResume) {
                  setCurrent(builderResume);
                  setCurrentId(builderResume._id);
                } else {
                  newResume();
                }
              } else {
                setView('builder');
              }
              setMobileNav(false);
            }}
          >
            <FileText size={18} /> Resume builder
          </button>
          <button
            className={view === 'analyzer' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setView('analyzer');
              setMobileNav(false);
            }}
          >
            <SearchCheck size={18} /> Resume analyzer
          </button>
          <button
            className={view === 'jobs' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setView('jobs');
              setMobileNav(false);
            }}
          >
            <Briefcase size={18} /> Recommended Jobs
          </button>
          <button
            className={view === 'career' ? 'nav-item active' : 'nav-item'}
            onClick={() => {
              setView('career');
              setMobileNav(false);
              if (!roadmap) loadCareerRoadmap();
            }}
          >
            <GraduationCap size={18} /> Career Growth
            {roadmap && roadmap.summary && roadmap.summary.pendingBulletsCount > 0 && (
              <span className="count-pill">{roadmap.summary.pendingBulletsCount}</span>
            )}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="user-chip">
            <div className="avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</div>
            <div className="user-details">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button
              className="icon-btn"
              title="Privacy & Data Controls"
              aria-label="Account privacy and data controls"
              onClick={() => setPrivacyOpen(true)}
            >
              <ShieldCheck size={17} />
            </button>
            <button
              className="icon-btn"
              title="Sign out"
              aria-label="Sign out of account"
              onClick={logout}
            >
              <LogOut size={17} />
            </button>
          </div>
          <p className="sidebar-foot">Make your next move count.</p>
        </div>
      </aside>

      <main id="main-content" className="main-area">
        <header className="topbar">
          <button className="icon-btn mobile-menu" aria-label="Open navigation sidebar" onClick={() => setMobileNav(true)}>
            <Menu />
          </button>
          <div>
            <span className="breadcrumb">Workspace</span>
            <span className="crumb-sep"> / </span>
            <strong>
              {view === 'dashboard' ? 'Overview' : view === 'builder' ? 'Resume builder' : view === 'analyzer' ? 'Resume analyzer' : view === 'jobs' ? 'Job Recommendations' : 'Career Growth & Roadmap'}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="status-dot"></span>
            <span className="muted small">Workspace ready</span>
            <div className="avatar tiny" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</div>
          </div>
        </header>

        {notice && (
          <div className="toast" role="status" aria-live="polite">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{notice}</span>
            <button onClick={() => setNotice('')} className="icon-btn" aria-label="Dismiss message">
              <X size={15} />
            </button>
          </div>
        )}

        {/* DASHBOARD VIEW */}
        {view === 'dashboard' && (
          <section className="page">
            <div className="hero">
              <div>
                <div className="eyebrow">
                  <Sparkles size={15} /> YOUR CAREER, ELEVATED
                </div>
                <h1>
                  Make your experience
                  <br />
                  <span className="gradient-text">impossible to overlook.</span>
                </h1>
                <p>
                  Build a sharper resume, understand your strengths, and take your next career step with confidence.
                </p>
                <div className="hero-actions">
                  <button className="primary" onClick={newResume}>
                    <Plus size={18} /> Create a resume
                  </button>
                  <button className="secondary" onClick={() => setView('analyzer')}>
                    <SearchCheck size={17} /> Analyze a resume
                  </button>
                </div>
              </div>
              <div className="hero-art">
                <div className="orbit orbit-one"></div>
                <div className="orbit orbit-two"></div>
                <div className="floating-doc">
                  <div className="doc-top">
                    <div className="doc-avatar"></div>
                    <div>
                      <b></b>
                      <i></i>
                    </div>
                  </div>
                  <div className="doc-line wide"></div>
                  <div className="doc-line"></div>
                  <div className="doc-section">EXPERIENCE</div>
                  <div className="doc-line wide"></div>
                  <div className="doc-line"></div>
                  <div className="doc-section">SKILLS</div>
                  <div className="skill-pills">
                    <i></i>
                    <i></i>
                    <i></i>
                  </div>
                  <div className="score-bubble">
                    <Sparkles size={15} />
                    <span>
                      <b>ResumeIQ</b>
                      <small>One step closer</small>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="section-heading">
              <div>
                <h2>Your workspace</h2>
                <p className="muted">Everything you need to move forward.</p>
              </div>
              <button className="text-action" onClick={newResume}>
                New resume <ArrowRight size={15} />
              </button>
            </div>

            <div className="stat-grid">
              <div className="stat-card">
                <div className="stat-icon lavender">
                  <FileText />
                </div>
                <span>Saved resumes</span>
                <strong>{resumes.length}</strong>
                <small>Private to your account</small>
              </div>
              <div className="stat-card">
                <div className="stat-icon mint">
                  <SearchCheck />
                </div>
                <span>Analysis workspace</span>
                <strong>Ready</strong>
                <small>Review your resume anytime</small>
              </div>
              <div className="stat-card">
                <div className="stat-icon peach">
                  <WandSparkles />
                </div>
                <span>Professional templates</span>
                <strong>5 Active</strong>
                <small>ATS, Executive, Modern, Tech, Minimal</small>
              </div>
            </div>

            <div className="section-heading resume-heading">
              <div>
                <h2>Your resumes</h2>
                <p className="muted">Pick up where you left off.</p>
              </div>
            </div>

            {resumes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">
                  <FileText size={25} />
                </div>
                <h3>Your next opportunity starts with a first draft.</h3>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14, flexWrap: 'wrap' }}>
                  <button className="primary" onClick={newResume}>
                    <Plus size={17} /> Create your first resume
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => hiddenFileInputRef.current?.click()}
                    disabled={busy}
                  >
                    <Upload size={17} /> Upload Resume
                  </button>
                </div>
              </div>
            ) : (
              <div className="resume-grid">
                {resumes.map(r => (
                  <article className="resume-card" key={r._id}>
                    <div className="resume-preview">
                      <div className="mini-paper">
                        <b>{r.profile?.fullName || 'Your Name'}</b>
                        <i>{r.profile?.headline || 'Professional title'}</i>
                        <hr />
                        <small>SUMMARY</small>
                        <div></div>
                        <div></div>
                        <small>EXPERIENCE</small>
                        <div></div>
                        <div></div>
                      </div>
                      <span className="template-tag">{(r.template || 'ats').toUpperCase()}</span>
                    </div>
                    <div className="resume-card-foot">
                      <div>
                        <h3>{r.title}</h3>
                        <p>Updated {new Date((r as any).updatedAt || Date.now()).toLocaleDateString()}</p>
                      </div>
                      <button className="icon-btn" title="Delete resume" onClick={() => deleteResume(r._id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <button className="card-open" onClick={() => openResume(r._id)}>
                      Open resume <ArrowRight size={15} />
                    </button>
                  </article>
                ))}
              </div>
            )}

            {/* RECOMMENDED JOBS WIDGET ON DASHBOARD */}
            <div className="section-heading dashboard-jobs-section">
              <div>
                <h2>Recommended Jobs for You</h2>
                <p className="muted">
                  {activeResumeTitleForJobs
                    ? `Curated opportunities based on "${activeResumeTitleForJobs}" and your location preferences.`
                    : 'Personalized career recommendations tailored to your profile.'}
                </p>
              </div>
              <button className="text-action" onClick={() => setView('jobs')}>
                View all jobs ({recommendedJobs.length}) <ArrowRight size={15} />
              </button>
            </div>

            {jobsLoading && recommendedJobs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 20px', color: '#64748b' }}>
                <Sparkles size={20} className="spin-slow" style={{ display: 'inline', marginRight: 8, color: '#6d5dfc' }} />
                <span>Finding personalized job matches...</span>
              </div>
            ) : recommendedJobs.length === 0 ? (
              <div className="empty-state" style={{ padding: '30px 20px' }}>
                <div className="empty-icon"><Briefcase size={24} /></div>
                <h3>Explore Verified Job Opportunities</h3>
                <p>Browse real tech vacancies and configure your preferred work mode and city.</p>
                <button className="primary" onClick={() => setView('jobs')}>
                  <Compass size={16} /> Explore Jobs
                </button>
              </div>
            ) : (
              <div className="jobs-feed-grid">
                {recommendedJobs.slice(0, 3).map(job => (
                  <JobCard
                    key={job.id}
                    job={job}
                    isSaved={savedJobs.some(sj => sj.id === job.id)}
                    onToggleSave={() => toggleSaveJob(job)}
                    isExpanded={expandedJobMatchId === job.id}
                    onToggleExpand={() => setExpandedJobMatchId(expandedJobMatchId === job.id ? null : job.id)}
                    onLearnSkills={() => {
                      setTargetRoleInput(job.title);
                      setTargetJobDescInput(job.description || '');
                      setView('career');
                      generateCareerRoadmap(job.title, job.description);
                    }}
                  />
                ))}
              </div>
            )}

            {/* CAREER GROWTH & LEARNING ROADMAP WIDGET ON DASHBOARD */}
            <div className="section-heading dashboard-jobs-section">
              <div>
                <h2>Career Growth & Learning Roadmap</h2>
                <p className="muted">
                  {roadmap
                    ? `Targeting "${roadmap.targetRole}" (${roadmap.summary.completionPercentage}% roadmap completed · ${roadmap.summary.confirmedSkillsCount} skills confirmed)`
                    : 'Analyze skill gaps against your dream role, learn missing skills, and build portfolio evidence.'}
                </p>
              </div>
              <button
                className="text-action"
                onClick={() => {
                  setView('career');
                  if (!roadmap) loadCareerRoadmap();
                }}
              >
                {roadmap ? 'Open Learning Roadmap' : 'Start Skill Gap Analysis'} <ArrowRight size={15} />
              </button>
            </div>

            {roadmap ? (
              <div className="career-stat-grid" style={{ marginBottom: 0 }}>
                <div className="career-stat-card" style={{ cursor: 'pointer' }} onClick={() => setView('career')}>
                  <div className="career-stat-icon purple"><Target size={22} /></div>
                  <div className="career-stat-info">
                    <strong>{roadmap.currentAtsScore}/100</strong>
                    <span>Current ATS Fit ({roadmap.targetRole})</span>
                  </div>
                </div>
                <div className="career-stat-card" style={{ cursor: 'pointer' }} onClick={() => setView('career')}>
                  <div className="career-stat-icon emerald"><TrendingUp size={22} /></div>
                  <div className="career-stat-info">
                    <strong>{roadmap.summary.completionPercentage}%</strong>
                    <span>Roadmap Progress ({roadmap.summary.completedMilestones}/{roadmap.summary.totalMilestones} topics)</span>
                  </div>
                </div>
                <div className="career-stat-card" style={{ cursor: 'pointer' }} onClick={() => setView('career')}>
                  <div className="career-stat-icon blue"><Award size={22} /></div>
                  <div className="career-stat-info">
                    <strong>{roadmap.summary.confirmedSkillsCount}</strong>
                    <span>Skills Confirmed with Evidence</span>
                  </div>
                </div>
                <div className="career-stat-card" style={{ cursor: 'pointer' }} onClick={() => setView('career')}>
                  <div className="career-stat-icon amber"><Sparkles size={22} /></div>
                  <div className="career-stat-info">
                    <strong>{roadmap.summary.pendingBulletsCount}</strong>
                    <span>Resume Improvements to Review</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: '30px 20px' }}>
                <div className="empty-icon"><GraduationCap size={24} /></div>
                <h3>Close Your Tech Skill Gaps</h3>
                <p>Compare your active resume against industry standards, generate a weekly study roadmap, and approve honest STAR bullet improvements.</p>
                <button
                  className="primary"
                  onClick={() => {
                    setView('career');
                    generateCareerRoadmap('Full Stack Developer');
                  }}
                  disabled={busy}
                >
                  <Sparkles size={16} /> Generate Career Roadmap
                </button>
              </div>
            )}
          </section>
        )}

        {/* BUILDER VIEW */}
        {view === 'builder' && current && (
          <section className="page">
            <div className="page-title-row">
              <div>
                <div className="eyebrow">RESUME WORKSPACE</div>
                <h1>Build your story.</h1>
                <p className="muted">Keep it clear, specific, and true to your experience.</p>
              </div>
              <div className="export-toolbar-group" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {current._id && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => deleteResume(current._id!)}
                    disabled={busy}
                    style={{ color: '#dc2626', borderColor: '#fca5a5' }}
                    title="Delete this resume permanently"
                  >
                    <Trash2 size={16} /> Delete resume
                  </button>
                )}
                <button className="primary" onClick={saveResume} disabled={busy}>
                  <CheckCircle2 size={16} /> {busy ? 'Saving…' : 'Save resume'}
                </button>
              </div>
            </div>

            <div className="builder-layout">
              <div className="editor-panel">
                {/* 01: FIVE TEMPLATES */}
                <div className="panel-heading" style={{ marginTop: 0 }}>
                  <div className="number-icon">01</div>
                  <div>
                    <h2>Professional template</h2>
                    <p>Select from 5 vetted, print-safe layout styles.</p>
                  </div>
                </div>

                <div className="template-choices">
                  {(['ats', 'modern', 'minimal', 'executive', 'tech'] as ResumeTemplate[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      className={`template-choice ${current.template === t ? 'selected' : ''}`}
                      onClick={() => patch('template', t)}
                    >
                      <div className={`template-swatch ${t}`}>
                        <i></i>
                        <i></i>
                        <i></i>
                      </div>
                      <span>{t.toUpperCase()}</span>
                      {current.template === t && <CheckCircle2 size={14} />}
                    </button>
                  ))}
                </div>

                {/* 02: PERSONAL DETAILS */}
                <div className="panel-heading">
                  <div className="number-icon">02</div>
                  <div>
                    <h2>Personal details</h2>
                    <p>How employers can reach you.</p>
                  </div>
                </div>
                <div className="form-grid">
                  <label>
                    Resume document title
                    <input
                      value={current.title || ''}
                      onChange={e => patch('title', e.target.value)}
                      maxLength={120}
                      placeholder="e.g. Senior Software Engineer Resume"
                    />
                  </label>
                  <label>
                    Full name
                    <input
                      value={current.profile?.fullName || ''}
                      onChange={e => patchProfile('fullName', e.target.value)}
                      placeholder="Jane Doe"
                    />
                  </label>
                  <label>
                    Professional headline / title
                    <input
                      value={current.profile?.headline || ''}
                      onChange={e => patchProfile('headline', e.target.value)}
                      placeholder="Senior Full Stack Engineer"
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      value={current.profile?.email || ''}
                      onChange={e => patchProfile('email', e.target.value)}
                      type="email"
                      placeholder="jane@example.com"
                    />
                  </label>
                  <label>
                    Phone number
                    <input
                      value={current.profile?.phone || ''}
                      onChange={e => patchProfile('phone', e.target.value)}
                      placeholder="+1 (555) 019-2834"
                    />
                  </label>
                  <label>
                    Location
                    <input
                      value={current.profile?.location || ''}
                      onChange={e => patchProfile('location', e.target.value)}
                      placeholder="San Francisco, CA"
                    />
                  </label>
                  <label>
                    LinkedIn URL
                    <input
                      value={current.profile?.linkedin || ''}
                      onChange={e => patchProfile('linkedin', e.target.value)}
                      placeholder="linkedin.com/in/janedoe"
                    />
                  </label>
                  <label>
                    GitHub URL
                    <input
                      value={current.profile?.github || ''}
                      onChange={e => patchProfile('github', e.target.value)}
                      placeholder="github.com/janedoe"
                    />
                  </label>
                  <label style={{ gridColumn: 'span 2' }}>
                    Personal Website / Portfolio
                    <input
                      value={current.profile?.website || ''}
                      onChange={e => patchProfile('website', e.target.value)}
                      placeholder="https://janedoe.dev"
                    />
                  </label>
                </div>

                {/* 03: PROFESSIONAL SUMMARY */}
                <div className="panel-heading">
                  <div className="number-icon">03</div>
                  <div>
                    <h2>Professional summary</h2>
                    <p>Give a clear snapshot of what you bring.</p>
                  </div>
                </div>
                <label>
                  Summary ({current.summary?.length || 0}/3000 chars)
                  <textarea
                    rows={4}
                    maxLength={3000}
                    value={current.summary || ''}
                    onChange={e => patch('summary', e.target.value)}
                    placeholder="Summarize your strengths, career trajectory, core technical domain, and notable achievements…"
                  />
                </label>

                {/* 04: WORK EXPERIENCE */}
                <div className="panel-heading">
                  <div className="number-icon">04</div>
                  <div>
                    <h2>Work experience</h2>
                    <p>Highlight your responsibilities, leadership, and quantitative results.</p>
                  </div>
                </div>

                <div className="editor-card-list">
                  {(current.experience || []).map((exp, expIdx) => (
                    <div className="editor-item-card" key={expIdx}>
                      <div className="editor-item-card-header">
                        <span>
                          <Briefcase size={14} style={{ display: 'inline', marginRight: 5 }} />
                          {exp.role || exp.company ? `${exp.role || 'Role'} at ${exp.company || 'Company'}` : `Position #${expIdx + 1}`}
                        </span>
                        <div className="editor-item-card-controls">
                          <button
                            className="icon-btn"
                            title="Move up"
                            disabled={expIdx === 0}
                            onClick={() => moveExperience(expIdx, -1)}
                          >
                            <ChevronUp size={15} />
                          </button>
                          <button
                            className="icon-btn"
                            title="Move down"
                            disabled={expIdx === (current.experience || []).length - 1}
                            onClick={() => moveExperience(expIdx, 1)}
                          >
                            <ChevronDown size={15} />
                          </button>
                          <button
                            className="icon-btn"
                            title="Remove role"
                            onClick={() => removeExperience(expIdx)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>

                      <div className="form-grid" style={{ marginBottom: 12 }}>
                        <label>
                          Job title / role
                          <input
                            value={exp.role || ''}
                            onChange={e => updateExperience(expIdx, { role: e.target.value })}
                            placeholder="e.g. Senior Software Engineer"
                          />
                        </label>
                        <label>
                          Company / organization
                          <input
                            value={exp.company || ''}
                            onChange={e => updateExperience(expIdx, { company: e.target.value })}
                            placeholder="e.g. Stripe Inc."
                          />
                        </label>
                        <label>
                          Dates / timeframe
                          <input
                            value={exp.dates || ''}
                            onChange={e => updateExperience(expIdx, { dates: e.target.value })}
                            placeholder="e.g. Mar 2022 – Present"
                          />
                        </label>
                        <label>
                          Location
                          <input
                            value={exp.location || ''}
                            onChange={e => updateExperience(expIdx, { location: e.target.value })}
                            placeholder="e.g. San Francisco, CA (Hybrid)"
                          />
                        </label>
                      </div>

                      <label style={{ fontSize: 11, fontWeight: 700, color: '#555770' }}>
                        Key accomplishments & bullet points
                      </label>
                      <div className="bullet-list-builder">
                        {(exp.bullets || []).map((b, bIdx) => (
                          <React.Fragment key={bIdx}>
                            <div className="bullet-row">
                              <span style={{ color: '#9a9caf', fontSize: 13 }}>•</span>
                              <input
                                value={b}
                                onChange={e => updateExpBullet(expIdx, bIdx, e.target.value)}
                                placeholder="Action verb + Context + Metric/Result (e.g. Designed and scaled distributed ingestion pipeline, processing 2M events/sec)"
                              />
                              <button
                                type="button"
                                className="inline-ai-trigger"
                                title="Rewrite bullet with AI (STAR method)"
                                disabled={busy || !b.trim()}
                                onClick={() => triggerAiBulletRewrite(expIdx, bIdx, b, exp.role)}
                              >
                                <WandSparkles size={14} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn"
                                title="Delete bullet"
                                onClick={() => removeExpBullet(expIdx, bIdx)}
                              >
                                <X size={14} />
                              </button>
                            </div>
                            {activeRewrite?.expIdx === expIdx && activeRewrite?.bulletIdx === bIdx && (
                              <div className="inline-rewrite-box">
                                <div className="rewrite-card-badge">
                                  <Sparkles size={11} style={{ display: 'inline', marginRight: 4 }} />
                                  Suggested Active Rewrite ({activeRewrite.rewrite.actionVerbUsed || 'Active Phrasing'})
                                </div>
                                <div className="rewrite-new">{activeRewrite.rewrite.rewritten}</div>
                                <div className="rewrite-explanation">{activeRewrite.rewrite.explanation}</div>
                                {activeRewrite.rewrite.metricPrompt && (
                                  <div className="rewrite-metric-prompt">
                                    ⚠️ Truth Check: {activeRewrite.rewrite.metricPrompt}
                                  </div>
                                )}
                                <div className="rewrite-actions">
                                  <button
                                    type="button"
                                    className="rewrite-btn-apply"
                                    onClick={() => {
                                      updateExpBullet(expIdx, bIdx, activeRewrite.rewrite.rewritten);
                                      setActiveRewrite(null);
                                      message('Bullet point updated with approved AI rewrite.');
                                    }}
                                  >
                                    <CheckCircle2 size={13} /> Approve & Replace
                                  </button>
                                  <button
                                    type="button"
                                    className="rewrite-btn-copy"
                                    onClick={() => {
                                      navigator.clipboard.writeText(activeRewrite.rewrite.rewritten);
                                      message('Copied rewrite to clipboard.');
                                    }}
                                  >
                                    Copy
                                  </button>
                                  <button
                                    type="button"
                                    className="icon-btn"
                                    onClick={() => setActiveRewrite(null)}
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </div>
                            )}
                          </React.Fragment>
                        ))}
                        <button
                          type="button"
                          className="add-bullet-btn"
                          onClick={() => addExpBullet(expIdx)}
                        >
                          <Plus size={13} /> Add bullet point
                        </button>
                      </div>
                    </div>
                  ))}
                  <button type="button" className="add-section-btn" onClick={addExperience}>
                    <Plus size={16} /> Add work experience
                  </button>
                </div>

                {/* 05: SKILLS */}
                <div className="panel-heading">
                  <div className="number-icon">05</div>
                  <div>
                    <h2>Core skills & competencies</h2>
                    <p>Add technical languages, tools, frameworks, and domain expertise.</p>
                  </div>
                </div>

                <div className="skill-tag-box">
                  <div className="skill-chips-wrap">
                    {(current.skills || []).map((sk, skIdx) => (
                      <span className="skill-chip" key={skIdx}>
                        {sk}
                        <button type="button" onClick={() => removeSkill(skIdx)}>
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                    {(current.skills || []).length === 0 && (
                      <span className="muted small" style={{ lineHeight: '28px' }}>
                        No skills added yet. Type a skill below or click suggestions.
                      </span>
                    )}
                  </div>

                  <div className="skill-input-row">
                    <input
                      value={newSkillInput}
                      onChange={e => setNewSkillInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addSkill(newSkillInput);
                        }
                      }}
                      placeholder="Type a skill and press Enter (e.g. Next.js, Kubernetes)"
                    />
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => addSkill(newSkillInput)}
                    >
                      <Plus size={15} /> Add
                    </button>
                  </div>

                  <div className="skill-suggest-list">
                    <span style={{ fontSize: 10, color: '#888a9e', alignSelf: 'center', marginRight: 4 }}>
                      Suggestions:
                    </span>
                    {SUGGESTED_SKILLS.filter(s => !(current.skills || []).includes(s)).slice(0, 10).map(s => (
                      <button
                        type="button"
                        key={s}
                        className="skill-suggest-chip"
                        onClick={() => addSkill(s)}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 06: EDUCATION */}
                <div className="panel-heading">
                  <div className="number-icon">06</div>
                  <div>
                    <h2>Education & credentials</h2>
                    <p>Degrees, universities, honors, and coursework.</p>
                  </div>
                </div>

                <div className="editor-card-list">
                  {(current.education || []).map((eduItem, eduIdx) => {
                    const edu = normalizeEducation(eduItem);
                    return (
                      <div className="editor-item-card" key={eduIdx}>
                        <div className="editor-item-card-header">
                          <span>
                            <GraduationCap size={14} style={{ display: 'inline', marginRight: 5 }} />
                            {edu.degree || edu.school ? `${edu.degree || 'Degree'} — ${edu.school || 'School'}` : `Education #${eduIdx + 1}`}
                          </span>
                          <div className="editor-item-card-controls">
                            <button
                              className="icon-btn"
                              title="Move up"
                              disabled={eduIdx === 0}
                              onClick={() => moveEducation(eduIdx, -1)}
                            >
                              <ChevronUp size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Move down"
                              disabled={eduIdx === (current.education || []).length - 1}
                              onClick={() => moveEducation(eduIdx, 1)}
                            >
                              <ChevronDown size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Remove education"
                              onClick={() => removeEducation(eduIdx)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="form-grid">
                          <label>
                            Degree / Certificate
                            <input
                              value={edu.degree}
                              onChange={e => updateEducation(eduIdx, { degree: e.target.value })}
                              placeholder="e.g. B.S. in Computer Science"
                            />
                          </label>
                          <label>
                            Institution / University
                            <input
                              value={edu.school}
                              onChange={e => updateEducation(eduIdx, { school: e.target.value })}
                              placeholder="e.g. University of California, Berkeley"
                            />
                          </label>
                          <label>
                            Dates / Year
                            <input
                              value={edu.dates}
                              onChange={e => updateEducation(eduIdx, { dates: e.target.value })}
                              placeholder="e.g. 2018 – 2022"
                            />
                          </label>
                          <label>
                            Location
                            <input
                              value={edu.location || ''}
                              onChange={e => updateEducation(eduIdx, { location: e.target.value })}
                              placeholder="e.g. Berkeley, CA"
                            />
                          </label>
                          <label style={{ gridColumn: 'span 2' }}>
                            Honors, GPA, or Coursework
                            <input
                              value={edu.details || ''}
                              onChange={e => updateEducation(eduIdx, { details: e.target.value })}
                              placeholder="e.g. GPA 3.9/4.0 · Dean's List · Distributed Systems"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" className="add-section-btn" onClick={addEducation}>
                    <Plus size={16} /> Add education entry
                  </button>
                </div>

                {/* 07: PROJECTS */}
                <div className="panel-heading">
                  <div className="number-icon">07</div>
                  <div>
                    <h2>Key projects</h2>
                    <p>Notable applications, open source contributions, and technical achievements.</p>
                  </div>
                </div>

                <div className="editor-card-list">
                  {(current.projects || []).map((projItem, projIdx) => {
                    const proj = normalizeProject(projItem);
                    return (
                      <div className="editor-item-card" key={projIdx}>
                        <div className="editor-item-card-header">
                          <span>
                            <Code2 size={14} style={{ display: 'inline', marginRight: 5 }} />
                            {proj.name ? proj.name : `Project #${projIdx + 1}`}
                          </span>
                          <div className="editor-item-card-controls">
                            <button
                              className="icon-btn"
                              title="Move up"
                              disabled={projIdx === 0}
                              onClick={() => moveProject(projIdx, -1)}
                            >
                              <ChevronUp size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Move down"
                              disabled={projIdx === (current.projects || []).length - 1}
                              onClick={() => moveProject(projIdx, 1)}
                            >
                              <ChevronDown size={15} />
                            </button>
                            <button
                              className="icon-btn"
                              title="Remove project"
                              onClick={() => removeProject(projIdx)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>

                        <div className="form-grid">
                          <label>
                            Project name
                            <input
                              value={proj.name}
                              onChange={e => updateProject(projIdx, { name: e.target.value })}
                              placeholder="e.g. ResumeIQ Platform"
                            />
                          </label>
                          <label>
                            Role / Subtitle
                            <input
                              value={proj.role || ''}
                              onChange={e => updateProject(projIdx, { role: e.target.value })}
                              placeholder="e.g. Lead Full Stack Architect"
                            />
                          </label>
                          <label>
                            Link / Repository URL
                            <input
                              value={proj.link || ''}
                              onChange={e => updateProject(projIdx, { link: e.target.value })}
                              placeholder="https://github.com/org/project"
                            />
                          </label>
                          <label>
                            Dates / Year
                            <input
                              value={proj.dates || ''}
                              onChange={e => updateProject(projIdx, { dates: e.target.value })}
                              placeholder="e.g. 2024"
                            />
                          </label>
                          <label style={{ gridColumn: 'span 2' }}>
                            Description & Technologies Used
                            <textarea
                              rows={2}
                              value={proj.description || ''}
                              onChange={e => updateProject(projIdx, { description: e.target.value })}
                              placeholder="Summary of the project purpose, architecture, and tech stack…"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                  <button type="button" className="add-section-btn" onClick={addProject}>
                    <Plus size={16} /> Add project
                  </button>
                </div>

                <button className="primary full" onClick={saveResume} disabled={busy} style={{ marginTop: 22 }}>
                  {busy ? 'Saving…' : 'Save changes'} <CheckCircle2 size={17} />
                </button>
              </div>

              {/* LIVE PREVIEW & EXPORT PANEL */}
              <div className="preview-panel">
                <div className="preview-toolbar">
                  <span>
                    <span className="status-dot"></span> LIVE PREVIEW ({(current.template || 'ats').toUpperCase()})
                  </span>
                  <div className="export-toolbar-group">
                    <button
                      type="button"
                      className="export-btn"
                      title="Download Word (.docx) document"
                      onClick={downloadDocx}
                      disabled={busy}
                    >
                      <FileDown size={14} /> Word (.docx)
                    </button>
                    <button
                      type="button"
                      className="export-btn"
                      title="Download vector PDF document"
                      onClick={downloadPdf}
                      disabled={busy}
                    >
                      <Download size={14} /> PDF
                    </button>
                    <button
                      type="button"
                      className="export-btn"
                      title="Export and open in Google Drive or Google Docs"
                      onClick={exportToGoogleDrive}
                      disabled={busy}
                      style={{ color: '#1a73e8', borderColor: '#d2e3fc', background: '#f8fafd' }}
                    >
                      <Cloud size={14} /> Google Drive
                    </button>
                    <button
                      type="button"
                      className="export-btn primary-action"
                      title="Print or Save via Browser"
                      onClick={() => window.print()}
                    >
                      <Printer size={14} /> Print
                    </button>
                  </div>
                </div>

                <div id="resume-preview-node">
                  <ResumePreview resume={current} />
                </div>
                <p className="preview-tip">
                  Tip: Export as DOCX for Word editing or use PDF/Print for vector-sharp applications.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ANALYZER VIEW */}
        {view === 'analyzer' && (
          <section className="page">
            <div className="page-title-row">
              <div>
                <div className="eyebrow">AI-POWERED REVIEW</div>
                <h1>Know your resume’s strengths.</h1>
                <p className="muted">Get a transparent quality check and practical next steps.</p>
              </div>
            </div>
            <SharedResumeBar
              resumes={resumes}
              currentId={currentId}
              onSwitchResume={switchActiveResume}
              onUploadClick={() => hiddenFileInputRef.current?.click()}
              onNewResume={() => {
                newResume();
                setView('builder');
              }}
              onAnalyze={() => {
                if (currentId) {
                  loadResumeAnalysis(currentId, true);
                } else if (resumeText.trim().length >= 30) {
                  analyzeText();
                }
              }}
              onImproveInBuilder={() => navigateToBuilder(currentId || undefined)}
              onDeleteResume={deleteResume}
              currentView="analyzer"
              onNavigateView={v => setView(v)}
              isAnalyzing={analysisLoading || busy}
              isAnalysisStale={analysis?.isStale}
            />

            <div className="analyzer-layout">
              <div className="analyzer-left-col">
                <div className="analyzer-input panel">
                  <div className="panel-heading">
                    <div className="number-icon">
                      <Upload size={17} />
                    </div>
                    <div>
                      <h2>Upload or Select Resume</h2>
                      <p>PDF, DOCX, PNG, JPG (Scanned & Image support) · Maximum 5 MB</p>
                    </div>
                  </div>
                  <label className="upload-zone">
                    <Upload size={24} />
                    <strong>Choose a resume file</strong>
                    <span>PDF, DOCX, or Image (PNG, JPG, Scanned PDF)</span>
                    <input
                      type="file"
                      accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
                      onChange={e => uploadResume(e.target.files?.[0])}
                    />
                  </label>
                  {uploadProgress && (
                    <div style={{ marginTop: '0.75rem', padding: '0.65rem 0.9rem', background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', color: '#6d28d9', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <Sparkles size={16} />
                      <span>{uploadProgress}</span>
                    </div>
                  )}
                  <div className="or-divider">
                    <span>OR PASTE RESUME TEXT</span>
                  </div>
                  <label>
                    Resume text
                    <textarea
                      rows={10}
                      value={resumeText}
                      onChange={e => setResumeText(e.target.value)}
                      placeholder="Paste your resume text here…"
                    />
                  </label>
                  <label>
                    Target job description <span className="muted">(optional)</span>
                    <textarea
                      rows={6}
                      value={jobDescription}
                      onChange={e => setJobDescription(e.target.value)}
                      placeholder="Paste the job description to compare skills and keywords…"
                    />
                  </label>
                  <button
                    className="primary full"
                    disabled={busy || resumeText.trim().length < 30}
                    onClick={analyzeText}
                  >
                    {busy ? 'Analyzing…' : 'Analyze resume'} <ArrowRight size={17} />
                  </button>
                  <button
                    className="secondary full"
                    disabled={busy || resumeText.trim().length < 30}
                    onClick={getSuggestions}
                  >
                    <Sparkles size={17} /> Get AI suggestions
                  </button>
                  <p className="privacy-note">
                    <CheckCircle2 size={15} /> AI suggestions send the supplied text to your configured AI provider.
                  </p>
                </div>

                {/* AI PROVIDER NOTICE OR QUOTA BANNER */}
                {aiError && (
                  <div className="quota-banner">
                    <strong style={{ display: 'block', marginBottom: 4 }}>
                      <AlertCircle size={15} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 4 }} />
                      AI Provider Notice
                    </strong>
                    {aiError}
                  </div>
                )}

                {/* AI COACH & USER-APPROVED REWRITES (LEFT SIDE) */}
                {suggestions && (
                  <div className="panel ai-panel">
                    <div className="panel-heading">
                      <div className="number-icon">
                        <Sparkles size={17} />
                      </div>
                      <div>
                        <h2>AI Coach Insights &amp; Approved Rewrites</h2>
                        <p>Review every suggested rewrite before using it. Never fabricate metrics.</p>
                      </div>
                    </div>

                    {suggestions.overallAssessment && (
                      <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, marginBottom: 16, fontSize: 12, color: '#334155', border: '1px solid #e2e8f0', lineHeight: 1.6 }}>
                        <strong style={{ color: '#0f172a', display: 'block', marginBottom: 4 }}>
                          Strategic Executive Assessment:
                        </strong>
                        {suggestions.overallAssessment}
                      </div>
                    )}

                    {suggestions.bulletRewrites && suggestions.bulletRewrites.length > 0 && (
                      <div style={{ margin: '18px 0' }}>
                        <h3 style={{ fontSize: 12, fontWeight: 700, color: '#1e1b4b', marginBottom: 10 }}>
                          User-Approved Bullet Point Rewrites (STAR Method)
                        </h3>
                        {suggestions.bulletRewrites.map((rw: any, rwIdx: number) => (
                          <div className="rewrite-card" key={rwIdx}>
                            <div className="rewrite-card-badge">
                              <Sparkles size={11} style={{ display: 'inline', marginRight: 4 }} />
                              Action Verb: {rw.actionVerbUsed || 'Active'}
                            </div>
                            {rw.original && (
                              <div className="rewrite-original">
                                <span style={{ fontSize: 9.5, color: '#94a3b8', display: 'block', fontWeight: 700 }}>
                                  ORIGINAL DRAFT:
                                </span>
                                {rw.original}
                              </div>
                            )}
                            <div className="rewrite-new">
                              <span style={{ fontSize: 9.5, color: '#6d5dfc', display: 'block', fontWeight: 700 }}>
                                ENHANCED REWRITE:
                              </span>
                              {rw.rewritten}
                            </div>
                            <div className="rewrite-explanation">{rw.explanation}</div>
                            {rw.metricPrompt && (
                              <div className="rewrite-metric-prompt">
                                ⚠️ Truth Check: {rw.metricPrompt}
                              </div>
                            )}
                            <div className="rewrite-actions">
                              <button
                                type="button"
                                className="rewrite-btn-copy"
                                onClick={() => {
                                  navigator.clipboard.writeText(rw.rewritten);
                                  setCopiedRewriteIdx(rwIdx);
                                  setTimeout(() => setCopiedRewriteIdx(null), 2500);
                                  message('Copied rewrite to clipboard.');
                                }}
                              >
                                {copiedRewriteIdx === rwIdx ? <CheckCircle2 size={13} /> : null}
                                {copiedRewriteIdx === rwIdx ? 'Copied!' : 'Copy Rewrite'}
                              </button>
                              {current && (
                                <button
                                  type="button"
                                  className="rewrite-btn-apply"
                                  onClick={() => {
                                    if (current.experience && current.experience.length > 0) {
                                      const exps = [...current.experience];
                                      exps[0] = {
                                        ...exps[0],
                                        bullets: [...(exps[0].bullets || []), rw.rewritten]
                                      };
                                      patch('experience', exps);
                                      message('Added approved rewrite to your active resume experience.');
                                    } else {
                                      message('Open a resume in builder first to apply rewrites directly.');
                                    }
                                  }}
                                >
                                  <Plus size={13} /> Add to Active Resume
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {['strengths', 'improvements', 'roleAlignmentTips'].map(
                      k =>
                        Array.isArray(suggestions[k]) &&
                        suggestions[k].length > 0 && (
                          <div className="suggestion-group" key={k}>
                            <h3>
                              {
                                (
                                  {
                                    strengths: 'Key Strengths Identified',
                                    improvements: 'Targeted Areas for Improvement',
                                    roleAlignmentTips: 'Role Alignment & Strategic Positioning'
                                  } as any
                                )[k]
                              }
                            </h3>
                            <ul>
                              {suggestions[k].map((s: string, i: number) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        )
                    )}
                  </div>
                )}
              </div>

              <div className="analysis-results">
                {analysisLoading ? (
                  <div className="empty-state analysis-empty" style={{ textAlign: 'center', padding: '60px 20px' }}>
                    <Sparkles size={28} className="spin-slow" style={{ display: 'inline', color: '#6d5dfc', marginBottom: 12 }} />
                    <h3>Evaluating ATS metrics and keyword alignment…</h3>
                    <p className="muted">Analyzing your resume against standard ATS parsers, readability heuristics, and core competencies.</p>
                  </div>
                ) : !analysis ? (
                  <div className="empty-state analysis-empty">
                    <div className="empty-icon">
                      <SearchCheck size={25} />
                    </div>
                    <h3>Your analysis will appear here.</h3>
                    <p>
                      Upload a resume, pick from your saved resumes above, or paste text to see the score, category breakdown, and recommended
                      improvements.
                    </p>
                    <div className="benefit-list">
                      <span>
                        <CheckCircle2 size={16} /> Transparent scoring rubric
                      </span>
                      <span>
                        <CheckCircle2 size={16} /> Keyword overlap estimate
                      </span>
                      <span>
                        <CheckCircle2 size={16} /> Practical improvement ideas
                      </span>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="score-card">
                      <div className="score-ring">
                        <div>
                          <strong>{analysis.score}</strong>
                          <span>/100</span>
                        </div>
                      </div>
                      <div>
                        <span className={`score-label ${scoreColor}`}>
                          {analysis.score >= 75
                            ? 'Strong foundation'
                            : analysis.score >= 50
                            ? 'Room to improve'
                            : 'Start with the basics'}
                        </span>
                        <h2>Explainable Resume Score</h2>
                        <p className="muted">
                          Transparent heuristic breakdown of readability, keywords, action phrasing, and metrics.
                        </p>
                      </div>
                    </div>

                    {/* CROSS-NAVIGATION CONNECTED INTELLIGENCE */}
                    <div className="cross-nav-card">
                      <div className="cross-nav-header">
                        <strong>Connected Career Intelligence</strong>
                        <span>Seamlessly navigate between analysis, vacancies, and learning</span>
                      </div>
                      <div className="cross-nav-buttons">
                        <button
                          type="button"
                          className="cross-nav-btn primary"
                          onClick={() => navigateToJobs(currentId || undefined)}
                          title="View real job matches ranked for this resume"
                        >
                          <Briefcase size={14} /> Find Matching Jobs
                        </button>
                        <button
                          type="button"
                          className="cross-nav-btn"
                          onClick={() => navigateToCareer(currentId || undefined)}
                          title="Close technical gaps with a personalized learning plan"
                        >
                          <GraduationCap size={14} /> Build My Learning Plan
                        </button>
                        <button
                          type="button"
                          className="cross-nav-btn"
                          onClick={() => navigateToBuilder(currentId || undefined)}
                          title="Edit and refine this resume in the Resume Builder"
                        >
                          <Edit3 size={14} /> Improve in Builder
                        </button>
                      </div>
                    </div>

                    {/* DEMONSTRATED VS SKILLS NOT DEMONSTRATED */}
                    {((analysis.demonstratedSkills && analysis.demonstratedSkills.length > 0) ||
                      (analysis.skillsNotDemonstrated && analysis.skillsNotDemonstrated.length > 0)) && (
                      <div className="panel" style={{ padding: '16px' }}>
                        <div className="section-heading compact" style={{ marginBottom: 12 }}>
                          <div>
                            <h2 style={{ fontSize: 14 }}>Verified Skills Inventory</h2>
                            <p className="muted" style={{ fontSize: 11.5 }}>
                              Demonstrated competencies found in your resume text vs. recommended skills for this profile.
                            </p>
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                          {analysis.demonstratedSkills && analysis.demonstratedSkills.length > 0 && (
                            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.85rem' }}>
                              <strong style={{ fontSize: '0.82rem', color: '#15803d', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                                <CheckCircle2 size={14} /> Demonstrated in Resume ({analysis.demonstratedSkills.length})
                              </strong>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {analysis.demonstratedSkills.map((sk: string) => (
                                  <span key={sk} className="keyword-badge matched">✓ {sk}</span>
                                ))}
                              </div>
                            </div>
                          )}
                          {analysis.skillsNotDemonstrated && analysis.skillsNotDemonstrated.length > 0 && (
                            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '0.85rem' }}>
                              <strong style={{ fontSize: '0.82rem', color: '#b91c1c', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                                <AlertCircle size={14} /> Not Demonstrated / To Strengthen ({analysis.skillsNotDemonstrated.length})
                              </strong>
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                {analysis.skillsNotDemonstrated.map((sk: string) => (
                                  <span key={sk} className="keyword-badge missing">+ {sk}</span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* STRENGTHS & WEAKNESSES */}
                    {((analysis.strengths && analysis.strengths.length > 0) || (analysis.weaknesses && analysis.weaknesses.length > 0)) && (
                      <div className="panel" style={{ padding: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
                          {analysis.strengths && analysis.strengths.length > 0 && (
                            <div>
                              <strong style={{ fontSize: '0.85rem', color: '#166534', display: 'block', marginBottom: '8px' }}>
                                Key Strengths Identified
                              </strong>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#334155', lineHeight: 1.6 }}>
                                {analysis.strengths.map((str: string, sIdx: number) => (
                                  <li key={sIdx}>{str}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {analysis.weaknesses && analysis.weaknesses.length > 0 && (
                            <div>
                              <strong style={{ fontSize: '0.85rem', color: '#991b1b', display: 'block', marginBottom: '8px' }}>
                                Areas for Improvement
                              </strong>
                              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.85rem', color: '#334155', lineHeight: 1.6 }}>
                                {analysis.weaknesses.map((w: string, wIdx: number) => (
                                  <li key={wIdx}>{w}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* KEYWORD & JOB DESCRIPTION MATCHING */}
                    {(analysis.matchedKeywords?.length > 0 || analysis.missingKeywords?.length > 0) && (
                      <div className="panel keyword-panel">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
                          <h2 style={{ margin: 0 }}>Target Job Keyword Alignment</h2>
                          {analysis.keywordOverlapPercentage !== undefined && (
                            <span className="template-tag" style={{ position: 'static', background: '#dcfce7', color: '#166534', fontWeight: 800, padding: '4px 10px' }}>
                              {analysis.keywordOverlapPercentage}% Keyword Match
                            </span>
                          )}
                        </div>
                        <p className="muted" style={{ margin: '0 0 12px' }}>
                          Evaluated against key skills and domain terms in your target job description.
                        </p>

                        {analysis.matchedKeywords?.length > 0 && (
                          <div style={{ marginBottom: 12 }}>
                            <strong style={{ fontSize: 11, color: '#166534', display: 'block', marginBottom: 6 }}>
                              ✓ Matched Keywords ({analysis.matchedKeywords.length}):
                            </strong>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {analysis.matchedKeywords.slice(0, 25).map((k: string) => (
                                <span key={k} className="keyword-badge matched">✓ {k}</span>
                              ))}
                            </div>
                          </div>
                        )}

                        {analysis.missingKeywords?.length > 0 && (
                          <div>
                            <strong style={{ fontSize: 11, color: '#92400e', display: 'block', marginBottom: 4 }}>
                              + Missing Keywords ({analysis.missingKeywords.length}):
                            </strong>
                            <p className="muted small" style={{ margin: '0 0 6px' }}>
                              Never fabricate qualifications. Only incorporate terms if you possess genuine, verified experience with them.
                            </p>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                              {analysis.missingKeywords.slice(0, 20).map((k: string) => (
                                <span key={k} className="keyword-badge missing">+ {k}</span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* EXPLAINABLE CATEGORY BREAKDOWN */}
                    <div className="panel category-panel">
                      <div className="section-heading compact">
                        <div>
                          <h2>Transparent Rubric Breakdown</h2>
                          <p className="muted">Each component is measured against established hiring standards.</p>
                        </div>
                      </div>
                      {analysis.categories.map((c: any) => (
                        <div className="category-row" key={c.name}>
                          <div className="category-top">
                            <strong>{c.name}</strong>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {c.status && (
                                <span className={`category-status-pill ${c.status}`}>{c.status}</span>
                              )}
                              <span>
                                {c.score}/{c.max}
                              </span>
                            </div>
                          </div>
                          <div className="progress">
                            <i style={{ width: `${(c.score / c.max) * 100}%` }} />
                          </div>
                          <p>{c.feedback}</p>
                          {c.tips && c.tips.length > 0 && (
                            <ul className="category-tips-list">
                              {c.tips.map((tip: string, tIdx: number) => (
                                <li key={tIdx}>{tip}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>

                    <p className="disclaimer">{analysis.disclaimer}</p>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* JOBS RECOMMENDATIONS & SEARCH VIEW */}
        {view === 'jobs' && (
          <section className="page">
            <div className="jobs-page-header">
              <div>
                <div className="eyebrow">
                  <Briefcase size={15} /> VERIFIED CAREER OPPORTUNITIES
                </div>
                <h1>Targeted Job Matches & Search</h1>
                <p className="muted">
                  {activeResumeTitleForJobs
                    ? `Personalized matches ranked against "${activeResumeTitleForJobs}" with explainable ATS fit.`
                    : 'Real vacancies aggregated from official public feeds. Upload or build a resume for AI match scores.'}
                </p>
              </div>

              <div className="jobs-header-actions">
                <div className="location-indicator-pill" title="Current location preference">
                  <MapPin size={13} />
                  <span>
                    {jobPreference.city
                      ? `${jobPreference.city}${jobPreference.country ? `, ${jobPreference.country}` : ''}`
                      : 'Global / Remote'}
                  </span>
                  <span style={{ color: '#8c7eff', margin: '0 2px' }}>·</span>
                  <span style={{ textTransform: 'capitalize' }}>
                    {jobPreference.workModes.join(', ')}
                  </span>
                </div>

                <button
                  type="button"
                  className="secondary"
                  onClick={() => setJobPrefModalOpen(true)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <SlidersHorizontal size={14} /> Location Preferences
                </button>
              </div>
            </div>

            <SharedResumeBar
              resumes={resumes}
              currentId={currentId}
              onSwitchResume={switchActiveResume}
              onUploadClick={() => hiddenFileInputRef.current?.click()}
              onNewResume={() => {
                newResume();
                setView('builder');
              }}
              onAnalyze={() => {
                if (currentId) {
                  loadResumeAnalysis(currentId, true);
                  setView('analyzer');
                } else if (resumeText.trim().length >= 30) {
                  analyzeText();
                  setView('analyzer');
                }
              }}
              onImproveInBuilder={() => navigateToBuilder(currentId || undefined)}
              onDeleteResume={deleteResume}
              currentView="jobs"
              onNavigateView={v => setView(v)}
              isAnalyzing={analysisLoading}
              isAnalysisStale={analysis?.isStale}
            />

            {/* Mode Tabs: Recommended vs Search vs Saved */}
            <div className="jobs-tabs-nav" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={jobsTab === 'recommended'}
                className={`jobs-tab-btn ${jobsTab === 'recommended' ? 'active' : ''}`}
                onClick={() => setJobsTab('recommended')}
              >
                <Sparkles size={15} /> {resumes.length === 0 ? 'General Openings' : 'Recommended for You'}
                <span className="jobs-tab-count">{recommendedJobs.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={jobsTab === 'search'}
                className={`jobs-tab-btn ${jobsTab === 'search' ? 'active' : ''}`}
                onClick={() => {
                  setJobsTab('search');
                  if (searchResults.length === 0) executeJobSearch();
                }}
              >
                <Filter size={15} /> All Jobs Search
                {searchResults.length > 0 && <span className="jobs-tab-count">{searchResults.length}</span>}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={jobsTab === 'saved'}
                className={`jobs-tab-btn ${jobsTab === 'saved' ? 'active' : ''}`}
                onClick={() => setJobsTab('saved')}
              >
                <BookmarkCheck size={15} /> Saved Bookmarks
                <span className="jobs-tab-count">{savedJobs.length}</span>
              </button>
            </div>

            {/* Filter Bar */}
            {jobsTab === 'search' && (
              <div className="jobs-filter-panel">
                <div className="jobs-filter-grid">
                  <div className="filter-field">
                    <label><Filter size={12} /> Role / Keywords</label>
                    <div className="filter-input-wrap">
                      <Briefcase size={14} />
                      <input
                        type="text"
                        placeholder="e.g. Full Stack, React, Python..."
                        value={jobSearchQuery}
                        onChange={e => setJobSearchQuery(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') executeJobSearch(); }}
                      />
                    </div>
                  </div>

                  <div className="filter-field">
                    <label><MapPin size={12} /> City, Country, or Remote</label>
                    <div className="filter-input-wrap">
                      <MapPin size={14} />
                      <input
                        type="text"
                        placeholder="e.g. Remote, San Francisco, London..."
                        value={jobLocationQuery}
                        onChange={e => setJobLocationQuery(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') executeJobSearch(); }}
                      />
                    </div>
                  </div>

                  <div className="filter-field">
                    <label>Work Mode</label>
                    <select
                      className="filter-select"
                      value={jobWorkModeFilter}
                      onChange={e => setJobWorkModeFilter(e.target.value as any)}
                    >
                      <option value="all">All Modes</option>
                      <option value="remote">Remote Only</option>
                      <option value="hybrid">Hybrid</option>
                      <option value="on-site">On-site</option>
                    </select>
                  </div>

                  <div className="filter-field">
                    <label>Experience</label>
                    <select
                      className="filter-select"
                      value={jobExpFilter}
                      onChange={e => setJobExpFilter(e.target.value as any)}
                    >
                      <option value="all">All Levels</option>
                      <option value="entry">Entry Level / Junior</option>
                      <option value="mid">Mid Level</option>
                      <option value="senior">Senior Level</option>
                      <option value="lead">Lead / Principal</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="primary"
                    onClick={executeJobSearch}
                    disabled={jobsLoading}
                    style={{ height: 38 }}
                  >
                    {jobsLoading ? <RefreshCw size={14} className="spin-slow" /> : <Filter size={14} />}
                    {jobsLoading ? 'Searching…' : 'Filter'}
                  </button>
                </div>
              </div>
            )}

            {/* Authentic Data Source Notice */}
            <div className="jobs-source-notice">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                <span>
                  <strong>Verified Authentic Listings:</strong> Live positions aggregated directly from official job board APIs (Remotive, Arbeitnow). No fabricated postings or scraped vacancies.
                </span>
              </div>
              <div className="jobs-source-badges">
                <span className="source-tag">Remotive API</span>
                <span className="source-tag">Arbeitnow Feed</span>
                <button
                  type="button"
                  className="icon-btn"
                  title="Refresh recommendations"
                  onClick={() => {
                    if (jobsTab === 'recommended') loadRecommendedJobs();
                    else if (jobsTab === 'search') executeJobSearch();
                    else loadSavedJobs();
                  }}
                  disabled={jobsLoading}
                >
                  <RefreshCw size={14} className={jobsLoading ? 'spin-slow' : ''} />
                </button>
              </div>
            </div>

            {/* TAB CONTENT: RECOMMENDED */}
            {jobsTab === 'recommended' && (
              <>
                {resumes.length === 0 && (
                  <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 10, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ color: '#5b21b6', display: 'block', marginBottom: 2 }}>
                        Build or upload a resume for personalized job matches!
                      </strong>
                      <span style={{ fontSize: 12, color: '#6d28d9' }}>
                        We are currently showing general tech listings. Create or upload a resume to calculate exact skill overlap, ATS fit scores, and missing skill recommendations.
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
                      <button
                        type="button"
                        className="secondary"
                        onClick={() => hiddenFileInputRef.current?.click()}
                        disabled={busy}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#ffffff', borderColor: '#c4b5fd', color: '#6d28d9', fontWeight: 600, padding: '9px 16px', borderRadius: 8, cursor: 'pointer' }}
                      >
                        <Upload size={15} /> Upload Resume
                      </button>
                      <button
                        type="button"
                        className="primary"
                        onClick={newResume}
                        style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 8 }}
                      >
                        <Plus size={15} /> Create Resume
                      </button>
                    </div>
                  </div>
                )}

                {jobsLoading && recommendedJobs.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
                    <Sparkles size={24} className="spin-slow" style={{ display: 'inline', color: '#6d5dfc', marginBottom: 12 }} />
                    <h3>Analyzing your resume and matching real job listings…</h3>
                    <p className="muted">Evaluating verified technical skills, location compatibility, and seniority.</p>
                  </div>
                ) : recommendedJobs.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon"><Briefcase size={26} /></div>
                    <h3>No matching vacancies found</h3>
                    <p>Try adjusting your location preferences or search all jobs feed.</p>
                    <button className="secondary" onClick={() => setJobsTab('search')}>
                      Browse All Vacancies
                    </button>
                  </div>
                ) : (
                    <div className="jobs-feed-grid">
                    {recommendedJobs.map(job => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isSaved={savedJobs.some(sj => sj.id === job.id)}
                        onToggleSave={() => toggleSaveJob(job)}
                        isExpanded={expandedJobMatchId === job.id}
                        onToggleExpand={() => setExpandedJobMatchId(expandedJobMatchId === job.id ? null : job.id)}
                        onLearnSkills={() => navigateToCareer(currentId || undefined, job.title, job.description)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {/* TAB CONTENT: SEARCH */}
            {jobsTab === 'search' && (
              <>
                {jobsLoading ? (
                  <div style={{ textAlign: 'center', padding: '50px 20px', color: '#64748b' }}>
                    <RefreshCw size={24} className="spin-slow" style={{ display: 'inline', color: '#6d5dfc', marginBottom: 12 }} />
                    <h3>Searching active job feeds…</h3>
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon"><SearchCheck size={26} /></div>
                    <h3>No jobs match your filter</h3>
                    <p>Try clearing or broadening your search terms, work mode, or location.</p>
                    <button className="secondary" onClick={() => {
                      setJobSearchQuery('');
                      setJobLocationQuery('');
                      setJobWorkModeFilter('all');
                      setJobExpFilter('all');
                      executeJobSearch();
                    }}>
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="jobs-feed-grid">
                    {searchResults.map(job => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isSaved={savedJobs.some(sj => sj.id === job.id)}
                        onToggleSave={() => toggleSaveJob(job)}
                        isExpanded={expandedJobMatchId === job.id}
                        onToggleExpand={() => setExpandedJobMatchId(expandedJobMatchId === job.id ? null : job.id)}
                        onLearnSkills={() => navigateToCareer(currentId || undefined, job.title, job.description)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {/* TAB CONTENT: SAVED BOOKMARKS */}
            {jobsTab === 'saved' && (
              <>
                {savedJobs.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon"><Bookmark size={26} /></div>
                    <h3>No saved jobs yet</h3>
                    <p>Click the bookmark icon on any job card to save it for quick review and future applications.</p>
                    <button className="primary" onClick={() => setJobsTab('recommended')}>
                      Explore Recommended Jobs
                    </button>
                  </div>
                ) : (
                  <div className="jobs-feed-grid">
                    {savedJobs.map(job => (
                      <JobCard
                        key={job.id}
                        job={job}
                        isSaved={true}
                        onToggleSave={() => toggleSaveJob(job)}
                        isExpanded={expandedJobMatchId === job.id}
                        onToggleExpand={() => setExpandedJobMatchId(expandedJobMatchId === job.id ? null : job.id)}
                        onLearnSkills={() => navigateToCareer(currentId || undefined, job.title, job.description)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            {/* DIRECT SEARCH ON LEGITIMATE JOB PORTALS */}
            {externalSearchLinks && externalSearchLinks.length > 0 && (
              <div className="external-search-section">
                <div className="panel-heading" style={{ marginTop: 0 }}>
                  <div className="number-icon">
                    <ExternalLink size={16} />
                  </div>
                  <div>
                    <h2>Search Directly on Major Job Portals</h2>
                    <p>One-click deep searches pre-filtered with your target role and preferred location.</p>
                  </div>
                </div>

                <div className="external-search-grid">
                  {externalSearchLinks.map((link: any, lIdx: number) => (
                    <a
                      key={lIdx}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="external-link-btn"
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: 12 }}>{link.name}</strong>
                        <span style={{ fontSize: 10.5, color: '#71738c', fontWeight: 500 }}>{link.description}</span>
                      </div>
                      <ExternalLink size={14} style={{ color: '#6d5dfc', flexShrink: 0 }} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* CAREER GROWTH & SKILL GAP ROADMAP VIEW */}
        {view === 'career' && (
          <section className="page">
            <div className="career-page-header">
              <div>
                <div className="eyebrow">
                  <TrendingUp size={15} /> CAREER GROWTH &amp; SKILL GAP ROADMAP
                </div>
                <h1>Skill Gap Analyzer &amp; Learning Roadmap</h1>
                <p className="muted">
                  Personalized career milestones comparing your verified resume against{' '}
                  <strong>{roadmap?.targetRole || targetRoleInput || 'your target role'}</strong> with explainable gap classification, hands-on learning resources, and honest portfolio evidence.
                </p>
              </div>
            </div>

            <SharedResumeBar
              resumes={resumes}
              currentId={currentId}
              onSwitchResume={switchActiveResume}
              onUploadClick={() => hiddenFileInputRef.current?.click()}
              onNewResume={() => {
                newResume();
                setView('builder');
              }}
              onAnalyze={() => {
                if (currentId) {
                  loadResumeAnalysis(currentId, true);
                  setView('analyzer');
                } else if (resumeText.trim().length >= 30) {
                  analyzeText();
                  setView('analyzer');
                }
              }}
              onImproveInBuilder={() => navigateToBuilder(currentId || undefined)}
              onDeleteResume={deleteResume}
              currentView="career"
              onNavigateView={v => setView(v)}
              isAnalyzing={analysisLoading}
              isAnalysisStale={analysis?.isStale}
            />

            {/* Sub-Nav Bar */}
            <div className="career-subnav" role="tablist" aria-label="Career navigation subtabs">
              <button
                type="button"
                role="tab"
                aria-selected={careerSubTab === 'dashboard'}
                className={`career-subnav-btn ${careerSubTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setCareerSubTab('dashboard')}
              >
                <LayoutDashboard size={15} /> Growth Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={careerSubTab === 'matrix'}
                className={`career-subnav-btn ${careerSubTab === 'matrix' ? 'active' : ''}`}
                onClick={() => setCareerSubTab('matrix')}
              >
                <Target size={15} /> 4-Way Skill Gap Matrix
                {roadmap && (
                  <span className="jobs-tab-count">
                    {roadmap.skillGaps.filter(g => g.category === 'missing' || g.category === 'strengthen').length}
                  </span>
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={careerSubTab === 'roadmap'}
                className={`career-subnav-btn ${careerSubTab === 'roadmap' ? 'active' : ''}`}
                onClick={() => setCareerSubTab('roadmap')}
              >
                <BookOpen size={15} /> Weekly Learning Roadmap
                {roadmap && <span className="jobs-tab-count">{roadmap.summary.completionPercentage}%</span>}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={careerSubTab === 'projects'}
                className={`career-subnav-btn ${careerSubTab === 'projects' ? 'active' : ''}`}
                onClick={() => setCareerSubTab('projects')}
              >
                <Award size={15} /> Practical Projects &amp; Resume Bullets
                {roadmap && roadmap.summary.pendingBulletsCount > 0 && (
                  <span className="jobs-tab-count">{roadmap.summary.pendingBulletsCount}</span>
                )}
              </button>
            </div>

            {/* SUB-TAB 1: GROWTH OVERVIEW */}
            {careerSubTab === 'dashboard' && (
              <>
                {roadmap ? (
                  <>
                    <div className="career-stat-grid">
                      <div className="career-stat-card">
                        <div className="career-stat-icon purple"><Target size={22} /></div>
                        <div className="career-stat-info">
                          <strong>{roadmap.currentAtsScore}/100</strong>
                          <span>Current ATS Score for {roadmap.targetRole}</span>
                        </div>
                      </div>
                      <div className="career-stat-card">
                        <div className="career-stat-icon emerald"><TrendingUp size={22} /></div>
                        <div className="career-stat-info">
                          <strong>{roadmap.summary.completionPercentage}%</strong>
                          <span>Roadmap Completed ({roadmap.summary.completedMilestones}/{roadmap.summary.totalMilestones} milestones)</span>
                        </div>
                      </div>
                      <div className="career-stat-card">
                        <div className="career-stat-icon blue"><Award size={22} /></div>
                        <div className="career-stat-info">
                          <strong>{roadmap.summary.confirmedSkillsCount}</strong>
                          <span>Skills Confirmed with Evidence</span>
                        </div>
                      </div>
                      <div className="career-stat-card">
                        <div className="career-stat-icon amber"><Sparkles size={22} /></div>
                        <div className="career-stat-info">
                          <strong>{roadmap.summary.pendingBulletsCount}</strong>
                          <span>Suggested Bullets Ready for Approval</span>
                        </div>
                      </div>
                    </div>

                    {/* Target Role & Study Pace Configuration Card */}
                    <div className="career-config-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <div>
                          <h2 style={{ margin: 0, fontSize: 16, fontFamily: 'Manrope, sans-serif' }}>
                            Target Career Goals &amp; Study Pace
                          </h2>
                          <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#64748b' }}>
                            Adjust your study hours or switch target roles to dynamically regenerate your learning roadmap.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="secondary"
                          style={{ fontSize: 11, color: '#dc2626' }}
                          onClick={deleteCareerRoadmap}
                          disabled={busy}
                        >
                          <Trash2 size={13} /> Reset Roadmap
                        </button>
                      </div>

                      <div className="career-config-grid">
                        <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#475569' }}>
                          Target Technical Role
                          <input
                            type="text"
                            value={targetRoleInput}
                            onChange={e => setTargetRoleInput(e.target.value)}
                            placeholder="e.g. Full Stack Developer, DevOps Engineer..."
                          />
                        </label>

                        <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#475569' }}>
                          Study Commitment: <strong>{studyHoursInput} hrs/week</strong>
                          <input
                            type="range"
                            min={5}
                            max={40}
                            step={5}
                            value={studyHoursInput}
                            onChange={e => setStudyHoursInput(Number(e.target.value))}
                          />
                        </label>

                        <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#475569' }}>
                          Target Seniority Level
                          <select
                            value={experienceLevelInput}
                            onChange={e => setExperienceLevelInput(e.target.value as any)}
                            style={{ padding: '9px 12px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                          >
                            <option value="beginner">Junior / Entry Level (0-2 yrs)</option>
                            <option value="intermediate">Mid-Level (2-5 yrs)</option>
                            <option value="advanced">Senior / Lead (5+ yrs)</option>
                          </select>
                        </label>

                        <button
                          type="button"
                          className="primary"
                          onClick={() => generateCareerRoadmap()}
                          disabled={busy || careerLoading}
                          style={{ height: 38 }}
                        >
                          {careerLoading ? <RefreshCw size={14} className="spin-slow" /> : <Sparkles size={14} />}
                          {careerLoading ? 'Analyzing…' : 'Regenerate Roadmap'}
                        </button>
                      </div>

                      {/* Optional Target Job Description input */}
                      <div style={{ marginTop: 16 }}>
                        <details style={{ fontSize: 11.5, color: '#64748b' }}>
                          <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#6d5dfc', marginBottom: 8 }}>
                            + Paste a specific job listing description for ultra-tailored ATS alignment
                          </summary>
                          <textarea
                            rows={4}
                            value={targetJobDescInput}
                            onChange={e => setTargetJobDescInput(e.target.value)}
                            placeholder="Paste job posting text here..."
                            style={{ width: '100%', borderRadius: 8, border: '1px solid #e2e8f0', padding: 10, fontSize: 11.5, fontFamily: 'inherit' }}
                          />
                        </details>
                      </div>
                    </div>

                    {/* Quick navigation to other subtabs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                      <div className="career-stat-card" style={{ cursor: 'pointer', display: 'block' }} onClick={() => setCareerSubTab('matrix')}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <div className="career-stat-icon purple"><Target size={18} /></div>
                          <strong style={{ fontSize: 14 }}>4-Way Skill Gap Matrix</strong>
                        </div>
                        <p style={{ margin: 0, fontSize: 11.5, color: '#64748b', lineHeight: 1.5 }}>
                          Review {roadmap.skillGaps.length} categorized skills. Confirm what you already know or track active learning.
                        </p>
                      </div>

                      <div className="career-stat-card" style={{ cursor: 'pointer', display: 'block' }} onClick={() => setCareerSubTab('roadmap')}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <div className="career-stat-icon emerald"><BookOpen size={18} /></div>
                          <strong style={{ fontSize: 14 }}>Weekly Milestones ({roadmap.weeklyMilestones.length} Weeks)</strong>
                        </div>
                        <p style={{ margin: 0, fontSize: 11.5, color: '#64748b', lineHeight: 1.5 }}>
                          Follow organized weekly topics with verified documentation, tutorials, and understanding quizzes.
                        </p>
                      </div>

                      <div className="career-stat-card" style={{ cursor: 'pointer', display: 'block' }} onClick={() => setCareerSubTab('projects')}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <div className="career-stat-icon amber"><Award size={18} /></div>
                          <strong style={{ fontSize: 14 }}>Practical Projects &amp; Resume Bullets</strong>
                        </div>
                        <p style={{ margin: 0, fontSize: 11.5, color: '#64748b', lineHeight: 1.5 }}>
                          Build portfolio evidence and review {roadmap.summary.pendingBulletsCount} STAR bullet suggestions ready for approval.
                        </p>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="empty-state" style={{ padding: '60px 24px' }}>
                    <div className="empty-icon"><GraduationCap size={32} /></div>
                    <h2 style={{ fontFamily: 'Manrope, sans-serif', fontSize: 20, margin: '0 0 8px' }}>
                      Analyze Your Skill Gaps &amp; Generate Learning Roadmap
                    </h2>
                    <p style={{ color: '#64748b', fontSize: 13, maxWidth: 480, margin: '0 auto 24px', lineHeight: 1.6 }}>
                      Compare your resume against real-world engineering standards, identify missing technical qualifications, and build practical projects that prove your ability.
                    </p>

                    <div style={{ maxWidth: 420, margin: '0 auto 24px', textAlign: 'left', display: 'grid', gap: 12 }}>
                      <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#475569' }}>
                        Your Target Role
                        <input
                          type="text"
                          value={targetRoleInput}
                          onChange={e => setTargetRoleInput(e.target.value)}
                          placeholder="e.g. Full Stack Developer, React Engineer, Node.js Backend..."
                          style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 13 }}
                        />
                      </label>
                      <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#475569' }}>
                        Available Study Commitment
                        <select
                          value={studyHoursInput}
                          onChange={e => setStudyHoursInput(Number(e.target.value))}
                          style={{ padding: '10px 14px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 12 }}
                        >
                          <option value={5}>5 hours/week (Light Pace)</option>
                          <option value={10}>10 hours/week (Recommended Pace)</option>
                          <option value={15}>15 hours/week (Accelerated Pace)</option>
                          <option value={20}>20+ hours/week (Immersive Bootcamp)</option>
                        </select>
                      </label>
                    </div>

                    <button
                      className="primary"
                      onClick={() => generateCareerRoadmap()}
                      disabled={careerLoading || busy}
                      style={{ padding: '12px 24px', fontSize: 13 }}
                    >
                      {careerLoading ? <RefreshCw size={16} className="spin-slow" /> : <Sparkles size={16} />}
                      {careerLoading ? 'Analyzing Resume & Market Standards…' : 'Generate Personalized Roadmap'}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* SUB-TAB 2: 4-WAY SKILL GAP MATRIX */}
            {careerSubTab === 'matrix' && roadmap && (
              <>
                <div className="matrix-filter-bar">
                  {(['all', 'missing', 'strengthen', 'demonstrated', 'optional'] as const).map(cat => {
                    const count = cat === 'all'
                      ? roadmap.skillGaps.length
                      : roadmap.skillGaps.filter(g => g.category === cat).length;
                    const label = cat === 'all'
                      ? 'All Identified Skills'
                      : cat === 'missing'
                      ? '⚠️ Not Demonstrated in Resume'
                      : cat === 'strengthen'
                      ? '⚡ Partially Demonstrated'
                      : cat === 'demonstrated'
                      ? '✓ Demonstrated in Resume'
                      : '🌟 Optional / Competitive';
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={`matrix-filter-pill ${matrixFilter === cat ? 'active' : ''}`}
                        onClick={() => setMatrixFilter(cat)}
                      >
                        {label} ({count})
                      </button>
                    );
                  })}
                </div>

                <div className="skill-matrix-grid">
                  {roadmap.skillGaps
                    .filter(g => matrixFilter === 'all' || g.category === matrixFilter)
                    .map(gap => {
                      return (
                        <div key={gap.skill} className="skill-matrix-card">
                          <div className="skill-card-top">
                            <div>
                              <h3 style={{ margin: 0, fontSize: 15, fontFamily: 'Manrope, sans-serif' }}>{gap.skill}</h3>
                              <div className="skill-badges-row">
                                <span className={`skill-badge-cat ${gap.category}`}>
                                  {gap.category === 'missing'
                                    ? 'Not Demonstrated'
                                    : gap.category === 'strengthen'
                                    ? 'Partially Demonstrated'
                                    : gap.category === 'demonstrated'
                                    ? 'Demonstrated'
                                    : 'Optional'}
                                </span>
                                <span className={`skill-badge-imp ${gap.importance}`}>
                                  {gap.importance === 'essential' ? 'Essential Core' : 'Beneficial Edge'}
                                </span>
                                <span style={{ fontSize: 10, background: '#f1f5f9', color: '#475569', padding: '3px 7px', borderRadius: 6, fontWeight: 600 }}>
                                  Target: {gap.targetProficiency.toUpperCase()}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p style={{ margin: 0, fontSize: 11.5, color: '#334155', lineHeight: 1.5 }}>
                            <strong>Why it matters:</strong> {gap.whyItMatters}
                          </p>

                          <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, fontSize: 11, color: '#64748b', lineHeight: 1.5 }}>
                            <strong>Evidence status:</strong> {gap.evidenceGap}
                          </div>

                          {/* User Proficiency Status Confirmation */}
                          <div>
                            <span style={{ display: 'block', fontSize: 10.5, fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                              Confirm Your Actual Proficiency:
                            </span>
                            <div className="skill-proficiency-selector">
                              <button
                                type="button"
                                className={`prof-btn ${gap.userProficiencyStatus === 'confirmed_known' ? 'active' : ''}`}
                                onClick={() => updateSkillStatus(gap.skill, 'confirmed_known')}
                              >
                                ✓ I Know This
                              </button>
                              <button
                                type="button"
                                className={`prof-btn ${gap.userProficiencyStatus === 'learning' ? 'active' : ''}`}
                                onClick={() => updateSkillStatus(gap.skill, 'learning')}
                              >
                                ⏳ Learning
                              </button>
                              <button
                                type="button"
                                className={`prof-btn ${gap.userProficiencyStatus === 'want_to_learn' ? 'active' : ''}`}
                                onClick={() => updateSkillStatus(gap.skill, 'want_to_learn')}
                              >
                                🎯 Want to Learn
                              </button>
                            </div>
                          </div>

                          {/* Evidence link input */}
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="text"
                              placeholder="Attach GitHub project demo or portfolio link..."
                              defaultValue={gap.evidenceLink || ''}
                              onChange={e => setSkillEvidenceLinkInputs(prev => ({ ...prev, [gap.skill]: e.target.value }))}
                              style={{ flex: 1, padding: '7px 10px', fontSize: 11, borderRadius: 6, border: '1px solid #cbd5e1' }}
                            />
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => updateSkillStatus(gap.skill, gap.userProficiencyStatus, skillEvidenceLinkInputs[gap.skill])}
                              style={{ padding: '7px 10px', fontSize: 11 }}
                            >
                              Save Link
                            </button>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 6, borderTop: '1px solid #f1f5f9' }}>
                            <span style={{ fontSize: 10.5, color: '#64748b' }}>
                              Est. study time: <strong>~{gap.learningPath.estimatedHours} hrs</strong>
                            </span>
                            <button
                              type="button"
                              className="text-action"
                              style={{ fontSize: 11 }}
                              onClick={() => setCareerSubTab('roadmap')}
                            >
                              View Learning Path →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </>
            )}

            {/* SUB-TAB 3: WEEKLY ROADMAP ("LEARN MISSING SKILLS") */}
            {careerSubTab === 'roadmap' && roadmap && (
              <div className="roadmap-timeline">
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="career-stat-icon emerald" style={{ width: 36, height: 36 }}><Clock size={18} /></div>
                    <div>
                      <strong style={{ display: 'block', fontSize: 12 }}>
                        Targeting {roadmap.studyHoursPerWeek} hrs/week across {roadmap.weeklyMilestones.length} weekly milestones
                      </strong>
                      <span style={{ fontSize: 11, color: '#64748b' }}>
                        Time estimates are projections to help pace your study schedule. Mark topics as you progress to track milestones.
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#059669' }}>
                    {roadmap.summary.completionPercentage}% Overall Progress
                  </div>
                </div>

                {roadmap.weeklyMilestones.map(week => (
                  <div key={week.weekNumber} className="roadmap-milestone-card">
                    <div className="roadmap-milestone-header">
                      <div>
                        <span style={{ fontSize: 10, fontWeight: 800, color: '#6d5dfc', letterSpacing: 1, textTransform: 'uppercase' }}>
                          WEEK {week.weekNumber}
                        </span>
                        <h3 style={{ margin: '2px 0 0', fontSize: 16, fontFamily: 'Manrope, sans-serif' }}>
                          {week.theme}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ background: '#f1f5f9', color: '#475569', fontSize: 11, padding: '4px 10px', borderRadius: 20, fontWeight: 600 }}>
                          ~{week.estimatedHours} hrs estimated
                        </span>
                      </div>
                    </div>

                    {/* Topics Checklist */}
                    <div className="roadmap-topics-list">
                      {week.topics.map(topic => (
                        <div key={topic.id} className="topic-item-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                            <button
                              type="button"
                              onClick={() => updateTopicProgress(topic.id, topic.status)}
                              style={{ background: 'transparent', border: 0, padding: 0, cursor: 'pointer', color: topic.status === 'completed' ? '#059669' : '#94a3b8' }}
                              aria-label={`Toggle status for ${topic.title}`}
                            >
                              {topic.status === 'completed' ? <CheckSquare size={18} /> : <Square size={18} />}
                            </button>
                            <div>
                              <strong style={{ display: 'block', fontSize: 12, textDecoration: topic.status === 'completed' ? 'line-through' : 'none', color: topic.status === 'completed' ? '#64748b' : '#1e293b' }}>
                                {topic.title}
                              </strong>
                              <span style={{ fontSize: 10.5, color: '#64748b' }}>{topic.description}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`topic-status-pill ${topic.status}`}
                            onClick={() => updateTopicProgress(topic.id, topic.status)}
                            title="Click to cycle status"
                          >
                            {topic.status === 'completed' ? '✓ Completed' : topic.status === 'in_progress' ? '⏳ In Progress' : '○ Not Started'}
                          </button>
                        </div>
                      ))}
                    </div>

                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: 12, fontSize: 11.5, color: '#1e40af', marginBottom: 14 }}>
                      🎯 <strong>Weekly Hands-On Milestone:</strong> {week.practicalMilestone}
                    </div>

                    {/* Curated Resources for skills referenced in this week */}
                    {roadmap.skillGaps.slice(0, 2).map(gap => (
                      <div key={gap.skill} style={{ marginTop: 12 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                          Official Learning Resources &amp; Documentation for {gap.skill}:
                        </span>
                        <div className="learning-resources-grid">
                          {gap.learningPath.resources.map((res, idx) => (
                            <a
                              key={idx}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="learning-resource-card"
                            >
                              <div>
                                <strong style={{ display: 'block', fontSize: 11.5 }}>{res.title}</strong>
                                <span style={{ fontSize: 10, color: '#64748b' }}>{res.platform} · {res.type}</span>
                              </div>
                              <ExternalLink size={14} style={{ color: '#6d5dfc', flexShrink: 0 }} />
                            </a>
                          ))}
                        </div>

                        {/* Interactive Quiz Assessment */}
                        {gap.learningPath.assessment && gap.learningPath.assessment.length > 0 && (
                          <div className="quiz-container">
                            <span style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <HelpCircle size={14} style={{ color: '#6d5dfc' }} /> Quick Assessment: {gap.learningPath.assessment[0].question}
                            </span>
                            <div style={{ marginTop: 8 }}>
                              {gap.learningPath.assessment[0].options.map((opt, oIdx) => {
                                const qKey = `${gap.skill}-0`;
                                const selectedIdx = assessmentAnswers[qKey];
                                const isCorrect = oIdx === gap.learningPath.assessment[0].answerIndex;
                                const isChosen = selectedIdx === oIdx;
                                return (
                                  <button
                                    key={oIdx}
                                    type="button"
                                    className={`quiz-option-btn ${isChosen ? (isCorrect ? 'correct' : 'incorrect') : ''}`}
                                    onClick={() => setAssessmentAnswers(prev => ({ ...prev, [qKey]: oIdx }))}
                                  >
                                    {String.fromCharCode(65 + oIdx)}. {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {assessmentAnswers[`${gap.skill}-0`] !== undefined && (
                              <div style={{ marginTop: 8, fontSize: 10.5, color: '#334155', background: '#ffffff', padding: 8, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                💡 <strong>Explanation:</strong> {gap.learningPath.assessment[0].explanation}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* SUB-TAB 4: PRACTICAL PROJECTS & RESUME BULLETS */}
            {careerSubTab === 'projects' && roadmap && (
              <div>
                <div style={{ background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 12, padding: 14, marginBottom: 20 }}>
                  <h3 style={{ margin: '0 0 4px', fontSize: 14, color: '#4c1d95' }}>
                    Portfolio Evidence &amp; Honest Resume Enhancements
                  </h3>
                  <p style={{ margin: 0, fontSize: 11.5, color: '#5b21b6', lineHeight: 1.5 }}>
                    ResumeIQ never automatically adds unverified qualifications. Complete a practical project first, attach your repository evidence, then review and approve the suggested STAR bullet for your active resume.
                  </p>
                </div>

                {roadmap.skillGaps.map(gap => (
                  <div key={gap.skill} className="project-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <span style={{ fontSize: 10, fontWeight: 700, color: '#6d5dfc', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                          PRACTICAL PORTFOLIO PROJECT FOR {gap.skill.toUpperCase()}
                        </span>
                        <h3 style={{ margin: '3px 0 0', fontSize: 16, fontFamily: 'Manrope, sans-serif' }}>
                          {gap.practicalProject.title}
                        </h3>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <select
                          value={gap.practicalProject.status}
                          onChange={e => updateProjectProgress(gap.skill, e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 11.5, fontWeight: 600 }}
                        >
                          <option value="not_started">Project: Not Started</option>
                          <option value="in_progress">Project: In Progress</option>
                          <option value="completed">Project: Completed</option>
                        </select>
                      </div>
                    </div>

                    <p style={{ fontSize: 12, color: '#334155', lineHeight: 1.6, margin: '12px 0' }}>
                      <strong>Objective:</strong> {gap.practicalProject.objective}
                    </p>

                    <div className="project-checklist-box">
                      <strong style={{ display: 'block', fontSize: 11.5, color: '#166534', marginBottom: 6 }}>
                        Acceptance Criteria &amp; Expected Deliverables:
                      </strong>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#14532d', lineHeight: 1.6 }}>
                        {gap.practicalProject.acceptanceCriteria.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Step-by-Step Implementation */}
                    <div style={{ marginBottom: 14 }}>
                      <strong style={{ display: 'block', fontSize: 11.5, color: '#1e293b', marginBottom: 6 }}>
                        Step-by-Step Implementation:
                      </strong>
                      <ol style={{ margin: 0, paddingLeft: 18, fontSize: 11, color: '#475569', lineHeight: 1.6 }}>
                        {gap.practicalProject.steps.map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ol>
                    </div>

                    {/* GitHub Guidance & Project Repo URL Input */}
                    <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 14 }}>
                      <span style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                        GitHub Portfolio Guidance:
                      </span>
                      <p style={{ margin: '0 0 10px', fontSize: 11, color: '#64748b' }}>
                        {gap.practicalProject.githubGuidance}
                      </p>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <input
                          type="text"
                          placeholder="https://github.com/your-username/project-repo"
                          defaultValue={gap.practicalProject.projectUrl || ''}
                          onChange={e => setProjectUrlInputs(prev => ({ ...prev, [gap.skill]: e.target.value }))}
                          style={{ flex: 1, padding: '7px 10px', fontSize: 11, borderRadius: 6, border: '1px solid #cbd5e1' }}
                        />
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => updateProjectProgress(gap.skill, gap.practicalProject.status, projectUrlInputs[gap.skill])}
                          style={{ padding: '7px 12px', fontSize: 11 }}
                        >
                          Save Repo URL
                        </button>
                      </div>
                    </div>

                    {/* Ready to Add to Resume Checklist & STAR Bullet Approval */}
                    <div className="suggested-bullet-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <strong style={{ fontSize: 12, color: '#6b21a8', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle2 size={15} /> Ready to Add to Resume? (STAR Rubric Suggestion)
                        </strong>
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 6, fontWeight: 700, textTransform: 'uppercase', background: gap.suggestedBullet.status === 'applied' ? '#dcfce7' : '#f3e8ff', color: gap.suggestedBullet.status === 'applied' ? '#15803d' : '#7e22ce' }}>
                          {gap.suggestedBullet.status === 'applied' ? 'Applied to Resume' : 'Pending Review'}
                        </span>
                      </div>

                      <p style={{ fontSize: 11, color: '#581c87', margin: '0 0 10px', lineHeight: 1.5 }}>
                        {gap.suggestedBullet.explanation}
                      </p>

                      {editingBulletSkill === gap.skill ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          <textarea
                            rows={3}
                            value={editedBulletText}
                            onChange={e => setEditedBulletText(e.target.value)}
                            style={{ width: '100%', borderRadius: 8, border: '1px solid #c084fc', padding: 8, fontSize: 11.5, fontFamily: 'inherit' }}
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="primary"
                              onClick={() => approveResumeBullet(gap.skill, 'approve', editedBulletText)}
                              disabled={busy}
                              style={{ fontSize: 11, padding: '6px 12px' }}
                            >
                              Approve &amp; Add Custom Bullet
                            </button>
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => setEditingBulletSkill(null)}
                              style={{ fontSize: 11, padding: '6px 10px' }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <blockquote style={{ margin: '0 0 10px', padding: '8px 12px', background: '#ffffff', borderLeft: '3px solid #9333ea', borderRadius: 4, fontSize: 11.5, color: '#1e293b', fontStyle: 'italic' }}>
                            "{gap.suggestedBullet.bullet}"
                          </blockquote>

                          {gap.suggestedBullet.status !== 'applied' && (
                            <div className="bullet-action-buttons">
                              <button
                                type="button"
                                className="primary"
                                onClick={() => approveResumeBullet(gap.skill, 'approve')}
                                disabled={busy}
                                style={{ fontSize: 11, padding: '7px 14px' }}
                              >
                                <Check size={14} /> Approve &amp; Add to Active Resume
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                onClick={() => {
                                  setEditingBulletSkill(gap.skill);
                                  setEditedBulletText(gap.suggestedBullet.bullet);
                                }}
                                style={{ fontSize: 11, padding: '7px 12px' }}
                              >
                                <Edit3 size={13} /> Edit Bullet First
                              </button>
                              <button
                                type="button"
                                className="secondary"
                                onClick={() => approveResumeBullet(gap.skill, 'reject')}
                                disabled={busy}
                                style={{ fontSize: 11, padding: '7px 10px', color: '#dc2626' }}
                              >
                                Reject
                              </button>
                            </div>
                          )}

                          {gap.suggestedBullet.status === 'applied' && (
                            <div style={{ marginTop: 8 }}>
                              <button
                                type="button"
                                className="secondary"
                                onClick={() => navigateToBuilder(currentId || undefined)}
                                style={{ fontSize: 11, padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                              >
                                <Edit3 size={13} /> View in Resume Builder
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* LOCATION PREFERENCES MODAL */}
        {jobPrefModalOpen && (
          <div
            className="pref-modal-backdrop"
            onClick={() => setJobPrefModalOpen(false)}
            role="presentation"
            onKeyDown={e => {
              if (e.key === 'Escape') setJobPrefModalOpen(false);
            }}
          >
            <div
              className="pref-modal-card"
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="pref-modal-title"
            >
              <div className="pref-modal-header">
                <div>
                  <h2 id="pref-modal-title">Location & Work Mode Preferences</h2>
                  <p>Customize your search area and preferred employment style.</p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setJobPrefModalOpen(false)}
                  aria-label="Close preferences modal"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="pref-modal-body">
                {/* Geolocation Option */}
                <div className="geolocation-action-box">
                  <div>
                    <strong style={{ display: 'block', fontSize: 12, color: '#1e293b' }}>
                      <Navigation size={13} style={{ display: 'inline', verticalAlign: 'text-bottom', marginRight: 4, color: '#6d5dfc' }} />
                      Auto-detect Preferred City
                    </strong>
                    <span>Use browser location to set your city. Precise coordinates are never stored.</span>
                  </div>
                  <button
                    type="button"
                    className="secondary"
                    onClick={handleBrowserGeolocation}
                    disabled={geoLocating}
                    style={{ flexShrink: 0, padding: '7px 12px' }}
                  >
                    {geoLocating ? <RefreshCw size={13} className="spin-slow" /> : <Navigation size={13} />}
                    {geoLocating ? 'Detecting…' : 'Detect City'}
                  </button>
                </div>

                {/* City, State, Country inputs */}
                <div className="form-grid" style={{ marginBottom: 0 }}>
                  <label>
                    Preferred City
                    <input
                      type="text"
                      placeholder="e.g. San Francisco, Bangalore, London"
                      value={jobPreference.city}
                      onChange={e => setJobPreference(p => ({ ...p, city: e.target.value }))}
                    />
                  </label>
                  <label>
                    State / Province
                    <input
                      type="text"
                      placeholder="e.g. CA, Karnataka, England"
                      value={jobPreference.state}
                      onChange={e => setJobPreference(p => ({ ...p, state: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="form-grid" style={{ marginBottom: 0 }}>
                  <label>
                    Country Code or Name
                    <input
                      type="text"
                      placeholder="e.g. US, IN, UK, DE"
                      value={jobPreference.country}
                      onChange={e => setJobPreference(p => ({ ...p, country: e.target.value }))}
                    />
                  </label>
                  <label>
                    Search Radius: {jobPreference.radiusMiles} miles
                    <input
                      type="range"
                      min={5}
                      max={150}
                      step={5}
                      value={jobPreference.radiusMiles}
                      onChange={e => setJobPreference(p => ({ ...p, radiusMiles: Number(e.target.value) }))}
                    />
                  </label>
                </div>

                {/* Work Modes */}
                <div style={{ display: 'grid', gap: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#555770' }}>Preferred Work Modes</span>
                  <div className="work-modes-selector">
                    {(['remote', 'hybrid', 'on-site'] as const).map(mode => {
                      const isSelected = jobPreference.workModes.includes(mode);
                      return (
                        <button
                          key={mode}
                          type="button"
                          className={`work-mode-check-pill ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            setJobPreference(p => {
                              const exists = p.workModes.includes(mode);
                              const next = exists
                                ? p.workModes.filter(m => m !== mode)
                                : [...p.workModes, mode];
                              return { ...p, workModes: next.length > 0 ? next : [mode] };
                            });
                          }}
                        >
                          {mode === 'remote' ? '🌐 Remote' : mode === 'hybrid' ? '🏢 Hybrid' : '📍 On-site'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Experience Level */}
                <label style={{ display: 'grid', gap: 6, fontSize: 11, fontWeight: 700, color: '#555770' }}>
                  Target Seniority / Level
                  <select
                    className="filter-select"
                    value={jobPreference.experienceLevel}
                    onChange={e => setJobPreference(p => ({ ...p, experienceLevel: e.target.value as any }))}
                  >
                    <option value="all">All Seniority Levels</option>
                    <option value="entry">Entry Level / Junior (0-2 yrs)</option>
                    <option value="mid">Mid Level (2-5 yrs)</option>
                    <option value="senior">Senior Level (5-8 yrs)</option>
                    <option value="lead">Lead / Principal (8+ yrs)</option>
                  </select>
                </label>
              </div>

              <div className="pref-modal-footer">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    const defaultPref: JobPreferenceData = {
                      city: '',
                      state: '',
                      country: '',
                      radiusMiles: 25,
                      workModes: ['remote', 'hybrid', 'on-site'],
                      preferredRoles: [],
                      experienceLevel: 'all',
                      geoShared: false
                    };
                    saveLocationPreferences(defaultPref);
                  }}
                  disabled={busy}
                >
                  Reset Defaults
                </button>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setJobPrefModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => saveLocationPreferences(jobPreference)}
                    disabled={busy}
                  >
                    <CheckCircle2 size={15} /> Save Preferences
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="app-footer">
          ResumeIQ <span>·</span> Built for your next opportunity <span>·</span> Your story, your future
        </footer>

        {/* PRIVACY & DATA CONTROLS MODAL */}
        {privacyOpen && (
          <div
            className="modal-backdrop"
            onClick={() => setPrivacyOpen(false)}
            role="presentation"
            onKeyDown={e => {
              if (e.key === 'Escape') setPrivacyOpen(false);
            }}
          >
            <div
              className="modal-card"
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="privacy-modal-title"
            >
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="stat-icon lavender">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h2 id="privacy-modal-title" style={{ margin: 0, fontSize: 16 }}>
                      Privacy & Data Controls
                    </h2>
                    <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>
                      GDPR & CCPA Compliant Data Portability and Erasure
                    </p>
                  </div>
                </div>
                <button
                  className="icon-btn"
                  aria-label="Close dialog"
                  onClick={() => setPrivacyOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="modal-body">
                <div className="privacy-guarantees">
                  <div className="privacy-guarantee">
                    <CheckCircle2 size={16} style={{ color: '#4f46e5', flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <strong>Account Isolation & Ownership</strong>
                      <div style={{ fontSize: 10.5, color: '#4338ca', marginTop: 2 }}>
                        Resumes and analysis results are strictly private and accessible only via your authenticated session.
                      </div>
                    </div>
                  </div>
                  <div className="privacy-guarantee">
                    <CheckCircle2 size={16} style={{ color: '#4f46e5', flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <strong>Zero Secret Leakage</strong>
                      <div style={{ fontSize: 10.5, color: '#4338ca', marginTop: 2 }}>
                        AI keys and sensitive tokens are kept strictly server-side and never bundled into frontend assets.
                      </div>
                    </div>
                  </div>
                  <div className="privacy-guarantee">
                    <CheckCircle2 size={16} style={{ color: '#4f46e5', flexShrink: 0, marginTop: 1 }} />
                    <div>
                      <strong>In-Memory File Processing</strong>
                      <div style={{ fontSize: 10.5, color: '#4338ca', marginTop: 2 }}>
                        Uploaded PDF and DOCX files are parsed in temporary memory buffers and never written to permanent disk storage.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 1: Data Portability Export */}
                <div className="privacy-box">
                  <h3>
                    <FileJson size={16} style={{ color: '#6d5dfc' }} />
                    Export Your Data (GDPR Article 20)
                  </h3>
                  <p>
                    Download a complete, machine-readable JSON archive of your account profile, metadata, and all saved resumes.
                  </p>
                  <div>
                    <button
                      className="secondary"
                      onClick={exportAccountData}
                      disabled={busy}
                      style={{ fontSize: 11 }}
                    >
                      <Download size={15} /> Export Account Data (JSON)
                    </button>
                  </div>
                </div>

                {/* Section 2: Account Deletion */}
                <div className="privacy-box danger">
                  <h3>
                    <Trash2 size={16} style={{ color: '#dc2626' }} />
                    Permanent Data Deletion (Right to be Forgotten)
                  </h3>
                  <p>
                    Permanently delete your user profile, credentials, and all resumes from our database. This operation is immediate and cannot be undone.
                  </p>
                  <div>
                    {!deleteConfirmStep ? (
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => {
                          setDeleteConfirmStep(true);
                          setDeleteConfirmText('');
                        }}
                        disabled={busy}
                      >
                        <Trash2 size={14} /> Delete Account & Resumes
                      </button>
                    ) : (
                      <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 8, padding: 12, marginTop: 10 }}>
                        <p style={{ margin: '0 0 8px', fontSize: 11.5, color: '#9f1239', fontWeight: 600 }}>
                          ⚠️ Please type <code style={{ background: '#ffe4e6', padding: '1px 5px', borderRadius: 3 }}>DELETE</code> below to confirm permanent removal:
                        </p>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            value={deleteConfirmText}
                            onChange={e => setDeleteConfirmText(e.target.value)}
                            placeholder="Type DELETE"
                            style={{ padding: '7px 10px', fontSize: 12, border: '1px solid #fda4af', borderRadius: 6, flex: 1, minWidth: 120 }}
                            autoFocus
                          />
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={deleteAccount}
                            disabled={busy || deleteConfirmText.trim() !== 'DELETE'}
                            style={{ padding: '7px 14px', fontSize: 11.5, opacity: deleteConfirmText.trim() !== 'DELETE' ? 0.5 : 1 }}
                          >
                            {busy ? 'Deleting…' : 'Permanently Delete'}
                          </button>
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => {
                              setDeleteConfirmStep(false);
                              setDeleteConfirmText('');
                            }}
                            disabled={busy}
                            style={{ padding: '7px 12px', fontSize: 11.5 }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GOOGLE DRIVE & GOOGLE DOCS EXPORT MODAL */}
        {driveModalOpen && (
          <div
            className="modal-backdrop"
            onClick={() => setDriveModalOpen(false)}
            role="presentation"
            onKeyDown={e => {
              if (e.key === 'Escape') setDriveModalOpen(false);
            }}
          >
            <div
              className="modal-card"
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="drive-modal-title"
              style={{ maxWidth: 480 }}
            >
              <div className="modal-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: '#e8f0fe', color: '#1a73e8', display: 'grid', placeItems: 'center' }}>
                    <Cloud size={20} />
                  </div>
                  <div>
                    <h2 id="drive-modal-title" style={{ margin: 0, fontSize: 16 }}>
                      Export to Google Drive
                    </h2>
                    <p style={{ margin: 0, fontSize: 11, color: '#5f6368' }}>
                      Open &amp; edit your resume in Google Drive / Docs
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setDriveModalOpen(false)}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="modal-body" style={{ padding: 22, display: 'grid', gap: 16 }}>
                <div style={{ background: '#f8fafd', border: '1px solid #d2e3fc', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#1a73e8', fontWeight: 700, fontSize: 12, marginBottom: 4 }}>
                    <CheckCircle2 size={16} /> Resume file ready: {lastExportedFile || 'resume.pdf'}
                  </div>
                  <p style={{ margin: 0, fontSize: 11.5, color: '#3c4043', lineHeight: 1.5 }}>
                    Your resume has been downloaded to your computer's <strong>Downloads</strong> folder. You can upload it directly to Google Drive or edit it in Google Docs.
                  </p>
                </div>

                <div style={{ display: 'grid', gap: 10 }}>
                  <button
                    type="button"
                    className="primary full"
                    style={{ background: '#1a73e8', borderColor: '#1a73e8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    onClick={() => window.open('https://drive.google.com/drive/my-drive', '_blank')}
                  >
                    <Cloud size={16} /> Open Google Drive Uploads <ExternalLink size={14} />
                  </button>
                  <button
                    type="button"
                    className="secondary full"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    onClick={() => window.open('https://docs.google.com/document/create', '_blank')}
                  >
                    <FileText size={16} /> Open New Google Doc <ExternalLink size={14} />
                  </button>
                  <button
                    type="button"
                    className="secondary full"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    onClick={() => downloadDocx()}
                  >
                    <FileDown size={16} /> Also Download as MS Word (.docx)
                  </button>
                </div>

                <div style={{ fontSize: 11, color: '#70757a', lineHeight: 1.5, background: '#f8f9fa', padding: 10, borderRadius: 8 }}>
                  💡 <strong>Quick tip:</strong> In Google Drive, simply drag the downloaded file into the browser window or click <em>New &gt; File upload</em> to store and share it!
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// 5 DISTINCT PROFESSIONAL & 100% ATS-FRIENDLY TEMPLATES
function ResumePreview({ resume }: { resume: Partial<Resume> }) {
  const p = resume.profile || ({} as ResumeProfile);
  const t = resume.template || 'ats';
  const contacts = [p.email, p.phone, p.location, p.linkedin, p.github, p.website].filter(Boolean);

  const initials = (p.fullName || 'JD')
    .split(' ')
    .filter(Boolean)
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'JD';

  // TEMPLATE 4: EXECUTIVE (Two-Column Navy Sidebar Layout as shown in user screenshot)
  if (t === 'executive') {
    return (
      <article className="resume-paper executive" id="resume-document">
        <aside className="exec-sidebar">
          <div className="exec-avatar">{initials}</div>

          <h2>CONTACT</h2>
          <div className="exec-contact-list">
            <p className="exec-contact-item">{p.email || 'email@example.com'}</p>
            <p className="exec-contact-item">{p.phone || '+1 (555) 019-2834'}</p>
            <p className="exec-contact-item">{p.location || 'San Francisco, CA'}</p>
            {p.linkedin && <p className="exec-contact-item">{p.linkedin}</p>}
            {p.github && <p className="exec-contact-item">{p.github}</p>}
            {p.website && <p className="exec-contact-item">{p.website}</p>}
          </div>

          {(resume.skills || []).length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h2>COMPETENCIES</h2>
              <div className="exec-skill-chips">
                {resume.skills?.map((sk, i) => (
                  <span key={i} className="exec-skill-pill">
                    {sk}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(resume.education || []).length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h2>EDUCATION</h2>
              {resume.education?.map((edItem, i) => {
                const ed = normalizeEducation(edItem);
                return (
                  <div key={i} className="exec-edu-item">
                    <strong className="exec-edu-degree">{ed.degree}</strong>
                    <div className="exec-edu-school">{ed.school}</div>
                    {ed.dates && <div className="exec-edu-dates">{ed.dates}</div>}
                  </div>
                );
              })}
            </div>
          )}
        </aside>

        <main className="exec-main">
          <h1>{p.fullName || 'Your Name'}</h1>
          <h3>{p.headline || 'Executive Leadership & Technical Architecture'}</h3>

          {resume.summary && (
            <section style={{ marginBottom: 14 }}>
              <h2>EXECUTIVE SUMMARY</h2>
              <p className="exec-summary-text">{resume.summary}</p>
            </section>
          )}

          {(resume.experience || []).length > 0 && (
            <section style={{ marginBottom: 14 }}>
              <h2>PROFESSIONAL EXPERIENCE</h2>
              {resume.experience?.map((exp, i) => (
                <div key={i} className="resume-item" style={{ marginBottom: 12 }}>
                  <div
                    className="item-header"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}
                  >
                    <strong className="item-title" style={{ fontSize: '10.5px', color: '#0f172a' }}>{exp.role}</strong>
                    <span className="item-date" style={{ fontSize: '9px', color: '#64748b' }}>{exp.dates}</span>
                  </div>
                  <div
                    className="item-sub"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 4 }}
                  >
                    <span className="item-company" style={{ fontSize: '9.5px', color: '#2563eb', fontWeight: 600, fontStyle: 'normal' }}>
                      {exp.company}
                    </span>
                    <span className="item-location" style={{ fontSize: '9px', color: '#64748b' }}>{exp.location}</span>
                  </div>
                  {exp.bullets && exp.bullets.length > 0 && (
                    <ul style={{ margin: '2px 0 0 14px', padding: 0 }}>
                      {exp.bullets.filter(Boolean).map((b, bIdx) => (
                        <li key={bIdx} style={{ fontSize: 9, lineHeight: 1.5, color: '#334155', marginBottom: 2 }}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </section>
          )}

          {(resume.projects || []).length > 0 && (
            <section style={{ marginBottom: 10 }}>
              <h2>STRATEGIC PROJECTS</h2>
              {resume.projects?.map((prItem, i) => {
                const pr = normalizeProject(prItem);
                return (
                  <div key={i} className="resume-item" style={{ marginBottom: 8 }}>
                    <div
                      className="item-header"
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}
                    >
                      <strong className="item-title" style={{ fontSize: '10px', color: '#0f172a' }}>
                        {pr.name}{pr.role ? ` — ${pr.role}` : ''}
                      </strong>
                      <span className="item-date" style={{ fontSize: '9px', color: '#64748b' }}>{pr.dates}</span>
                    </div>
                    {pr.link && (
                      <div className="item-link" style={{ fontSize: '8.5px', color: '#2563eb', margin: '1px 0' }}>{pr.link}</div>
                    )}
                    {pr.description && <p className="item-desc" style={{ margin: '2px 0', fontSize: '9px', color: '#475569' }}>{pr.description}</p>}
                    {pr.bullets && pr.bullets.length > 0 && (
                      <ul style={{ margin: '2px 0 0 14px', padding: 0 }}>
                        {pr.bullets.filter(Boolean).map((b, bIdx) => (
                          <li key={bIdx} style={{ fontSize: 8.5, lineHeight: 1.45, color: '#475569', marginBottom: 2 }}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </main>
      </article>
    );
  }

  // TEMPLATES 1, 2, 3, 5 (Single-column ATS Gold layouts: 'ats', 'modern', 'minimal', 'tech')
  return (
    <article className={`resume-paper ${t}`} id="resume-document">
      {/* HEADER SECTION */}
      <header className="resume-header">
        <h1>{p.fullName || 'Your Name'}</h1>
        <h3 className={t === 'ats' ? 'ats-headline' : ''}>{p.headline || 'Professional Title'}</h3>
        <p className="contact-line">
          {contacts.join('  •  ') || 'email@example.com  •  +1 (555) 019-2834  •  Location'}
        </p>
      </header>

      {/* PROFESSIONAL SUMMARY */}
      {resume.summary && (
        <section className="resume-section section-summary">
          <h2>Professional Summary</h2>
          <p>{resume.summary}</p>
        </section>
      )}

      {/* CORE COMPETENCIES / SKILLS */}
      {(resume.skills || []).length > 0 && (
        <section className="resume-section section-skills">
          <h2>
            {t === 'tech'
              ? 'Technical Skills & Tooling'
              : 'Core Competencies'}
          </h2>
          {t === 'modern' ? (
            <div className="skill-pills-display">
              {resume.skills?.map((sk, i) => (
                <span className="skill-pill" key={i}>
                  {sk}
                </span>
              ))}
            </div>
          ) : t === 'tech' ? (
            <div className="tech-skills-display">
              {resume.skills?.map((sk, i) => (
                <span className="tech-skill-pill" key={i}>
                  {sk}
                </span>
              ))}
            </div>
          ) : (
            <p className="ats-skills-line">{resume.skills?.join('  •  ')}</p>
          )}
        </section>
      )}

      {/* WORK EXPERIENCE */}
      {(resume.experience || []).length > 0 && (
        <section className="resume-section section-experience">
          <h2>Work Experience</h2>
          {resume.experience?.map((exp, i) => (
            <div key={i} className="resume-item" style={{ marginBottom: 12 }}>
              <div
                className="item-header"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}
              >
                <strong className="item-title">{exp.role || 'Position Title'}</strong>
                <span className="item-date">{exp.dates}</span>
              </div>
              <div
                className="item-sub"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}
              >
                <span className="item-company">{exp.company}</span>
                <span className="item-location">{exp.location}</span>
              </div>
              {exp.bullets && exp.bullets.length > 0 && (
                <ul>
                  {exp.bullets.filter(Boolean).map((b, bIdx) => (
                    <li key={bIdx}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {/* EDUCATION */}
      {(resume.education || []).length > 0 && (
        <section className="resume-section section-education">
          <h2>Education</h2>
          {resume.education?.map((edItem, i) => {
            const ed = normalizeEducation(edItem);
            return (
              <div key={i} className="resume-item" style={{ marginBottom: 8 }}>
                <div
                  className="item-header"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}
                >
                  <strong className="item-title">{ed.degree || 'Degree Program'}</strong>
                  <span className="item-date">{ed.dates}</span>
                </div>
                <div
                  className="item-sub"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}
                >
                  <span className="item-company">{ed.school}</span>
                  <span className="item-location">{ed.location}</span>
                </div>
                {ed.details && <p className="item-details" style={{ margin: '2px 0 0', color: '#4b5563', fontSize: 9 }}>{ed.details}</p>}
              </div>
            );
          })}
        </section>
      )}

      {/* NOTABLE PROJECTS */}
      {(resume.projects || []).length > 0 && (
        <section className="resume-section section-projects">
          <h2>Notable Projects</h2>
          {resume.projects?.map((prItem, i) => {
            const pr = normalizeProject(prItem);
            return (
              <div key={i} className="resume-item" style={{ marginBottom: 8 }}>
                <div
                  className="item-header"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}
                >
                  <strong className="item-title">
                    {pr.name}
                    {pr.role ? ` — ${pr.role}` : ''}
                  </strong>
                  <span className="item-date">{pr.dates}</span>
                </div>
                {pr.link && (
                  <div className="item-link" style={{ fontSize: 8.5, color: '#4f46e5', margin: '1px 0' }}>{pr.link}</div>
                )}
                {pr.description && <p className="item-desc" style={{ margin: '2px 0', fontSize: 9 }}>{pr.description}</p>}
                {pr.bullets && pr.bullets.length > 0 && (
                  <ul>
                    {pr.bullets.filter(Boolean).map((b, bIdx) => (
                      <li key={bIdx}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>
      )}
    </article>
  );
}
