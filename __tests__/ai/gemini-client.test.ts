// __tests__/ai/gemini-client.test.ts
// Gemini 클라이언트 테스트
// API 클라이언트의 기본 기능과 에러 처리를 테스트
// 관련 파일: lib/ai/gemini-client.ts

import { describe, test, expect, beforeEach, vi } from 'vitest'
import { GeminiClient } from '../../lib/ai/gemini-client'
import { GeminiError } from '../../lib/ai/errors'

// Mock @google/genai
vi.mock('@google/genai', () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: {
      generateContent: vi.fn()
    }
  }))
}))

describe('GeminiClient', () => {
  let client: GeminiClient

  beforeEach(() => {
    // 환경변수 설정
    process.env.GEMINI_API_KEY = 'test-api-key'
    process.env.GEMINI_MODEL = 'gemini-2.0-flash-001'
    process.env.GEMINI_MAX_TOKENS = '8192'
    process.env.GEMINI_TIMEOUT_MS = '10000'
    process.env.GEMINI_DEBUG = 'false'
    process.env.GEMINI_RATE_LIMIT = '60'
    
    client = new GeminiClient()
  })

  test('should initialize with correct config', () => {
    expect(client).toBeDefined()
  })

  test('should handle API errors gracefully', async () => {
    // Mock API error response
    const mockGenerateContent = vi.fn().mockRejectedValue(new Error('API Error'))
    
    // @ts-ignore
    client.client.models.generateContent = mockGenerateContent

    await expect(client.generateText('test prompt')).rejects.toThrow()
  })

  test('should respect token limits', async () => {
    const longText = 'a'.repeat(50000) // 매우 긴 텍스트
    
    await expect(client.generateText(longText)).rejects.toThrow()
  })

  test('should log usage statistics', async () => {
    const mockResponse = {
      text: 'Test response',
      finishReason: 'stop',
      safetyRatings: []
    }
    
    // @ts-ignore
    client.client.models.generateContent = vi.fn().mockResolvedValue(mockResponse)

    await client.generateText('test prompt')
    
    const usageStats = await client.getUsageStats()
    expect(usageStats).toHaveLength(1)
    expect(usageStats[0].success).toBe(true)
  })

  test('should perform health check', async () => {
    const mockResponse = {
      text: 'Hello',
      finishReason: 'stop',
      safetyRatings: []
    }
    
    // @ts-ignore
    client.client.models.generateContent = vi.fn().mockResolvedValue(mockResponse)

    const isHealthy = await client.healthCheck()
    expect(isHealthy).toBe(true)
  })
})
