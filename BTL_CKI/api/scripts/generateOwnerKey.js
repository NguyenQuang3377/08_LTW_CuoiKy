/* global process */
import { randomBytes } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const envPath = resolve(projectRoot, '.env')
let contents = ''

try {
  contents = await readFile(envPath, 'utf8')
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}

const lines = contents.split(/\r?\n/)
const ownerKeyLine = lines.findIndex(line => /^\s*OWNER_ACCESS_KEY\s*=/.test(line))
const rotate = process.argv.includes('--rotate')
if (!rotate && ownerKeyLine >= 0 && lines[ownerKeyLine].split('=').slice(1).join('=').trim()) {
  console.log('OWNER_ACCESS_KEY đã có trong .env; giữ nguyên, không tạo khóa mới.')
} else {
  const key = randomBytes(32).toString('base64url')
  if (ownerKeyLine >= 0) lines[ownerKeyLine] = `OWNER_ACCESS_KEY=${key}`
  else lines.push(`OWNER_ACCESS_KEY=${key}`)
  await writeFile(envPath, `${lines.join('\n').replace(/\n+$/, '')}\n`, 'utf8')
  console.log(`${rotate ? 'Đã đổi' : 'Đã tạo'} khóa ngẫu nhiên 256-bit trong .env. Không chia sẻ hoặc commit khóa này.`)
}
