/* global process */
import 'dotenv/config'
import ExcelJS from 'exceljs'
import mongoose from 'mongoose'
import Exam from '../models/Exam.js'
import Question from '../models/Question.js'
import Subject from '../models/Subject.js'

const workbookPath = process.argv[2]
if (!workbookPath) {
  throw new Error('Dùng: npm run seed:philosophy -- "đường-dẫn-tới-file.xlsx"')
}
if (!process.env.MONGO_URI) {
  throw new Error('Thiếu MONGO_URI trong file .env')
}

async function readQuestions(path) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(path)
  const sheet = workbook.getWorksheet('Câu hỏi')
  if (!sheet) throw new Error('Không tìm thấy sheet "Câu hỏi" trong file Excel')
  const headers = sheet.getRow(1).values.slice(1, 11)
  const requiredHeaders = ['STT', 'Chương', 'Chủ đề', 'Câu hỏi', 'A', 'B', 'C', 'D', 'Đáp án', 'Giải thích']
  if (requiredHeaders.some((header, index) => headers[index] !== header)) {
    throw new Error('Cấu trúc cột trong sheet "Câu hỏi" không đúng định dạng dự kiến')
  }

  const questions = []
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber)
    if (row.getCell(1).value === null || row.getCell(1).value === undefined || row.getCell(1).value === '') continue
    const values = Array.from({ length: 10 }, (_, index) => row.getCell(index + 1).value)
    const [number, chapter, topic, content, ...rest] = values
    const [optionA, optionB, optionC, optionD, correctAnswer, explanation] = rest
    const text = value => String(value ?? '').trim()
    const answerIndex = ['A', 'B', 'C', 'D'].indexOf(text(correctAnswer).toUpperCase())
    const options = [optionA, optionB, optionC, optionD].map(text)
    if (!text(content) || options.some(option => !option) || answerIndex < 0) {
      throw new Error(`Dữ liệu câu ${number} thiếu nội dung, lựa chọn hoặc đáp án hợp lệ`)
    }
    questions.push({
      sourceKey: `mac-lenin-200-${number}`,
      questionNumber: Number(number),
      chapter: text(chapter),
      topic: text(topic),
      content: text(content),
      options,
      correctAnswers: [answerIndex],
      explanation: text(explanation),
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
  await mongoose.connect(process.env.MONGO_URI)
  const questions = await readQuestions(workbookPath)
  const subject = await Subject.findOneAndUpdate(
    { subjectCode: 'TRIET-MAC-LENIN' },
    { $set: { subjectName: 'Triết học Mác - Lênin', description: 'Ngân hàng 200 câu hỏi trắc nghiệm' } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  )

  const operations = questions.map(question => ({
    updateOne: {
      filter: { sourceKey: question.sourceKey },
      update: { $set: { ...question, subjectId: subject._id } },
      upsert: true,
    },
  }))
  await Question.bulkWrite(operations, { ordered: true })

  const storedQuestions = await Question.find({ sourceKey: /^mac-lenin-200-/ }).sort({ questionNumber: 1 }).select('_id questionNumber')
  if (storedQuestions.length !== 200 || storedQuestions.some((question, index) => question.questionNumber !== index + 1)) {
    throw new Error(`Xác thực sau nhập thất bại: tìm thấy ${storedQuestions.length} câu`)
  }

  const startTime = new Date(Date.now() - 60_000)
  const endTime = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
  for (let index = 0; index < 5; index++) {
    const questionsForExam = storedQuestions.slice(index * 40, (index + 1) * 40)
    await Exam.findOneAndUpdate(
      { examCode: `TRIET-${String(index + 1).padStart(2, '0')}` },
      {
        $set: {
          title: `Đề Triết học Mác - Lênin ${String(index + 1).padStart(2, '0')}`,
          subjectId: subject._id,
          durationMinutes: 60,
          totalQuestions: 40,
          startTime,
          endTime,
          maxAttempts: 1,
          isShuffled: true,
          questions: questionsForExam.map(question => question._id),
        },
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    )
  }

  console.log('Đã xác thực: 200 câu hỏi và 5 đề, mỗi đề 40 câu.')
}

seed()
  .catch(error => {
    console.error('Không thể nhập bộ đề:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
