import { Router } from 'express'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Subject from '../models/Subject.js'
import auth from '../middleware/auth.js'

const router = Router()

function handleSubjectError(error, res, next) {
  if (error.code === 11000) return res.status(409).json({ message: 'Mã môn học đã tồn tại' })
  return next(error)
}

function normalizeSubject(body) {
  return {
    subjectCode: String(body.subjectCode || '').trim().toUpperCase(),
    subjectName: String(body.subjectName || '').trim(),
    description: String(body.description || '').trim(),
  }
}

router.get('/', auth('admin'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20))
    const search = String(req.query.search || '').trim().slice(0, 100)
    const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const filter = search
      ? { $or: [{ subjectCode: new RegExp(escapedSearch, 'i') }, { subjectName: new RegExp(escapedSearch, 'i') }] }
      : {}
    const [data, total] = await Promise.all([
      Subject.find(filter).sort({ subjectName: 1 }).skip((page - 1) * limit).limit(limit),
      Subject.countDocuments(filter),
    ])
    res.json({ data, pagination: { page, limit, total } })
  } catch (error) {
    next(error)
  }
})

router.post('/', auth('admin'), async (req, res, next) => {
  try {
    const subject = normalizeSubject(req.body)
    if (!subject.subjectCode || !subject.subjectName) {
      return res.status(400).json({ message: 'Mã môn và tên môn là bắt buộc' })
    }
    res.status(201).json(await Subject.create(subject))
  } catch (error) {
    handleSubjectError(error, res, next)
  }
})

router.put('/:id', auth('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID môn học không hợp lệ' })
    }
    const subject = normalizeSubject(req.body)
    if (!subject.subjectCode || !subject.subjectName) {
      return res.status(400).json({ message: 'Mã môn và tên môn là bắt buộc' })
    }
    const updated = await Subject.findByIdAndUpdate(req.params.id, subject, {
      new: true,
      runValidators: true,
    })
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy môn học' })
    res.json(updated)
  } catch (error) {
    handleSubjectError(error, res, next)
  }
})

router.delete('/:id', auth('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'ID môn học không hợp lệ' })
    }
    const subject = await Subject.findById(req.params.id)
    if (!subject) return res.status(404).json({ message: 'Không tìm thấy môn học' })

    const [hasQuestions, hasExams] = await Promise.all([
      Question.exists({ subjectId: subject._id }),
      Exam.exists({ subjectId: subject._id }),
    ])
    if (hasQuestions || hasExams) {
      return res.status(409).json({ message: 'Không thể xóa môn học đang được câu hỏi hoặc đề thi sử dụng' })
    }

    await subject.deleteOne()
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

export default router
