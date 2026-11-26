import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema({
  subjectCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  subjectName: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
}, { timestamps: true })

export default mongoose.models.Subject || mongoose.model('Subject', subjectSchema)
