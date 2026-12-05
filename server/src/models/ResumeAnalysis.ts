import mongoose, { Schema, Document } from 'mongoose';

export interface IResumeCategoryScore {
  name: string;
  score: number;
  max: number;
  feedback: string;
  tips?: string[];
  status?: string;
}

export interface IResumeAnalysis extends Document {
  userId: mongoose.Types.ObjectId;
  resumeId: mongoose.Types.ObjectId;
  targetRole: string;
  jobDescription: string;
  contentHash: string;
  score: number;
  scoreCategory: string;
  categories: IResumeCategoryScore[];
  skills: string[];
  missingKeywords: string[];
  matchedKeywords: string[];
  keywordOverlapPercentage?: number;
  strengths: string[];
  weaknesses: string[];
  skillsNotDemonstrated: string[];
  suggestions: string[];
  actionVerbCount: number;
  metricCount: number;
  wordCount: number;
  aiInsights?: any;
  isStale: boolean;
  analyzedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ResumeAnalysisSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
  targetRole: { type: String, default: '', trim: true, maxlength: 120 },
  jobDescription: { type: String, default: '', maxlength: 12000 },
  contentHash: { type: String, required: true },
  score: { type: Number, required: true, min: 0, max: 100 },
  scoreCategory: { type: String, default: 'Needs Work' },
  categories: [{ type: Schema.Types.Mixed }],
  skills: [{ type: String, maxlength: 100 }],
  missingKeywords: [{ type: String, maxlength: 100 }],
  matchedKeywords: [{ type: String, maxlength: 100 }],
  keywordOverlapPercentage: { type: Number, min: 0, max: 100, default: 0 },
  strengths: [{ type: String, maxlength: 300 }],
  weaknesses: [{ type: String, maxlength: 300 }],
  skillsNotDemonstrated: [{ type: String, maxlength: 100 }],
  suggestions: [{ type: String, maxlength: 500 }],
  actionVerbCount: { type: Number, default: 0 },
  metricCount: { type: Number, default: 0 },
  wordCount: { type: Number, default: 0 },
  aiInsights: { type: Schema.Types.Mixed, default: null },
  isStale: { type: Boolean, default: false }
}, { timestamps: true });

// Compound indexes for fast retrieval and uniqueness of analysis per resume & targetRole
ResumeAnalysisSchema.index({ resumeId: 1, targetRole: 1 });
ResumeAnalysisSchema.index({ userId: 1, resumeId: 1 });

export default mongoose.model<IResumeAnalysis>('ResumeAnalysis', ResumeAnalysisSchema);
