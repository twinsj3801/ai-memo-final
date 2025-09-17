// lib/ai/types.ts
// AI 서비스 관련 타입 정의
// Gemini API 요청/응답 타입과 공통 인터페이스를 정의
// 관련 파일: gemini-client.ts, config.ts, errors.ts

export interface GeminiConfig {
  apiKey: string
  model: string
  maxTokens: number
  timeout: number
  debug: boolean
  rateLimitPerMinute: number
}

export interface GeminiRequest {
  prompt: string
  maxTokens?: number
  temperature?: number
  topP?: number
  topK?: number
}

export interface GeminiResponse {
  text: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  finishReason: string
  safetyRatings: Array<{
    category: string
    probability: string
  }>
}

export interface APIUsageLog {
  timestamp: Date
  model: string
  inputTokens: number
  outputTokens: number
  latencyMs: number
  success: boolean
  error?: string
}

export interface AIService {
  generateText(prompt: string): Promise<string>
  healthCheck(): Promise<boolean>
  getUsageStats(): Promise<APIUsageLog[]>
}
