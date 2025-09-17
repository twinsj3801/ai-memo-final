// lib/ai/utils.ts
// AI 서비스 유틸리티 함수
// 토큰 계산, 사용량 추적, 재시도 로직 등 공통 기능
// 관련 파일: gemini-client.ts, types.ts

import { APIUsageLog } from './types'

export function estimateTokens(text: string): number {
  // 대략적인 토큰 수 계산 (1 토큰 ≈ 4 문자)
  return Math.ceil(text.length / 4)
}

export function validateTokenLimit(
  inputTokens: number,
  maxTokens: number = 8192
): boolean {
  // 응답용 토큰도 고려하여 여유분 확보
  const reservedTokens = 2000
  return inputTokens <= maxTokens - reservedTokens
}

export function logAPIUsage(log: APIUsageLog): void {
  // 개발 환경에서는 콘솔 출력
  if (process.env.NODE_ENV === 'development') {
    console.log('[Gemini API Usage]', {
      ...log,
      timestamp: log.timestamp.toISOString()
    })
  }

  // 프로덕션에서는 실제 로깅 시스템으로 전송
  // TODO: 로깅 시스템 연동
}

export async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  backoffMs: number = 1000
): Promise<T> {
  let lastError: Error

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error as Error

      // 재시도 불가능한 에러는 즉시 throw
      if (isNonRetryableError(error)) {
        throw error
      }

      if (attempt < maxRetries) {
        await sleep(backoffMs * attempt)
      }
    }
  }

  throw lastError!
}

function isNonRetryableError(error: unknown): boolean {
  // 에러 타입에 따른 재시도 가능 여부 판단
  if (error && typeof error === 'object' && 'type' in error) {
    const nonRetryableTypes = [
      'API_KEY_INVALID',
      'QUOTA_EXCEEDED', 
      'CONTENT_FILTERED'
    ]
    return nonRetryableTypes.includes((error as { type: string }).type)
  }
  return false
}
