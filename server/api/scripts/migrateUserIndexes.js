/* global process */
import 'dotenv/config'
import mongoose from 'mongoose'

if (!process.env.MONGO_URI) throw new Error('Thiếu MONGO_URI')

try {
  await mongoose.connect(process.env.MONGO_URI, { autoIndex: false })
  const users = mongoose.connection.db.collection('users')
  const duplicateUsernames = await users.aggregate([
    { $group: { _id: '$username', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 },
  ]).toArray()
  if (duplicateUsernames.length) {
    throw new Error('Có tên tài khoản trùng lặp; hãy xử lý trước khi tạo chỉ mục duy nhất')
  }

  const indexes = await users.indexes()
  const emailIndex = indexes.find(index => index.key.email === 1)
  if (emailIndex && (!emailIndex.unique || emailIndex.partialFilterExpression?.email?.$type !== 'string')) {
    await users.dropIndex(emailIndex.name)
  }
  await users.createIndex(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: 'string' } }, name: 'email_1' },
  )

  const usernameIndex = indexes.find(index => index.key.username === 1)
  if (usernameIndex && !usernameIndex.unique) await users.dropIndex(usernameIndex.name)
  await users.createIndex({ username: 1 }, { unique: true, name: 'username_1' })
  console.log('Đã cập nhật chỉ mục tài khoản.')
} finally {
  await mongoose.disconnect()
}
