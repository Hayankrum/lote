import dotenv from 'dotenv'
import { dirname, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const coreDir = dirname(fileURLToPath(import.meta.url))
const serverDir = resolve(coreDir, '..')

dotenv.config({ path: resolve(serverDir, '.env') })

export { serverDir }
export const databaseUrl = process.env.DATABASE_URL
export const port = process.env.PORT || 3001
