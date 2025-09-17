// lib/db/schema/ai-edit-history.ts
// AI 편집 히스토리 테이블 스키마
// Story 4.6: 요약/태그 수동 편집 기능

import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core'
import { notes } from './notes'

export const aiEditHistory = pgTable('ai_edit_history', {
    id: uuid('id').defaultRandom().primaryKey(),
    noteId: uuid('note_id').notNull().references(() => notes.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    type: text('type').notNull(), // 'summary' | 'tags'
    previousContent: text('previous_content'),
    newContent: text('new_content'),
    editedBy: text('edited_by').notNull(), // 'ai' | 'user'
    editedAt: timestamp('edited_at', { withTimezone: true }).defaultNow().notNull(),
    editReason: text('edit_reason') // 사용자가 입력한 편집 이유
})

export type AIEditHistory = typeof aiEditHistory.$inferSelect
export type NewAIEditHistory = typeof aiEditHistory.$inferInsert
