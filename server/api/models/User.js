import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 8 },
  email: String,
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  status: { type: String, enum: ['active', 'locked'], default: 'active' },
}, { timestamps: true })

userSchema.index({ username: 1 }, { unique: true })
userSchema.index({ email: 1 }, {
  unique: true,
  partialFilterExpression: { email: { $type: 'string' } },
})

export default mongoose.models.User || mongoose.model('User', userSchema)
