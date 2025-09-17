// lib/db/schema/ai-usage.ts
// AI 사용량 추적 테이블 스키마
// Story 4.8: 토큰 사용량 모니터링

import { pgTable, uuid, text, timestamp, integer, decimal, boolean } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { notes } from './notes'

export const aiUsage = pgTable('ai_usage', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    noteId: uuid('note_id').references(() => notes.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // 'summary' | 'tags' | 'other'
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    totalTokens: integer('total_tokens').notNull(),
    cost: decimal('cost', { precision: 10, scale: 4 }), // USD
    model: text('model').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
})

// 사용량 한도 설정 테이블
export const aiUsageLimits = pgTable('ai_usage_limits', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    dailyLimit: integer('daily_limit').default(10000),
    weeklyLimit: integer('weekly_limit').default(50000),
    monthlyLimit: integer('monthly_limit').default(200000),
    alertThreshold: integer('alert_threshold').default(80), // 퍼센트
    isActive: boolean('is_active').default(sql`true`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
})

// 사용량 알림 테이블
export const aiUsageAlerts = pgTable('ai_usage_alerts', {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id').notNull(),
    type: text('type').notNull(), // 'limit_reached' | 'threshold_exceeded' | 'unusual_spike'
    message: text('message').notNull(),
    isRead: boolean('is_read').default(sql`false`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
})

export type AIUsage = typeof aiUsage.$inferSelect
export type NewAIUsage = typeof aiUsage.$inferInsert
export type AIUsageLimits = typeof aiUsageLimits.$inferSelect
export type NewAIUsageLimits = typeof aiUsageLimits.$inferInsert
export type AIUsageAlerts = typeof aiUsageAlerts.$inferSelect
export type NewAIUsageAlerts = typeof aiUsageAlerts.$inferInsert
