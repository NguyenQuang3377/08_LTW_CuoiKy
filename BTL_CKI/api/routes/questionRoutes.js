import { Router } from 'express'
import Question from '../models/Question.js'
import auth from '../middleware/auth.js'

const router = Router()

router.get('/', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const { subjectId, difficulty, search, page = 1, limit = 20 } = req.query
    const filter = {}
    if (subjectId) filter.subjectId = subjectId
    if (difficulty) filter.difficulty = difficulty
    if (search) filter.content = { $regex: search, $options: 'i' }
    const data = await Question.find(filter).sort({ createdAt: -1 }).skip((Number(page) - 1) * Number(limit)).limit(Number(limit))
    const total = await Question.countDocuments(filter)
    res.json({ data, pagination: { page: Number(page), limit: Number(limit), total } })
  } catch (error) {
    next(error)
  }
})

router.post('/', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const question = await Question.create(req.body)
    res.status(201).json(question)
  } catch (error) {
    next(error)
  }
})

router.put('/:id', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!question) return res.status(404).json({ message: 'Không tìm thấy câu hỏi' })
    res.json(question)
  } catch (error) {
    next(error)
  }
})

router.delete('/:id', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    await Question.findByIdAndDelete(req.params.id)
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

export default router
