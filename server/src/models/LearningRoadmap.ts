import mongoose, { Document, Schema } from 'mongoose';

export type SkillCategory = 'demonstrated' | 'missing' | 'strengthen' | 'optional';
export type UserProficiency = 'unconfirmed' | 'confirmed_known' | 'learning' | 'want_to_learn';
export type ItemStatus = 'not_started' | 'in_progress' | 'completed';

export interface ILearningResource {
  title: string;
  url: string;
  platform: string;
  isFree: boolean;
  type: 'documentation' | 'tutorial' | 'course' | 'interactive';
}

export interface IAssessmentItem {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface IChecklistItem {
  id: string;
  item: string;
  completed: boolean;
}

export interface IPracticalProject {
  title: string;
  objective: string;
  acceptanceCriteria: string[];
  suggestedTechnologies: string[];
  steps: string[];
  testingDeploymentTips: string[];
  githubGuidance: string;
  status: ItemStatus;
  projectUrl?: string;
}

export interface ISuggestedBullet {
  bullet: string;
  explanation: string;
  status: 'pending' | 'approved' | 'rejected' | 'applied';
  appliedAt?: Date;
}

export interface ISkillGap {
  skill: string;
  category: SkillCategory;
  userProficiencyStatus: UserProficiency;
  importance: 'essential' | 'beneficial';
  targetProficiency: 'beginner' | 'intermediate' | 'advanced';
  whyItMatters: string;
  jobContext: string;
  evidenceGap: string;
  evidenceLink?: string;
  confirmedAt?: Date;
  learningPath: {
    objectives: string[];
    resources: ILearningResource[];
    handsOnTasks: string[];
    estimatedHours: number;
    checklist: IChecklistItem[];
    assessment: IAssessmentItem[];
  };
  practicalProject: IPracticalProject;
  suggestedBullet: ISuggestedBullet;
}

export interface IWeeklyMilestone {
  weekNumber: number;
  theme: string;
  topics: Array<{
    id: string;
    title: string;
    description: string;
    status: ItemStatus;
  }>;
  practicalMilestone: string;
  estimatedHours: number;
}

export interface ILearningRoadmap extends Document {
  userId: mongoose.Types.ObjectId;
  resumeId?: mongoose.Types.ObjectId;
  targetRole: string;
  targetJobTitle?: string;
  targetJobDescription?: string;
  studyHoursPerWeek: number;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  currentAtsScore: number;
  skillGaps: ISkillGap[];
  weeklyMilestones: IWeeklyMilestone[];
  summary: {
    totalMilestones: number;
    completedMilestones: number;
    completionPercentage: number;
    confirmedSkillsCount: number;
    projectsCompletedCount: number;
    pendingBulletsCount: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const LearningRoadmapSchema = new Schema<ILearningRoadmap>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume' },
    targetRole: { type: String, required: true },
    targetJobTitle: { type: String, default: '' },
    targetJobDescription: { type: String, default: '' },
    studyHoursPerWeek: { type: Number, default: 10 },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'intermediate'
    },
    currentAtsScore: { type: Number, default: 0 },
    skillGaps: [
      {
        skill: { type: String, required: true },
        category: {
          type: String,
          enum: ['demonstrated', 'missing', 'strengthen', 'optional'],
          required: true
        },
        userProficiencyStatus: {
          type: String,
          enum: ['unconfirmed', 'confirmed_known', 'learning', 'want_to_learn'],
          default: 'unconfirmed'
        },
        importance: { type: String, enum: ['essential', 'beneficial'], default: 'essential' },
        targetProficiency: {
          type: String,
          enum: ['beginner', 'intermediate', 'advanced'],
          default: 'intermediate'
        },
        whyItMatters: { type: String, default: '' },
        jobContext: { type: String, default: '' },
        evidenceGap: { type: String, default: '' },
        evidenceLink: { type: String, default: '' },
        confirmedAt: { type: Date },
        learningPath: {
          objectives: [{ type: String }],
          resources: [
            {
              title: { type: String },
              url: { type: String },
              platform: { type: String },
              isFree: { type: Boolean, default: true },
              type: {
                type: String,
                enum: ['documentation', 'tutorial', 'course', 'interactive'],
                default: 'documentation'
              }
            }
          ],
          handsOnTasks: [{ type: String }],
          estimatedHours: { type: Number, default: 4 },
          checklist: [
            {
              id: { type: String },
              item: { type: String },
              completed: { type: Boolean, default: false }
            }
          ],
          assessment: [
            {
              question: { type: String },
              options: [{ type: String }],
              answerIndex: { type: Number },
              explanation: { type: String }
            }
          ]
        },
        practicalProject: {
          title: { type: String, default: '' },
          objective: { type: String, default: '' },
          acceptanceCriteria: [{ type: String }],
          suggestedTechnologies: [{ type: String }],
          steps: [{ type: String }],
          testingDeploymentTips: [{ type: String }],
          githubGuidance: { type: String, default: '' },
          status: {
            type: String,
            enum: ['not_started', 'in_progress', 'completed'],
            default: 'not_started'
          },
          projectUrl: { type: String, default: '' }
        },
        suggestedBullet: {
          bullet: { type: String, default: '' },
          explanation: { type: String, default: '' },
          status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'applied'],
            default: 'pending'
          },
          appliedAt: { type: Date }
        }
      }
    ],
    weeklyMilestones: [
      {
        weekNumber: { type: Number, required: true },
        theme: { type: String, required: true },
        topics: [
          {
            id: { type: String, required: true },
            title: { type: String, required: true },
            description: { type: String, default: '' },
            status: {
              type: String,
              enum: ['not_started', 'in_progress', 'completed'],
              default: 'not_started'
            }
          }
        ],
        practicalMilestone: { type: String, default: '' },
        estimatedHours: { type: Number, default: 10 }
      }
    ],
    summary: {
      totalMilestones: { type: Number, default: 0 },
      completedMilestones: { type: Number, default: 0 },
      completionPercentage: { type: Number, default: 0 },
      confirmedSkillsCount: { type: Number, default: 0 },
      projectsCompletedCount: { type: Number, default: 0 },
      pendingBulletsCount: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

export const LearningRoadmap = mongoose.model<ILearningRoadmap>('LearningRoadmap', LearningRoadmapSchema);
