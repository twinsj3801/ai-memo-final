// lib/ai/errors.ts
// AI 에러 타입 정의 및 처리
// Story 4.7: AI 처리 에러 핸들링

export enum AIErrorType {
    // 인증 관련
    API_KEY_INVALID = 'API_KEY_INVALID',
    API_KEY_EXPIRED = 'API_KEY_EXPIRED',
    API_KEY_QUOTA_EXCEEDED = 'API_KEY_QUOTA_EXCEEDED',
    
    // 네트워크 관련
    NETWORK_ERROR = 'NETWORK_ERROR',
    TIMEOUT_ERROR = 'TIMEOUT_ERROR',
    CONNECTION_REFUSED = 'CONNECTION_REFUSED',
    
    // API 서비스 관련
    API_SERVICE_UNAVAILABLE = 'API_SERVICE_UNAVAILABLE',
    API_RATE_LIMIT_EXCEEDED = 'API_RATE_LIMIT_EXCEEDED',
    API_QUOTA_EXCEEDED = 'API_QUOTA_EXCEEDED',
    
    // 콘텐츠 관련
    CONTENT_FILTERED = 'CONTENT_FILTERED',
    CONTENT_TOO_LONG = 'CONTENT_TOO_LONG',
    CONTENT_EMPTY = 'CONTENT_EMPTY',
    
    // 처리 관련
    PROCESSING_ERROR = 'PROCESSING_ERROR',
    INVALID_RESPONSE = 'INVALID_RESPONSE',
    PARSING_ERROR = 'PARSING_ERROR',
    
    // 시스템 관련
    UNKNOWN_ERROR = 'UNKNOWN_ERROR',
    INTERNAL_ERROR = 'INTERNAL_ERROR'
}

export enum AIErrorSeverity {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
    CRITICAL = 'critical'
}

export interface AIError {
    type: AIErrorType
    severity: AIErrorSeverity
    message: string
    userMessage: string
    solution: string
    retryable: boolean
    retryAfter?: number // seconds
    originalError?: unknown
    timestamp: Date
    context?: Record<string, unknown>
}

// Gemini API 전용 에러 클래스
export class GeminiError extends Error implements AIError {
    public readonly type: AIErrorType
    public readonly severity: AIErrorSeverity
    public readonly retryable: boolean
    public readonly retryAfter?: number
    public readonly originalError?: unknown
    public readonly context?: Record<string, unknown>
    public readonly userMessage: string
    public readonly solution: string
    public readonly timestamp: Date

    constructor(
        type: AIErrorType,
        message: string,
        originalError?: unknown,
        context?: Record<string, unknown>
    ) {
        super(message)
        this.name = 'GeminiError'
        this.type = type
        this.severity = AI_ERROR_MESSAGES[type].severity
        this.retryable = AI_ERROR_MESSAGES[type].retryable
        this.retryAfter = AI_ERROR_MESSAGES[type].retryAfter
        this.originalError = originalError
        this.context = context
        this.userMessage = AI_ERROR_MESSAGES[type].userMessage
        this.solution = AI_ERROR_MESSAGES[type].solution
        this.timestamp = new Date()
    }
}

// Gemini API 에러를 AIError로 매핑하는 함수
export function mapGeminiError(error: unknown, context?: Record<string, unknown>): AIError {
    // 타입 가드 함수
    const isErrorWithStatus = (err: unknown): err is { status: number } => {
        return typeof err === 'object' && err !== null && 'status' in err
    }
    
    // HTTP 상태 코드 기반 에러 매핑
    if (isErrorWithStatus(error) && error.status === 401) {
        return new GeminiError(AIErrorType.API_KEY_INVALID, 'API 키가 유효하지 않습니다.', error, context)
    }
    
    if (isErrorWithStatus(error) && error.status === 403) {
        return new GeminiError(AIErrorType.API_KEY_QUOTA_EXCEEDED, 'API 사용 한도를 초과했습니다.', error, context)
    }
    
    if (isErrorWithStatus(error) && error.status === 429) {
        return new GeminiError(AIErrorType.API_RATE_LIMIT_EXCEEDED, '요청 한도를 초과했습니다.', error, context)
    }
    
    if (isErrorWithStatus(error) && error.status >= 500) {
        return new GeminiError(AIErrorType.API_SERVICE_UNAVAILABLE, 'API 서비스가 사용할 수 없습니다.', error, context)
    }
    
    // 타입 가드 함수 추가
    const isErrorWithCode = (err: unknown): err is { code: string } => {
        return typeof err === 'object' && err !== null && 'code' in err
    }
    
    const isErrorWithMessage = (err: unknown): err is { message: string } => {
        return typeof err === 'object' && err !== null && 'message' in err
    }
    
    if (isErrorWithCode(error) && (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED')) {
        return new GeminiError(AIErrorType.NETWORK_ERROR, '네트워크 연결에 실패했습니다.', error, context)
    }
    
    if (isErrorWithCode(error) && error.code === 'ETIMEDOUT') {
        return new GeminiError(AIErrorType.TIMEOUT_ERROR, '요청 시간이 초과되었습니다.', error, context)
    }
    
    // Gemini API 특정 에러 처리
    if (isErrorWithMessage(error) && error.message?.includes('SAFETY')) {
        return new GeminiError(AIErrorType.CONTENT_FILTERED, '콘텐츠가 안전 정책에 위배됩니다.', error, context)
    }
    
    if (isErrorWithMessage(error) && error.message?.includes('QUOTA_EXCEEDED')) {
        return new GeminiError(AIErrorType.API_QUOTA_EXCEEDED, 'API 사용 한도를 초과했습니다.', error, context)
    }
    
    // 기본 에러
    return new GeminiError(AIErrorType.UNKNOWN_ERROR, '알 수 없는 오류가 발생했습니다.', error, context)
}

export const AI_ERROR_MESSAGES: Record<AIErrorType, {
    userMessage: string
    solution: string
    severity: AIErrorSeverity
    retryable: boolean
    retryAfter?: number
}> = {
    [AIErrorType.API_KEY_INVALID]: {
        userMessage: 'AI 서비스 인증에 실패했습니다.',
        solution: '관리자에게 문의하여 API 키를 확인해주세요.',
        severity: AIErrorSeverity.CRITICAL,
        retryable: false
    },
    [AIErrorType.API_KEY_EXPIRED]: {
        userMessage: 'AI 서비스 인증이 만료되었습니다.',
        solution: '관리자에게 문의하여 API 키를 갱신해주세요.',
        severity: AIErrorSeverity.CRITICAL,
        retryable: false
    },
    [AIErrorType.API_KEY_QUOTA_EXCEEDED]: {
        userMessage: 'AI 서비스 사용 한도를 초과했습니다.',
        solution: '내일 다시 시도하거나 관리자에게 문의해주세요.',
        severity: AIErrorSeverity.HIGH,
        retryable: true,
        retryAfter: 86400 // 24시간
    },
    [AIErrorType.NETWORK_ERROR]: {
        userMessage: '네트워크 연결에 문제가 발생했습니다.',
        solution: '인터넷 연결을 확인하고 다시 시도해주세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 5
    },
    [AIErrorType.TIMEOUT_ERROR]: {
        userMessage: 'AI 처리 시간이 초과되었습니다.',
        solution: '잠시 후 다시 시도하거나 노트 내용을 줄여보세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 10
    },
    [AIErrorType.API_SERVICE_UNAVAILABLE]: {
        userMessage: 'AI 서비스가 일시적으로 사용할 수 없습니다.',
        solution: '잠시 후 다시 시도해주세요.',
        severity: AIErrorSeverity.HIGH,
        retryable: true,
        retryAfter: 60
    },
    [AIErrorType.API_RATE_LIMIT_EXCEEDED]: {
        userMessage: '요청이 너무 빈번합니다.',
        solution: '잠시 후 다시 시도해주세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 30
    },
    [AIErrorType.CONTENT_FILTERED]: {
        userMessage: '노트 내용이 AI 정책에 위배됩니다.',
        solution: '노트 내용을 수정한 후 다시 시도해주세요.',
        severity: AIErrorSeverity.LOW,
        retryable: false
    },
    [AIErrorType.CONTENT_TOO_LONG]: {
        userMessage: '노트 내용이 너무 깁니다.',
        solution: '노트 내용을 줄이거나 여러 개로 나누어 시도해주세요.',
        severity: AIErrorSeverity.LOW,
        retryable: false
    },
    [AIErrorType.CONTENT_EMPTY]: {
        userMessage: '처리할 내용이 없습니다.',
        solution: '노트에 내용을 입력한 후 다시 시도해주세요.',
        severity: AIErrorSeverity.LOW,
        retryable: false
    },
    [AIErrorType.PROCESSING_ERROR]: {
        userMessage: 'AI 처리 중 오류가 발생했습니다.',
        solution: '잠시 후 다시 시도해주세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 5
    },
    [AIErrorType.INVALID_RESPONSE]: {
        userMessage: 'AI 응답을 처리할 수 없습니다.',
        solution: '다시 시도하거나 관리자에게 문의해주세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 5
    },
    [AIErrorType.UNKNOWN_ERROR]: {
        userMessage: '예상치 못한 오류가 발생했습니다.',
        solution: '잠시 후 다시 시도하거나 관리자에게 문의해주세요.',
        severity: AIErrorSeverity.HIGH,
        retryable: true,
        retryAfter: 10
    },
    [AIErrorType.INTERNAL_ERROR]: {
        userMessage: '시스템 오류가 발생했습니다.',
        solution: '관리자에게 문의해주세요.',
        severity: AIErrorSeverity.CRITICAL,
        retryable: false
    },
    [AIErrorType.CONNECTION_REFUSED]: {
        userMessage: 'AI 서비스에 연결할 수 없습니다.',
        solution: '네트워크 연결을 확인하고 다시 시도해주세요.',
        severity: AIErrorSeverity.HIGH,
        retryable: true,
        retryAfter: 30
    },
    [AIErrorType.API_QUOTA_EXCEEDED]: {
        userMessage: 'API 사용 한도를 초과했습니다.',
        solution: '내일 다시 시도하거나 관리자에게 문의해주세요.',
        severity: AIErrorSeverity.HIGH,
        retryable: true,
        retryAfter: 86400
    },
    [AIErrorType.PARSING_ERROR]: {
        userMessage: 'AI 응답을 해석할 수 없습니다.',
        solution: '다시 시도하거나 관리자에게 문의해주세요.',
        severity: AIErrorSeverity.MEDIUM,
        retryable: true,
        retryAfter: 5
    }
}