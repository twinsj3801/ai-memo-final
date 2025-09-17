// __tests__/setup.ts
// 테스트 환경 설정
// 전역 테스트 설정 및 모킹
// 관련 파일: vitest.config.ts

// 환경변수 설정
process.env.NODE_ENV = 'test'
process.env.GEMINI_API_KEY = 'test-api-key'
process.env.GEMINI_MODEL = 'gemini-2.0-flash-001'
process.env.GEMINI_MAX_TOKENS = '8192'
process.env.GEMINI_TIMEOUT_MS = '10000'
process.env.GEMINI_DEBUG = 'false'
process.env.GEMINI_RATE_LIMIT = '60'
