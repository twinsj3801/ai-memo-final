// components/ai/ai-error-state.tsx
// AI 에러 상태 표시 컴포넌트
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

'use client'

import { XCircle, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AIErrorStateProps {
    error: string
    onRetry: () => void
    onDismiss: () => void
}

export function AIErrorState({
    error,
    onRetry,
    onDismiss
}: AIErrorStateProps) {
    return (
        <div className="flex items-center justify-center p-6">
            <div className="text-center space-y-4">
                <XCircle className="h-12 w-12 text-red-500 mx-auto" />
                
                <div className="space-y-2">
                    <h3 className="text-lg font-medium text-gray-900">
                        AI 처리 실패
                    </h3>
                    <p className="text-sm text-gray-600 max-w-md">
                        {error}
                    </p>
                </div>
                
                <div className="flex gap-2 justify-center">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onRetry}
                    >
                        <RefreshCw className="h-4 w-4 mr-1" />
                        다시 시도
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onDismiss}
                    >
                        <X className="h-4 w-4 mr-1" />
                        닫기
                    </Button>
                </div>
            </div>
        </div>
    )
}
