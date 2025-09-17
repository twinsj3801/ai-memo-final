// app/api/ai/test/route.ts
// AI API 테스트 엔드포인트
// Gemini API 연결 상태와 기본 텍스트 생성을 테스트
// 관련 파일: lib/ai/gemini-client.ts

import { NextRequest, NextResponse } from 'next/server'
import { GeminiClient } from '@/lib/ai/gemini-client'
import { GeminiError } from '@/lib/ai/errors'

// 환경변수 직접 로드
if (!process.env.GEMINI_API_KEY) {
  process.env.GEMINI_API_KEY = 'AIzaSyCCh4TOzCuyubkr13bhiD8W1zpnGkoxSCs'
  process.env.GEMINI_MODEL = 'gemini-2.0-flash-001'
  process.env.GEMINI_MAX_TOKENS = '8192'
  process.env.GEMINI_TIMEOUT_MS = '10000'
  process.env.GEMINI_DEBUG = 'true'
  process.env.GEMINI_RATE_LIMIT = '60'
}

export async function GET() {
  try {
    const client = new GeminiClient()
    
    // 헬스체크
    const isHealthy = await client.healthCheck()
    
    if (!isHealthy) {
      return NextResponse.json(
        { error: 'Gemini API health check failed' },
        { status: 503 }
      )
    }

    return NextResponse.json({
      status: 'healthy',
      message: 'Gemini API is working correctly',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('AI test endpoint error:', error)
    
    if (error instanceof GeminiError) {
      return NextResponse.json(
        { 
          error: 'Gemini API Error',
          type: error.type,
          message: error.message 
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()
    
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json(
        { error: 'Prompt is required and must be a string' },
        { status: 400 }
      )
    }

    const client = new GeminiClient()
    const response = await client.generateText(prompt)
    
    return NextResponse.json({
      success: true,
      response,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('AI text generation error:', error)
    
    if (error instanceof GeminiError) {
      return NextResponse.json(
        { 
          error: 'Gemini API Error',
          type: error.type,
          message: error.message 
        },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
