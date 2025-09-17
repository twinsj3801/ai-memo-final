import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as notesSchema from './schema/notes'
import * as aiUsageSchema from './schema/ai-usage'
import * as aiRegenerationHistorySchema from './schema/ai-regeneration-history'
import * as aiEditHistorySchema from './schema/ai-edit-history'

// 모든 스키마를 하나의 객체로 병합
const schema = {
    ...notesSchema,
    ...aiUsageSchema,
    ...aiRegenerationHistorySchema,
    ...aiEditHistorySchema
}

// Database connection
const connectionString = process.env.DATABASE_URL!

// Disable prefetch as it is not supported for "Transaction" pool mode
const client = postgres(connectionString, { prepare: false })
export const db = drizzle(client, { schema })

export type Database = typeof db
