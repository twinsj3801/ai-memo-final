// lib/ai/edit-hooks.ts
// AI 편집 상태 관리 훅
// Story 4.6: 요약/태그 수동 편집 기능

'use client'

import { useState, useCallback } from 'react'

export function useAIEdit() {
    const [isEditing, setIsEditing] = useState(false)
    const [originalContent, setOriginalContent] = useState<string | string[] | null>(null)
    const [currentContent, setCurrentContent] = useState<string | string[] | null>(null)

    const startEdit = useCallback((content: string | string[]) => {
        setOriginalContent(content)
        setCurrentContent(content)
        setIsEditing(true)
    }, [])

    const cancelEdit = useCallback(() => {
        setCurrentContent(originalContent)
        setIsEditing(false)
    }, [originalContent])

    const saveEdit = useCallback(async (saveFn: () => Promise<void>) => {
        try {
            await saveFn()
            setOriginalContent(currentContent)
            setIsEditing(false)
        } catch (error) {
            console.error('Edit save failed:', error)
            throw error
        }
    }, [currentContent])

    const hasChanges = useCallback(() => {
        if (!originalContent || !currentContent) return false
        return JSON.stringify(originalContent) !== JSON.stringify(currentContent)
    }, [originalContent, currentContent])

    return {
        isEditing,
        originalContent,
        currentContent,
        setCurrentContent,
        startEdit,
        cancelEdit,
        saveEdit,
        hasChanges: hasChanges()
    }
}
