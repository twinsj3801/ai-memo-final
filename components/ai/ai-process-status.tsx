// components/ai/ai-process-status.tsx
// AI 처리 상태 통합 컴포넌트
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

'use client'

import { AIProcessState, AIProcessStatus } from '@/lib/ai/status'
import { AILoadingState } from './ai-loading-state'
import { AIErrorState } from './ai-error-state'
import { AISuccessState } from './ai-success-state'

interface AIProcessStatusProps {
    state: AIProcessState
    onRetry?: () => void
    onCancel?: () => void
    onDismiss?: () => void
    onViewResult?: () => void
}

export function AIProcessStatusComponent({
    state,
    onRetry,
    onCancel,
    onDismiss,
    onViewResult
}: AIProcessStatusProps) {
    if (state.status === AIProcessStatus.LOADING) {
        return (
            <AILoadingState
                status={state.status}
                message={state.message}
                progress={state.progress}
                onCancel={onCancel}
            />
        )
    }
    
    if (state.status === AIProcessStatus.ERROR) {
        return (
            <AIErrorState
                error={state.error || '알 수 없는 오류가 발생했습니다'}
                onRetry={onRetry || (() => {})}
                onDismiss={onDismiss || (() => {})}
            />
        )
    }
    
    if (state.status === AIProcessStatus.SUCCESS) {
        return (
            <AISuccessState
                message={state.message}
                duration={state.duration}
                onViewResult={onViewResult}
            />
        )
    }
    
    return null
}
