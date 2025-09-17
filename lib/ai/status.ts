// lib/ai/status.ts
// AI 처리 상태 관리 타입 정의
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

export enum AIProcessStatus {
    IDLE = 'idle',
    LOADING = 'loading',
    SUCCESS = 'success',
    ERROR = 'error',
    TIMEOUT = 'timeout',
    CANCELLED = 'cancelled'
}

export interface AIProcessState {
    status: AIProcessStatus
    message: string
    progress?: number
    error?: string
    startTime?: Date
    endTime?: Date
    duration?: number
}

export const STATUS_MESSAGES = {
    [AIProcessStatus.IDLE]: 'AI 처리를 시작하세요',
    [AIProcessStatus.LOADING]: 'AI가 처리 중입니다...',
    [AIProcessStatus.SUCCESS]: 'AI 처리가 완료되었습니다',
    [AIProcessStatus.ERROR]: 'AI 처리 중 오류가 발생했습니다',
    [AIProcessStatus.TIMEOUT]: 'AI 처리 시간이 초과되었습니다',
    [AIProcessStatus.CANCELLED]: 'AI 처리가 취소되었습니다'
}

export const STATUS_ICONS = {
    [AIProcessStatus.IDLE]: 'Play',
    [AIProcessStatus.LOADING]: 'Loader2',
    [AIProcessStatus.SUCCESS]: 'CheckCircle',
    [AIProcessStatus.ERROR]: 'XCircle',
    [AIProcessStatus.TIMEOUT]: 'Clock',
    [AIProcessStatus.CANCELLED]: 'X'
}
