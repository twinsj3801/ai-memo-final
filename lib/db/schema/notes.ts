import { pgTable, uuid, text, timestamp, integer, boolean } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'

export const notes = pgTable('notes', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    title: text('title').notNull().default('제목 없음'),
    content: text('content'),
    aiSummary: text('ai_summary'),
    summaryGeneratedAt: timestamp('summary_generated_at', { withTimezone: true }),
    summaryTokensUsed: integer('summary_tokens_used'),
    summaryVersion: integer('summary_version').default(1),
    summaryRegenerationCount: integer('summary_regeneration_count').default(0),
    summaryLastRegeneratedAt: timestamp('summary_last_regenerated_at', { withTimezone: true }),
    summaryIsEdited: boolean('summary_is_edited').default(false),
    summaryEditedAt: timestamp('summary_edited_at', { withTimezone: true }),
    summaryEditedBy: text('summary_edited_by').default('user'), // 'ai' | 'user'
    
    aiTags: text('ai_tags'), // JSON 배열로 저장
    tagsGeneratedAt: timestamp('tags_generated_at', { withTimezone: true }),
    tagsTokensUsed: integer('tags_tokens_used'),
    tagsVersion: integer('tags_version').default(1),
    tagsRegenerationCount: integer('tags_regeneration_count').default(0),
    tagsLastRegeneratedAt: timestamp('tags_last_regenerated_at', { withTimezone: true }),
    tagsIsEdited: boolean('tags_is_edited').default(false),
    tagsEditedAt: timestamp('tags_edited_at', { withTimezone: true }),
    tagsEditedBy: text('tags_edited_by').default('user'), // 'ai' | 'user'
    createdAt: timestamp('created_at', { withTimezone: true })
        .defaultNow()
        .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
        .defaultNow()
        .notNull()
})

// Zod 스키마 자동 생성
export const insertNoteSchema = createInsertSchema(notes, {
    title: z =>
        z
            .min(1, '제목을 입력해주세요')
            .max(200, '제목은 200자 이내로 입력해주세요'),
    content: z => z.max(50000, '내용은 50,000자 이내로 입력해주세요').optional()
})

export const selectNoteSchema = createSelectSchema(notes)

export type Note = typeof notes.$inferSelect
export type NewNote = typeof notes.$inferInsert
