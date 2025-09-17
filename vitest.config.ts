// vitest.config.ts
// Vitest 테스트 설정
// AI 서비스 테스트를 위한 Jest 호환 설정
// 관련 파일: __tests__/ai/gemini-client.test.ts

import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    setupFiles: ['./__tests__/setup.ts']
  }
})
