// lib/ai/error-monitoring.ts
// AI 에러 모니터링 서비스
// Story 4.7: AI 처리 에러 핸들링

import { AIError } from './errors'

export class AIErrorMonitoring {
    static async logError(error: AIError, context?: Record<string, unknown>) {
        // 콘솔 로깅 (개발 환경)
        if (process.env.NODE_ENV === 'development') {
            console.error('AI Error:', error, context)
        }
        
        // 에러 모니터링 서비스로 전송 (프로덕션)
        if (process.env.NODE_ENV === 'production') {
            try {
                await fetch('/api/ai/error-report', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        error: {
                            type: error.type,
                            severity: error.severity,
                            message: error.message,
                            timestamp: error.timestamp,
                            context: { ...error.context, ...context }
                        }
                    })
                })
            } catch (reportError) {
                console.error('Failed to report error:', reportError)
            }
        }
    }
    
    static async getErrorStats(timeRange: 'hour' | 'day' | 'week') {
        try {
            const response = await fetch(`/api/ai/error-stats?range=${timeRange}`)
            return await response.json()
        } catch (error) {
            console.error('Failed to fetch error stats:', error)
            return null
        }
    }
}
