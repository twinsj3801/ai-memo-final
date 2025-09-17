// lib/ai/error-handler.ts
// AI 에러 핸들링 및 분류
// Story 4.7: AI 처리 에러 핸들링

import { AIError, AIErrorType, AI_ERROR_MESSAGES } from './errors'

export class AIErrorHandler {
    static classifyError(error: unknown): AIError {
        const timestamp = new Date()
        
        // 타입 가드 함수
        const isErrorWithCode = (err: unknown): err is { code: number; message?: string } => {
            return typeof err === 'object' && err !== null && 'code' in err
        }
        
        const isErrorWithName = (err: unknown): err is { name: string; message?: string } => {
            return typeof err === 'object' && err !== null && 'name' in err
        }
        
        const isErrorWithMessage = (err: unknown): err is { message: string } => {
            return typeof err === 'object' && err !== null && 'message' in err
        }
        
        // Gemini API 에러 분류
        if (isErrorWithCode(error) && error.code === 400) {
            if (isErrorWithMessage(error) && error.message?.includes('API key')) {
                return this.createError(AIErrorType.API_KEY_INVALID, error, timestamp)
            }
            if (isErrorWithMessage(error) && error.message?.includes('quota')) {
                return this.createError(AIErrorType.API_KEY_QUOTA_EXCEEDED, error, timestamp)
            }
            if (isErrorWithMessage(error) && error.message?.includes('content')) {
                return this.createError(AIErrorType.CONTENT_FILTERED, error, timestamp)
            }
        }
        
        if (isErrorWithCode(error) && error.code === 401) {
            return this.createError(AIErrorType.API_KEY_EXPIRED, error, timestamp)
        }
        
        if (isErrorWithCode(error) && error.code === 429) {
            return this.createError(AIErrorType.API_RATE_LIMIT_EXCEEDED, error, timestamp)
        }
        
        if (isErrorWithCode(error) && error.code === 503) {
            return this.createError(AIErrorType.API_SERVICE_UNAVAILABLE, error, timestamp)
        }
        
        // 네트워크 에러 분류
        if (isErrorWithName(error) && error.name === 'AbortError') {
            return this.createError(AIErrorType.TIMEOUT_ERROR, error, timestamp)
        }
        
        if (isErrorWithName(error) && (error.name === 'NetworkError' || (isErrorWithCode(error) && String(error.code) === 'NETWORK_ERROR'))) {
            return this.createError(AIErrorType.NETWORK_ERROR, error, timestamp)
        }
        
        // 타임아웃 에러 분류
        if (isErrorWithMessage(error) && error.message?.includes('timeout')) {
            return this.createError(AIErrorType.TIMEOUT_ERROR, error, timestamp)
        }
        
        // 기본 에러
        return this.createError(AIErrorType.UNKNOWN_ERROR, error, timestamp)
    }
    
    private static createError(
        type: AIErrorType, 
        originalError: unknown, 
        timestamp: Date
    ): AIError {
        const config = AI_ERROR_MESSAGES[type]
        
        // 타입 가드 함수들
        const isErrorWithCode = (err: unknown): err is { code: number; message?: string } => {
            return typeof err === 'object' && err !== null && 'code' in err
        }
        
        const isErrorWithMessage = (err: unknown): err is { message: string } => {
            return typeof err === 'object' && err !== null && 'message' in err
        }
        
        const errorMessage = isErrorWithMessage(originalError) ? originalError.message : 'Unknown error'
        const errorCode = isErrorWithCode(originalError) ? originalError.code : undefined
        const errorStack = isErrorWithMessage(originalError) && 'stack' in originalError ? originalError.stack : undefined
        
        return {
            type,
            severity: config.severity,
            message: errorMessage,
            userMessage: config.userMessage,
            solution: config.solution,
            retryable: config.retryable,
            retryAfter: config.retryAfter,
            originalError,
            timestamp,
            context: {
                code: errorCode,
                status: errorCode,
                stack: errorStack
            }
        }
    }
}
