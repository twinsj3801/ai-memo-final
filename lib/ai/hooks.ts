// lib/ai/hooks.ts
// AI 처리 상태 관리 훅
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

'use client'

import { useState, useCallback, useRef, useTransition } from 'react'
import { AIProcessStatus, AIProcessState, STATUS_MESSAGES } from './status'

export function useAIProcess() {
    const [state, setState] = useState<AIProcessState>({
        status: AIProcessStatus.IDLE,
        message: STATUS_MESSAGES[AIProcessStatus.IDLE]
    })
    
    const [isPending, startTransition] = useTransition()
    const abortControllerRef = useRef<AbortController | null>(null)
    
    const startProcess = useCallback((processFn: () => Promise<unknown>) => {
        setState({
            status: AIProcessStatus.LOADING,
            message: STATUS_MESSAGES[AIProcessStatus.LOADING],
            startTime: new Date()
        })
        
        abortControllerRef.current = new AbortController()
        
        startTransition(() => {
            processFn()
                .then((result) => {
                    setState({
                        status: AIProcessStatus.SUCCESS,
                        message: STATUS_MESSAGES[AIProcessStatus.SUCCESS],
                        endTime: new Date(),
                        duration: Date.now() - (state.startTime?.getTime() || 0)
                    })
                    return result
                })
                .catch((error) => {
                    if (error.name === 'AbortError') {
                        setState({
                            status: AIProcessStatus.CANCELLED,
                            message: STATUS_MESSAGES[AIProcessStatus.CANCELLED]
                        })
                    } else {
                        setState({
                            status: AIProcessStatus.ERROR,
                            message: STATUS_MESSAGES[AIProcessStatus.ERROR],
                            error: error.message
                        })
                    }
                    throw error
                })
        })
    }, [state.startTime])
    
    const cancelProcess = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
        }
    }, [])
    
    const resetState = useCallback(() => {
        setState({
            status: AIProcessStatus.IDLE,
            message: STATUS_MESSAGES[AIProcessStatus.IDLE]
        })
    }, [])
    
    return {
        state,
        isPending,
        startProcess,
        cancelProcess,
        resetState
    }
}
