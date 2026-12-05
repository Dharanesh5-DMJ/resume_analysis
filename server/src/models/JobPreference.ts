import mongoose, { Schema } from 'mongoose';

export interface IJobPreference {
  userId: mongoose.Types.ObjectId;
  city: string;
  state: string;
  country: string;
  radiusMiles: number;
  workModes: ('remote' | 'hybrid' | 'on-site')[];
  preferredRoles: string[];
  experienceLevel: 'all' | 'entry' | 'mid' | 'senior' | 'lead';
  geoShared: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const JobPreferenceSchema = new Schema<IJobPreference>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  city: { type: String, default: '', trim: true, maxlength: 100 },
  state: { type: String, default: '', trim: true, maxlength: 100 },
  country: { type: String, default: '', trim: true, maxlength: 100 },
  radiusMiles: { type: Number, default: 25, min: 5, max: 200 },
  workModes: [{
    type: String,
    enum: ['remote', 'hybrid', 'on-site'],
    default: 'remote'
  }],
  preferredRoles: [{ type: String, trim: true, maxlength: 100 }],
  experienceLevel: {
    type: String,
    enum: ['all', 'entry', 'mid', 'senior', 'lead'],
    default: 'all'
  },
  geoShared: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.model<IJobPreference>('JobPreference', JobPreferenceSchema);
