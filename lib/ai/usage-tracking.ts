// lib/ai/usage-tracking.ts
// AI 사용량 추적 서비스
// Story 4.8: 토큰 사용량 모니터링

import { db } from '@/lib/db/connection'
import { aiUsage, aiUsageLimits, aiUsageAlerts } from '@/lib/db/schema/ai-usage'
import { eq, and, gte, count } from 'drizzle-orm'

export class AIUsageTracker {
    private static readonly TOKEN_COST_PER_1K = 0.0005 // USD (예시)
    
    static async recordUsage(params: {
        userId: string
        noteId?: string
        type: 'summary' | 'tags' | 'other'
        inputTokens: number
        outputTokens: number
        model: string
    }) {
        const totalTokens = params.inputTokens + params.outputTokens
        const cost = this.calculateCost(totalTokens)
        
        try {
            await db.insert(aiUsage).values({
                userId: params.userId,
                noteId: params.noteId,
                type: params.type,
                inputTokens: params.inputTokens,
                outputTokens: params.outputTokens,
                totalTokens,
                cost: cost.toString(),
                model: params.model
            })
            
            // 사용량 한도 확인
            await this.checkUsageLimits(params.userId)
            
        } catch (error) {
            console.error('Failed to record AI usage:', error)
        }
    }
    
    private static calculateCost(totalTokens: number): number {
        return (totalTokens / 1000) * this.TOKEN_COST_PER_1K
    }
    
    private static async checkUsageLimits(userId: string) {
        const limits = await this.getUserLimits(userId)
        if (!limits) return
        
        const usage = await this.getCurrentUsage(userId, 'daily')
        if (!limits.dailyLimit || !limits.alertThreshold) return
        
        const usagePercentage = (usage.totalTokens / limits.dailyLimit) * 100
        
        if (usagePercentage >= limits.alertThreshold) {
            await this.createAlert(userId, {
                type: 'threshold_exceeded',
                message: `일일 사용량이 ${limits.alertThreshold}%에 도달했습니다. (${usage.totalTokens}/${limits.dailyLimit} 토큰)`
            })
        }
        
        if (usage.totalTokens >= limits.dailyLimit) {
            await this.createAlert(userId, {
                type: 'limit_reached',
                message: `일일 사용량 한도에 도달했습니다. (${limits.dailyLimit} 토큰)`
            })
        }
    }
    
    static async getCurrentUsage(
        userId: string, 
        period: 'daily' | 'weekly' | 'monthly'
    ) {
        const now = new Date()
        let startDate: Date
        
        switch (period) {
            case 'daily':
                startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
                break
            case 'weekly':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
                break
            case 'monthly':
                startDate = new Date(now.getFullYear(), now.getMonth(), 1)
                break
        }
        
        const result = await db
            .select({
                totalTokens: count(aiUsage.totalTokens),
                totalCost: count(aiUsage.cost),
                count: count()
            })
            .from(aiUsage)
            .where(
                and(
                    eq(aiUsage.userId, userId),
                    gte(aiUsage.createdAt, startDate)
                )
            )
        
        return {
            totalTokens: Number(result[0]?.totalTokens || 0),
            totalCost: Number(result[0]?.totalCost || 0),
            count: Number(result[0]?.count || 0)
        }
    }
    
    static async getUserLimits(userId: string) {
        const result = await db
            .select()
            .from(aiUsageLimits)
            .where(eq(aiUsageLimits.userId, userId))
            .limit(1)
        
        return result[0] || null
    }
    
    private static async createAlert(userId: string, alert: {
        type: string
        message: string
    }) {
        await db.insert(aiUsageAlerts).values({
            userId,
            type: alert.type,
            message: alert.message
        })
    }
}
