// lib/ai/gemini-client.ts
// Gemini API 클라이언트 구현
// Google Gemini API와의 통신을 담당하는 메인 클라이언트
// 관련 파일: config.ts, types.ts, errors.ts, utils.ts

import { GoogleGenAI } from '@google/genai'
import { getGeminiConfig } from './config'
import { GeminiRequest, GeminiResponse, AIService, APIUsageLog } from './types'
import { GeminiError, mapGeminiError, AIErrorType } from './errors'
import { estimateTokens, validateTokenLimit, logAPIUsage, withRetry } from './utils'

export class GeminiClient implements AIService {
  private client: GoogleGenAI
  private config: ReturnType<typeof getGeminiConfig>
  private usageLogs: APIUsageLog[] = []

  constructor() {
    this.config = getGeminiConfig()
    this.client = new GoogleGenAI({
      apiKey: this.config.apiKey,
      vertexai: false
    })
  }

  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.generateText('Hello')
      return !!result
    } catch (error) {
      console.error('Gemini health check failed:', error)
      return false
    }
  }

  async generateText(prompt: string): Promise<string> {
    const startTime = Date.now()
    
    try {
      // 토큰 수 검증
      const inputTokens = estimateTokens(prompt)
      if (!validateTokenLimit(inputTokens, this.config.maxTokens)) {
        throw new GeminiError(
          AIErrorType.API_KEY_QUOTA_EXCEEDED,
          `Input too long: ${inputTokens} tokens exceeds limit`
        )
      }

      const response = await withRetry(async () => {
        return await this.client.models.generateContent({
          model: this.config.model,
          contents: prompt,
          config: {
            maxOutputTokens: this.config.maxTokens,
            temperature: 0.7,
            topP: 0.8,
            topK: 40
          }
        })
      })

      const latencyMs = Date.now() - startTime
      const text = response.text || ''
      const outputTokens = estimateTokens(text)
      
      // 사용량 로깅
      const usageLog: APIUsageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens,
        outputTokens,
        latencyMs,
        success: true
      }
      
      this.usageLogs.push(usageLog)
      logAPIUsage(usageLog)

      return text

    } catch (error) {
      const latencyMs = Date.now() - startTime
      const inputTokens = estimateTokens(prompt)
      
      // 에러 로깅
      const usageLog: APIUsageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens,
        outputTokens: 0,
        latencyMs,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      
      this.usageLogs.push(usageLog)
      logAPIUsage(usageLog)

      throw mapGeminiError(error)
    }
  }

  async getUsageStats(): Promise<APIUsageLog[]> {
    return [...this.usageLogs]
  }

  async generateWithOptions(request: GeminiRequest): Promise<GeminiResponse> {
    const startTime = Date.now()
    
    try {
      const inputTokens = estimateTokens(request.prompt)
      if (!validateTokenLimit(inputTokens, request.maxTokens || this.config.maxTokens)) {
        throw new GeminiError(
          AIErrorType.API_KEY_QUOTA_EXCEEDED,
          `Input too long: ${inputTokens} tokens exceeds limit`
        )
      }

      const response = await withRetry(async () => {
        return await this.client.models.generateContent({
          model: this.config.model,
          contents: request.prompt,
          config: {
            maxOutputTokens: request.maxTokens || this.config.maxTokens,
            temperature: request.temperature || 0.7,
            topP: request.topP || 0.8,
            topK: request.topK || 40
          }
        })
      })

      const latencyMs = Date.now() - startTime
      const text = response.text || ''
      const outputTokens = estimateTokens(text)
      
      const usageLog: APIUsageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens,
        outputTokens,
        latencyMs,
        success: true
      }
      
      this.usageLogs.push(usageLog)
      logAPIUsage(usageLog)

      return {
        text: text,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + outputTokens
        },
        finishReason: response.candidates?.[0]?.finishReason || 'stop',
        safetyRatings: []
      }

    } catch (error) {
      const latencyMs = Date.now() - startTime
      const inputTokens = estimateTokens(request.prompt)
      
      const usageLog: APIUsageLog = {
        timestamp: new Date(),
        model: this.config.model,
        inputTokens,
        outputTokens: 0,
        latencyMs,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
      
      this.usageLogs.push(usageLog)
      logAPIUsage(usageLog)

      throw mapGeminiError(error)
    }
  }
}
