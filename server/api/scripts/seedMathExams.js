/* global process */
import 'dotenv/config'
import ExcelJS from 'exceljs'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Subject from '../models/Subject.js'

const workbookPath = process.argv[2]
if (!workbookPath) {
  throw new Error('Dùng: npm run seed:math -- "đường-dẫn-tới-file.xlsx"')
}
if (!process.env.MONGO_URI) {
  throw new Error('Thiếu MONGO_URI trong file .env')
}

async function readQuestions(path) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(path)
  const sheet = workbook.getWorksheet('Câu hỏi')
  if (!sheet) throw new Error('Không tìm thấy sheet "Câu hỏi" trong file Excel')
  const headers = sheet.getRow(1).values.slice(1, 12)
  const requiredHeaders = [
    'STT', 'Chủ đề', 'Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án đúng',
    'Bạn chọn (A/B/C/D)', 'Kết quả', 'Giải thích',
  ]
  if (requiredHeaders.some((header, index) => headers[index] !== header)) {
    throw new Error('Cấu trúc cột trong sheet "Câu hỏi" không đúng định dạng dự kiến')
  }

  const text = value => String(value ?? '').trim()
  const questions = []
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber)
    if (row.getCell(1).value === null || row.getCell(1).value === undefined || row.getCell(1).value === '') continue
    const number = Number(row.getCell(1).value)
    const topic = text(row.getCell(2).value)
    const content = text(row.getCell(3).value)
    const options = [4, 5, 6, 7].map(column => text(row.getCell(column).value))
    const answerIndex = ['A', 'B', 'C', 'D'].indexOf(text(row.getCell(8).value).toUpperCase())
    if (!Number.isInteger(number) || !content || !topic || options.some(option => !option) || answerIndex < 0) {
      throw new Error(`Dữ liệu câu ở dòng ${rowNumber} thiếu chủ đề, nội dung, lựa chọn hoặc đáp án hợp lệ`)
    }
    questions.push({
      sourceKey: `toan-cao-cap-200-${number}`,
      questionNumber: number,
      chapter: 'Toán cao cấp',
      topic,
      content,
      options,
      correctAnswers: [answerIndex],
      explanation: text(row.getCell(11).value),
      difficulty: 'medium',
      type: 'single',
    })
  }

  if (questions.length !== 200 || questions.some((question, index) => question.questionNumber !== index + 1)) {
    throw new Error(`Cần đúng 200 câu đánh số liên tiếp; tìm thấy ${questions.length} câu`)
  }
  return questions
}

async function seed() {
  const questions = await readQuestions(workbookPath)
  await mongoose.connect(process.env.MONGO_URI)

  try {
    const subject = await Subject.findOneAndUpdate(
      { subjectCode: 'TOAN-CAO-CAP' },
      { $set: { subjectName: 'Toán cao cấp', description: 'Ngân hàng 200 câu hỏi trắc nghiệm' } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    )
    const questionOperations = questions.map(question => ({
      updateOne: {
        filter: { sourceKey: question.sourceKey },
        update: { $set: { ...question, subjectId: subject._id } },
        upsert: true,
      },
    }))
    await Question.bulkWrite(questionOperations, { ordered: true })

    const storedQuestions = await Question.find({ sourceKey: /^toan-cao-cap-200-/ })
      .sort({ questionNumber: 1 })
      .select('_id questionNumber')
    if (storedQuestions.length !== 200 || storedQuestions.some((question, index) => question.questionNumber !== index + 1)) {
      throw new Error(`Xác thực sau nhập thất bại: tìm thấy ${storedQuestions.length} câu`)
    }

    const startTime = new Date(Date.now() - 60_000)
    const endTime = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    for (let index = 0; index < 5; index++) {
      const examNumber = String(index + 1).padStart(2, '0')
      const questionsForExam = storedQuestions.slice(index * 40, (index + 1) * 40)
      await Exam.findOneAndUpdate(
        { examCode: `TOAN-${examNumber}` },
        {
          $set: {
            title: `Đề Toán cao cấp ${examNumber}`,
            subjectId: subject._id,
            durationMinutes: 60,
            totalQuestions: 40,
            maxAttempts: 1,
            isShuffled: true,
            questions: questionsForExam.map(question => question._id),
          },
          $setOnInsert: { startTime, endTime },
        },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
      )
    }

    console.log('Đã xác thực: 200 câu Toán cao cấp và 5 đề, mỗi đề 40 câu.')
  } finally {
    await mongoose.disconnect()
  }
}

seed().catch(error => {
  console.error('Không thể nhập bộ đề Toán cao cấp:', error.message)
  process.exitCode = 1
})
