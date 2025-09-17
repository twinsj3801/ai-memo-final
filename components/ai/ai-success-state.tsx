// components/ai/ai-success-state.tsx
// AI 성공 상태 표시 컴포넌트
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

'use client'

import { CheckCircle, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AISuccessStateProps {
    message: string
    result?: string
    duration?: number
    onViewResult?: () => void
}

export function AISuccessState({
    message,
    result,
    duration,
    onViewResult
}: AISuccessStateProps) {
    return (
        <div className="flex items-center justify-center p-6">
            <div className="text-center space-y-4">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                
                <div className="space-y-2">
                    <h3 className="text-lg font-medium text-gray-900">
                        {message}
                    </h3>
                    {duration && (
                        <p className="text-sm text-gray-500">
                            처리 시간: {duration}ms
                        </p>
                    )}
                    {result && (
                        <div className="max-w-md mx-auto">
                            <p className="text-sm text-gray-600 line-clamp-3">
                                {result}
                            </p>
                        </div>
                    )}
                </div>
                
                {onViewResult && (
                    <Button
                        size="sm"
                        onClick={onViewResult}
                    >
                        <Eye className="h-4 w-4 mr-1" />
                        결과 보기
                    </Button>
                )}
            </div>
        </div>
    )
}
