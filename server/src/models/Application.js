import mongoose from 'mongoose';
import { STAGES, SOURCES } from './constants.js';

// One entry per real stage change. Entries are only ever added at the end,
// or (by "undo") the very last one is removed. They are never edited in place.
const stageEntrySchema = new mongoose.Schema(
  {
    stage: { type: String, enum: STAGES, required: true },
    changedAt: { type: Date, required: true },
    // Internal bookkeeping for undo: true when THIS change is what filled in appliedDate.
    // It is hidden from API responses (see toJSON below).
    filledAppliedDate: { type: Boolean },
  },
  { _id: false },
);

stageEntrySchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.filledAppliedDate;
    return ret;
  },
});

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    jobLink: { type: String, trim: true, maxlength: 2048, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    source: { type: String, enum: SOURCES, default: 'Other' },
    stage: { type: String, enum: STAGES, default: 'Wishlist', required: true },
    appliedDate: { type: Date },
    nextFollowUpDate: { type: Date },
    stageHistory: { type: [stageEntrySchema], default: [] },
  },
  { timestamps: true }, // adds createdAt and updatedAt
);

applicationSchema.index({ user: 1, updatedAt: -1 });

applicationSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

export const Application = mongoose.model('Application', applicationSchema);
