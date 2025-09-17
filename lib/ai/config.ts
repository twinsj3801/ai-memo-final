// lib/ai/config.ts
// AI 서비스 설정 관리
// 환경변수에서 Gemini API 설정을 로드하고 검증
// 관련 파일: gemini-client.ts, types.ts

import { GeminiConfig } from './types'

export function getGeminiConfig(): GeminiConfig {
  const config: GeminiConfig = {
    apiKey: process.env.GEMINI_API_KEY!,
    model: process.env.GEMINI_MODEL || 'gemini-2.0-flash-001',
    maxTokens: parseInt(process.env.GEMINI_MAX_TOKENS || '8192'),
    timeout: parseInt(process.env.GEMINI_TIMEOUT_MS || '10000'),
    debug: process.env.GEMINI_DEBUG === 'true',
    rateLimitPerMinute: parseInt(process.env.GEMINI_RATE_LIMIT || '60')
  }

  // 필수 설정 검증
  if (!config.apiKey) {
    throw new Error('GEMINI_API_KEY is required')
  }

  // 설정 값 유효성 검사
  if (config.maxTokens <= 0 || config.maxTokens > 32768) {
    throw new Error('GEMINI_MAX_TOKENS must be between 1 and 32768')
  }

  if (config.timeout <= 0 || config.timeout > 60000) {
    throw new Error('GEMINI_TIMEOUT_MS must be between 1 and 60000')
  }

  if (config.rateLimitPerMinute <= 0) {
    throw new Error('GEMINI_RATE_LIMIT must be greater than 0')
  }

  return config
}

export function validateEnvironment(): void {
  try {
    getGeminiConfig()
  } catch (error) {
    console.error('Gemini configuration validation failed:', error)
    throw error
  }
}
