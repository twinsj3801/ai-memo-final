// components/ai/ai-error-display.tsx
// AI 에러 표시 컴포넌트
// Story 4.7: AI 처리 에러 핸들링

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { 
    Info, 
    AlertTriangle, 
    AlertCircle, 
    XCircle, 
    RefreshCw, 
    X, 
    ChevronDown,
    Bug
} from 'lucide-react'
import { AIError, AIErrorSeverity } from '@/lib/ai/errors'

interface AIErrorDisplayProps {
    error: AIError
    onRetry?: () => void
    onDismiss?: () => void
    onReport?: () => void
}

export function AIErrorDisplay({
    error,
    onRetry,
    onDismiss,
    onReport
}: AIErrorDisplayProps) {
    const [showDetails, setShowDetails] = useState(false)
    
    const getErrorIcon = (severity: AIErrorSeverity) => {
        switch (severity) {
            case AIErrorSeverity.LOW:
                return <Info className="h-5 w-5 text-blue-500" />
            case AIErrorSeverity.MEDIUM:
                return <AlertTriangle className="h-5 w-5 text-yellow-500" />
            case AIErrorSeverity.HIGH:
                return <AlertCircle className="h-5 w-5 text-orange-500" />
            case AIErrorSeverity.CRITICAL:
                return <XCircle className="h-5 w-5 text-red-500" />
        }
    }
    
    const getErrorColor = (severity: AIErrorSeverity) => {
        switch (severity) {
            case AIErrorSeverity.LOW:
                return 'border-blue-200 bg-blue-50'
            case AIErrorSeverity.MEDIUM:
                return 'border-yellow-200 bg-yellow-50'
            case AIErrorSeverity.HIGH:
                return 'border-orange-200 bg-orange-50'
            case AIErrorSeverity.CRITICAL:
                return 'border-red-200 bg-red-50'
        }
    }
    
    return (
        <div className={`border rounded-lg p-4 ${getErrorColor(error.severity)}`}>
            <div className="flex items-start gap-3">
                {getErrorIcon(error.severity)}
                
                <div className="flex-1 space-y-2">
                    <div>
                        <h3 className="font-medium text-gray-900">
                            {error.userMessage}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">
                            {error.solution}
                        </p>
                    </div>
                    
                    {error.retryAfter && (
                        <div className="text-sm text-gray-500">
                            {error.retryAfter}초 후 재시도 가능합니다.
                        </div>
                    )}
                    
                    <div className="flex items-center gap-2">
                        {error.retryable && onRetry && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={onRetry}
                                disabled={!!(error.retryAfter && error.retryAfter > 0)}
                            >
                                <RefreshCw className="h-4 w-4 mr-1" />
                                다시 시도
                            </Button>
                        )}
                        
                        {onDismiss && (
                            <Button
                                size="sm"
                                variant="ghost"
                                onClick={onDismiss}
                            >
                                <X className="h-4 w-4 mr-1" />
                                닫기
                            </Button>
                        )}
                        
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setShowDetails(!showDetails)}
                        >
                            <ChevronDown className={`h-4 w-4 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
                        </Button>
                    </div>
                    
                    {showDetails && (
                        <div className="mt-3 p-3 bg-gray-100 rounded-md">
                            <h4 className="text-sm font-medium text-gray-900 mb-2">
                                기술적 세부사항
                            </h4>
                            <div className="text-xs text-gray-600 space-y-1">
                                <p><strong>에러 타입:</strong> {error.type}</p>
                                <p><strong>발생 시간:</strong> {error.timestamp.toLocaleString()}</p>
                                <p><strong>원본 메시지:</strong> {error.message}</p>
                                {error.context?.code ? (
                                    <p><strong>에러 코드:</strong> {String(error.context.code)}</p>
                                ) : null}
                            </div>
                            
                            {onReport && (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={onReport}
                                    className="mt-2"
                                >
                                    <Bug className="h-4 w-4 mr-1" />
                                    오류 신고
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
