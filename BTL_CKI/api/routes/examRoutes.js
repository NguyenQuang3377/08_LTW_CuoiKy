import { Router } from 'express'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Subject from '../models/Subject.js'
import Submission from '../models/Submission.js'
import auth from '../middleware/auth.js'

const router = Router()

router.get('/active', auth(['student', 'teacher']), async (req, res, next) => {
  try {
    const now = new Date()
    const exams = await Exam.find({ startTime: { $lte: now }, endTime: { $gte: now } })
      .populate({ path: 'subjectId', select: 'subjectName', model: Subject })
      .sort({ startTime: 1 })
    res.json(exams)
  } catch (error) {
    next(error)
  }
})

router.get('/', auth('admin'), async (req, res, next) => {
  try {
    const exams = await Exam.find()
      .populate({ path: 'subjectId', select: 'subjectCode subjectName', model: Subject })
      .sort({ subjectId: 1, examCode: 1 })
      .limit(500)
    res.json(exams)
  } catch (error) {
    next(error)
  }
})

router.post('/', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const exam = await Exam.create(req.body)
    res.status(201).json(exam)
  } catch (error) {
    next(error)
  }
})

router.post('/:id/start', auth('student'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id)
    if (!exam) return res.status(404).json({ message: 'Không tìm thấy kỳ thi' })
    const now = new Date()
    if (now < exam.startTime || now > exam.endTime) return res.status(403).json({ message: 'Ngoài thời gian mở đề' })
    let attempt = await Submission.findOne({ examId: exam._id, studentId: req.user.sub, status: 'in_progress' })
    if (!attempt) {
      const attempts = await Submission.countDocuments({ examId: exam._id, studentId: req.user.sub, status: 'submitted' })
      if (attempts >= exam.maxAttempts) return res.status(403).json({ message: 'Đã hết lượt thi' })
      const orderedIds = [...exam.questions]
      if (exam.isShuffled) {
        for (let index = orderedIds.length - 1; index > 0; index--) {
          const randomIndex = Math.floor(Math.random() * (index + 1))
          ;[orderedIds[index], orderedIds[randomIndex]] = [orderedIds[randomIndex], orderedIds[index]]
        }
      }
      attempt = await Submission.create({
        examId: exam._id,
        studentId: req.user.sub,
        questionOrder: orderedIds,
        answers: [],
        startedAt: now,
        status: 'in_progress',
      })
    }
    const questionDocuments = await Question.find({ _id: { $in: attempt.questionOrder } })
      .select('-correctAnswers -explanation')
    const questions = attempt.questionOrder
      .map(questionId => questionDocuments.find(question => question._id.equals(questionId)))
      .filter(Boolean)
    res.json({ attemptId: attempt._id, startTime: attempt.startedAt, exam: { ...exam.toObject(), questions } })
  } catch (error) {
    next(error)
  }
})

router.post('/:id/submit', auth('student'), async (req, res, next) => {
  try {
    const exam = await Exam.findById(req.params.id)
    if (!exam) return res.status(404).json({ message: 'Không tìm thấy kỳ thi' })
    const now = new Date()
    if (now < exam.startTime || now > exam.endTime) return res.status(403).json({ message: 'Ngoài thời gian mở đề' })
    const attempt = await Submission.findOne({
      examId: exam._id,
      studentId: req.user.sub,
      status: 'in_progress',
    })
    if (!attempt) return res.status(409).json({ message: 'Không tìm thấy lượt thi đang làm' })
    const startedAt = attempt.startedAt
    if (now - startedAt > exam.durationMinutes * 60000 + 10000) {
      return res.status(403).json({ message: 'Đã vượt quá thời lượng làm bài' })
    }
    const questions = await Question.find({ _id: { $in: attempt.questionOrder } })
    const answerByQuestionId = new Map(
      (Array.isArray(req.body.answers) ? req.body.answers : [])
        .map(answer => [String(answer.questionId), answer]),
    )
    let totalCorrect = 0
    const details = attempt.questionOrder.map(questionId => {
      const question = questions.find(item => item._id.equals(questionId))
      const answer = answerByQuestionId.get(String(questionId))
      const selected = answer
        ? (Array.isArray(answer.selectedOptions) ? answer.selectedOptions : [answer.selectedOptions])
        : []
      const correct = question && question.correctAnswers.length === selected.length
        && question.correctAnswers.every(value => selected.includes(value))
      if (correct) totalCorrect++
      return {
        questionId,
        selectedOptions: selected,
        correct,
        correctAnswers: question?.correctAnswers || [],
        explanation: question?.explanation || '',
      }
    })
    const score = questions.length ? totalCorrect / questions.length * 10 : 0
    attempt.answers = details.map(({ questionId, selectedOptions }) => ({ questionId, selectedOptions }))
    attempt.score = score
    attempt.totalCorrect = totalCorrect
    attempt.submittedAt = now
    attempt.isAutoSubmitted = req.body.isAutoSubmitted || false
    attempt.status = 'submitted'
    await attempt.save()
    res.json({
      submissionId: attempt._id,
      score: Math.round(score * 100) / 100,
      totalCorrect,
      totalQuestions: questions.length,
    })
  } catch (error) {
    next(error)
  }
})

router.get('/:id/analytics', auth(['teacher', 'admin']), async (req, res, next) => {
  try {
    const examId = new mongoose.Types.ObjectId(req.params.id)
    const analytics = await Submission.aggregate([
      { $match: { examId } },
      { $group: { _id: null, average: { $avg: '$score' }, highest: { $max: '$score' }, lowest: { $min: '$score' }, count: { $sum: 1 } } },
    ])
    const distribution = await Submission.aggregate([
      { $match: { examId } },
      { $bucket: { groupBy: '$score', boundaries: [0, 5, 7, 8, 9, 11], default: 'other', output: { count: { $sum: 1 } } } },
      { $sort: { _id: 1 } },
    ])
    res.json({ summary: analytics[0] || { average: 0, highest: 0, lowest: 0, count: 0 }, distribution })
  } catch (error) {
    next(error)
  }
})

export default router
