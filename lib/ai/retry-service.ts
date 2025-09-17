// lib/ai/retry-service.ts
// AI 재시도 서비스
// Story 4.7: AI 처리 에러 핸들링

import { AIError, AIErrorType, AIErrorSeverity } from './errors'

export class AIRetryService {
    static async withRetry<T>(
        operation: () => Promise<T>,
        maxRetries: number = 3,
        baseDelay: number = 1000
    ): Promise<T> {
        let lastError: AIError
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await operation()
            } catch (error) {
                const aiError = this.classifyError(error)
                lastError = aiError
                
                // 재시도 불가능한 에러는 즉시 throw
                if (!aiError.retryable) {
                    throw aiError
                }
                
                // 마지막 시도가 아니면 대기 후 재시도
                if (attempt < maxRetries) {
                    const delay = aiError.retryAfter 
                        ? aiError.retryAfter * 1000 
                        : baseDelay * Math.pow(2, attempt - 1)
                    
                    await this.sleep(delay)
                }
            }
        }
        
        throw lastError!
    }
    
    private static classifyError(error: unknown): AIError {
        // 간단한 에러 분류 (실제로는 AIErrorHandler 사용)
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        
        if (error instanceof Error && error.name === 'AbortError') {
            return {
                type: 'TIMEOUT_ERROR' as AIErrorType,
                severity: 'medium' as AIErrorSeverity,
                message: errorMessage,
                userMessage: 'AI 처리 시간이 초과되었습니다.',
                solution: '잠시 후 다시 시도해주세요.',
                retryable: true,
                retryAfter: 10,
                originalError: error,
                timestamp: new Date()
            }
        }
        
        return {
            type: 'UNKNOWN_ERROR' as AIErrorType,
            severity: 'high' as AIErrorSeverity,
            message: errorMessage,
            userMessage: '예상치 못한 오류가 발생했습니다.',
            solution: '잠시 후 다시 시도해주세요.',
            retryable: true,
            retryAfter: 5,
            originalError: error,
            timestamp: new Date()
        }
    }
    
    private static sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms))
    }
}
