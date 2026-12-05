import mongoose, { Schema } from 'mongoose';

export interface ISavedJob {
  userId: mongoose.Types.ObjectId;
  jobId: string;
  title: string;
  company: string;
  location: string;
  workMode: 'remote' | 'hybrid' | 'on-site' | 'unspecified';
  salary?: string;
  url: string;
  postedAt?: string;
  description?: string;
  requiredSkills: string[];
  matchScore: number;
  matchReason?: string;
  missingSkills: string[];
  source: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const SavedJobSchema = new Schema<ISavedJob>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  jobId: { type: String, required: true },
  title: { type: String, required: true, trim: true, maxlength: 200 },
  company: { type: String, required: true, trim: true, maxlength: 150 },
  location: { type: String, default: 'Worldwide', trim: true, maxlength: 150 },
  workMode: {
    type: String,
    enum: ['remote', 'hybrid', 'on-site', 'unspecified'],
    default: 'unspecified'
  },
  salary: { type: String, default: '', trim: true, maxlength: 100 },
  url: { type: String, required: true, trim: true, maxlength: 1000 },
  postedAt: { type: String, default: '', maxlength: 80 },
  description: { type: String, default: '', maxlength: 5000 },
  requiredSkills: [{ type: String, maxlength: 80 }],
  matchScore: { type: Number, default: 0, min: 0, max: 100 },
  matchReason: { type: String, default: '', maxlength: 1500 },
  missingSkills: [{ type: String, maxlength: 80 }],
  source: { type: String, default: 'JobFeed', maxlength: 60 }
}, { timestamps: true });

// Ensure unique job bookmark per user
SavedJobSchema.index({ userId: 1, jobId: 1 }, { unique: true });

export default mongoose.model<ISavedJob>('SavedJob', SavedJobSchema);
