// lib/ai/timeout.ts
// AI 처리 타임아웃 관리 유틸리티
// Story 4.4: AI 처리 상태 표시 (로딩, 완료, 에러)

export function withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number = 10000
): Promise<T> {
    return Promise.race([
        promise,
        new Promise<never>((_, reject) => {
            setTimeout(() => {
                reject(new Error('AI 처리 시간이 초과되었습니다'))
            }, timeoutMs)
        })
    ])
}

export function createTimeoutHandler(
    onTimeout: () => void,
    timeoutMs: number = 10000
) {
    return setTimeout(() => {
        onTimeout()
    }, timeoutMs)
}
