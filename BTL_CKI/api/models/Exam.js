import mongoose from 'mongoose'

const examSchema = new mongoose.Schema({
  title: String,
  subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
  examCode: { type: String, unique: true },
  durationMinutes: Number,
  totalQuestions: Number,
  startTime: Date,
  endTime: Date,
  maxAttempts: Number,
  isShuffled: Boolean,
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
}, { timestamps: true })

export default mongoose.models.Exam || mongoose.model('Exam', examSchema)
