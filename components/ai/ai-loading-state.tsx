// components/ai/ai-loading-state.tsx
// AI 로딩 상태 표시 컴포넌트
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

'use client'

import { Loader2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AIProcessStatus } from '@/lib/ai/status'

interface AILoadingStateProps {
    status: AIProcessStatus
    message: string
    progress?: number
    onCancel?: () => void
}

export function AILoadingState({
    status,
    message,
    progress,
    onCancel
}: AILoadingStateProps) {
    return (
        <div className="flex items-center justify-center p-6">
            <div className="text-center space-y-4">
                <div className="relative">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-500" />
                    {status === AIProcessStatus.LOADING && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-6 h-6 border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
                        </div>
                    )}
                </div>
                
                <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-900">{message}</p>
                    {progress !== undefined && (
                        <div className="w-48 mx-auto">
                            <div className="bg-gray-200 rounded-full h-2">
                                <div 
                                    className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">{progress}%</p>
                        </div>
                    )}
                </div>
                
                {onCancel && status === AIProcessStatus.LOADING && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        className="mt-2"
                    >
                        <X className="h-4 w-4 mr-1" />
                        취소
                    </Button>
                )}
            </div>
        </div>
    )
}
