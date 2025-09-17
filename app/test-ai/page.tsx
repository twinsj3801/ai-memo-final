// app/test-ai/page.tsx
// AI 테스트 페이지
// Gemini API 연결 상태와 텍스트 생성을 테스트하는 페이지
// 관련 파일: lib/ai/gemini-client.ts, app/api/ai/test/route.ts

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'

export default function TestAIPage() {
  const [prompt, setPrompt] = useState('안녕하세요! 간단한 인사말을 해주세요.')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const testHealthCheck = async () => {
    setLoading(true)
    setError('')
    
    try {
      const res = await fetch('/api/ai/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })
      
      const data = await res.json()
      
      if (res.ok) {
        setResponse(`✅ 헬스체크 성공: ${JSON.stringify(data, null, 2)}`)
      } else {
        setError(`❌ 헬스체크 실패: ${JSON.stringify(data, null, 2)}`)
      }
    } catch (err) {
      setError(`❌ 네트워크 에러: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  const testTextGeneration = async () => {
    setLoading(true)
    setError('')
    
    try {
      const res = await fetch('/api/ai/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt }),
      })
      
      const data = await res.json()
      
      if (res.ok) {
        setResponse(`✅ 텍스트 생성 성공:\n\n${data.response}`)
      } else {
        setError(`❌ 텍스트 생성 실패: ${JSON.stringify(data, null, 2)}`)
      }
    } catch (err) {
      setError(`❌ 네트워크 에러: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <h1 className="text-3xl font-bold mb-6">AI 테스트 페이지</h1>
      
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">1. 헬스체크 테스트</h2>
          <p className="text-gray-600 mb-4">
            Gemini API 연결 상태를 확인합니다.
          </p>
          <Button 
            onClick={testHealthCheck} 
            disabled={loading}
            className="w-full"
          >
            {loading ? '테스트 중...' : '헬스체크 실행'}
          </Button>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">2. 텍스트 생성 테스트</h2>
          <p className="text-gray-600 mb-4">
            프롬프트를 입력하고 AI가 생성한 텍스트를 확인합니다.
          </p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                프롬프트:
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="AI에게 요청할 내용을 입력하세요..."
                className="min-h-[100px]"
              />
            </div>
            
            <Button 
              onClick={testTextGeneration} 
              disabled={loading || !prompt.trim()}
              className="w-full"
            >
              {loading ? '생성 중...' : '텍스트 생성'}
            </Button>
          </div>
        </Card>

        {(response || error) && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">결과</h2>
            <div className="bg-gray-50 p-4 rounded-lg">
              <pre className="whitespace-pre-wrap text-sm">
                {error || response}
              </pre>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
