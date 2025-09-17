// lib/ai/error-hooks.ts
// AI 에러 처리 훅
// Story 4.7: AI 처리 에러 핸들링

'use client'

import { useState, useCallback } from 'react'
import { AIError } from './errors'
import { AIErrorHandler } from './error-handler'
import { AIRetryService } from './retry-service'
import { AIErrorMonitoring } from './error-monitoring'

export function useAIErrorHandling() {
    const [error, setError] = useState<AIError | null>(null)
    const [isRetrying, setIsRetrying] = useState(false)
    
    const handleError = useCallback((error: unknown, context?: Record<string, unknown>) => {
        const aiError = AIErrorHandler.classifyError(error)
        setError(aiError)
        
        // 에러 로깅
        AIErrorMonitoring.logError(aiError, context)
    }, [])
    
    const retry = useCallback(async (operation: () => Promise<unknown>) => {
        if (!error?.retryable) return
        
        setIsRetrying(true)
        try {
            await AIRetryService.withRetry(operation)
            setError(null)
        } catch (retryError) {
            handleError(retryError)
        } finally {
            setIsRetrying(false)
        }
    }, [error, handleError])
    
    const dismissError = useCallback(() => {
        setError(null)
    }, [])
    
    const reportError = useCallback(() => {
        if (error) {
            AIErrorMonitoring.logError(error, { reported: true })
            // 사용자에게 신고 완료 알림
        }
    }, [error])
    
    return {
        error,
        isRetrying,
        handleError,
        retry,
        dismissError,
        reportError
    }
}
