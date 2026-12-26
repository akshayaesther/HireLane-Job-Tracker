import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // select:false means queries never load the hash unless we explicitly ask (only login does).
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true },
);

// Last line of defence: even if a User document is sent as JSON by mistake, the hash is removed.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
