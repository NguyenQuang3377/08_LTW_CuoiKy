import { Router } from 'express'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Submission from '../models/Submission.js'
import auth from '../middleware/auth.js'

const router = Router()

router.get('/:id/review', auth('student'), async (req, res, next) => {
  try {
    const submission = await Submission.findOne({
      _id: req.params.id,
      studentId: req.user.sub,
      status: 'submitted',
    })
    if (!submission) return res.status(404).json({ message: 'Không tìm thấy kết quả bài thi' })
    const exam = await Exam.findById(submission.examId).select('endTime')
    if (!exam || new Date() < exam.endTime) {
      return res.status(403).json({ message: 'Đáp án sẽ được công bố sau khi kỳ thi kết thúc' })
    }
    const questions = await Question.find({ _id: { $in: submission.questionOrder } })
    const details = submission.questionOrder.map(questionId => {
      const question = questions.find(item => item._id.equals(questionId))
      const answer = submission.answers.find(item => item.questionId.equals(questionId))
      const selectedOptions = answer?.selectedOptions || []
      const correctAnswers = question?.correctAnswers || []
      return {
        questionId,
        content: question?.content || '',
        options: question?.options || [],
        selectedOptions,
        correct: correctAnswers.length === selectedOptions.length
          && correctAnswers.every(option => selectedOptions.includes(option)),
        correctAnswers,
        explanation: question?.explanation || '',
      }
    })
    res.json({ details })
  } catch (error) {
    next(error)
  }
})

router.get('/mine', auth('student'), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20))
    const filter = { studentId: req.user.sub, status: 'submitted' }
    const [data, total] = await Promise.all([
      Submission.find(filter)
        .populate('examId', 'title examCode endTime')
        .sort({ submittedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Submission.countDocuments(filter),
    ])
    res.json({ data, pagination: { page, limit, total } })
  } catch (error) {
    next(error)
  }
})

export default router
