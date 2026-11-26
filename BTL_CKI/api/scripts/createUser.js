/* global process */
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import User from '../models/User.js'

const { MONGO_URI, NEW_USER_NAME, NEW_USER_EMAIL, NEW_USER_PASSWORD, NEW_USER_ROLE } = process.env
const roles = ['student', 'teacher', 'admin']

if (!MONGO_URI) throw new Error('Thiếu MONGO_URI')
if (!NEW_USER_NAME || !NEW_USER_EMAIL || !NEW_USER_PASSWORD || !roles.includes(NEW_USER_ROLE)) {
  throw new Error('Cần NEW_USER_NAME, NEW_USER_EMAIL, NEW_USER_PASSWORD và NEW_USER_ROLE hợp lệ')
}
if (NEW_USER_PASSWORD.length < 12) {
  throw new Error('Mật khẩu phải có ít nhất 12 ký tự')
}

try {
  await mongoose.connect(MONGO_URI)
  const email = NEW_USER_EMAIL.trim().toLowerCase()
  if (await User.exists({ email })) throw new Error('Email đã tồn tại')
  const password = await bcrypt.hash(NEW_USER_PASSWORD, 12)
  await User.create({ username: NEW_USER_NAME.trim(), email, password, role: NEW_USER_ROLE })
  console.log(`Đã tạo tài khoản ${NEW_USER_ROLE}: ${email}`)
} catch (error) {
  console.error('Không thể tạo tài khoản:', error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
