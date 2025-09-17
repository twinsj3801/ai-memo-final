// lib/db/schema/ai-regeneration-history.ts
// AI 재생성 히스토리 테이블 스키마
// Story 4.5: AI 결과 재생성 기능

import { pgTable, uuid, text, timestamp, integer } from 'drizzle-orm/pg-core'
import { notes } from './notes'

export const aiRegenerationHistory = pgTable('ai_regeneration_history', {
    id: uuid('id').defaultRandom().primaryKey(),
    noteId: uuid('note_id').notNull().references(() => notes.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    type: text('type').notNull(), // 'summary' | 'tags'
    previousResult: text('previous_result'),
    newResult: text('new_result'),
    tokensUsed: integer('tokens_used'),
    regeneratedAt: timestamp('regenerated_at', { withTimezone: true }).defaultNow().notNull(),
    reason: text('reason') // 사용자가 입력한 재생성 이유
})

export type AIRegenerationHistory = typeof aiRegenerationHistory.$inferSelect
export type NewAIRegenerationHistory = typeof aiRegenerationHistory.$inferInsert
