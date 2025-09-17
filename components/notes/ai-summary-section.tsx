// components/notes/ai-summary-section.tsx
// AI 요약 섹션 컴포넌트
// 노트 상세 페이지에서 AI 요약을 표시하고 관리하는 컴포넌트
// 관련 파일: note-editor.tsx, actions.ts

'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Sparkles } from 'lucide-react'
import { generateNoteSummary, regenerateNoteSummary, editNoteSummary } from '@/lib/notes/actions'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'
import { useAIProcess } from '@/lib/ai/hooks'
import { AIProcessStatusComponent } from '@/components/ai/ai-process-status'
import { withTimeout } from '@/lib/ai/timeout'
import { RegenerateButton } from '@/components/ai/regenerate-button'
import { SummaryEditor } from '@/components/ai/summary-editor'
import { useAIEdit } from '@/lib/ai/edit-hooks'
import { useAIErrorHandling } from '@/lib/ai/error-hooks'
import { AIErrorDisplay } from '@/components/ai/ai-error-display'

interface AISummarySectionProps {
    noteId: string
    currentSummary?: string | null
    summaryGeneratedAt?: Date | null
    summaryRegenerationCount?: number | null
    summaryIsEdited?: boolean | null
    noteContent?: string | null
}

export function AISummarySection({
    noteId,
    currentSummary,
    summaryGeneratedAt,
    summaryRegenerationCount = 0,
    summaryIsEdited = false,
    noteContent
}: AISummarySectionProps) {
    const { state, isPending, startProcess, cancelProcess, resetState } = useAIProcess()
    const [localSummary, setLocalSummary] = useState(currentSummary)
    const { isEditing, startEdit, cancelEdit, saveEdit } = useAIEdit()
    const { error, handleError, retry, dismissError, reportError } = useAIErrorHandling()

    const handleGenerate = async () => {
        await startProcess(async () => {
            try {
                const result = await withTimeout(generateNoteSummary(noteId), 10000)
                
                if (!result.success) {
                    throw new Error(result.error || '요약 생성에 실패했습니다.')
                }
                
                setLocalSummary(result.summary || null)
                return result
            } catch (err) {
                handleError(err, { operation: 'generate', noteId })
                throw err
            }
        })
    }

    const handleRegenerate = async (reason?: string) => {
        await startProcess(async () => {
            const result = await withTimeout(regenerateNoteSummary(noteId, reason), 10000)
            
            if (!result.success) {
                throw new Error(result.error || '요약 재생성에 실패했습니다.')
            }
            
            setLocalSummary(result.summary || null)
            return result
        })
    }

    const handleRetry = () => {
        resetState()
        handleGenerate()
    }

    const handleDismiss = () => {
        resetState()
    }

    const handleEdit = () => {
        if (localSummary) {
            startEdit(localSummary)
        }
    }

    const handleSaveEdit = async (newSummary: string) => {
        await saveEdit(async () => {
            const result = await editNoteSummary(noteId, newSummary)
            if (!result.success) {
                throw new Error(result.error || '요약 편집에 실패했습니다.')
            }
            setLocalSummary(newSummary)
        })
    }

    // 노트 내용이 100자 미만인 경우 요약 생성 불가
    const canGenerate = noteContent && noteContent.length >= 100


    return (
        <Card className="mt-6">
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Sparkles className="h-5 w-5" />
                        AI 요약
                    </CardTitle>
                    <div className="flex gap-2">
                        {localSummary ? (
                            <RegenerateButton
                                type="summary"
                                noteId={noteId}
                                currentResult={localSummary}
                                regenerationCount={summaryRegenerationCount || 0}
                                onRegenerate={handleRegenerate}
                                isRegenerating={isPending}
                                disabled={!canGenerate}
                            />
                        ) : (
                            <Button
                                size="sm"
                                onClick={handleGenerate}
                                disabled={isPending || !canGenerate}
                            >
                                <Sparkles className="h-4 w-4 mr-1" />
                                요약 생성
                            </Button>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                {/* AI 에러 표시 */}
                {error && (
                    <AIErrorDisplay
                        error={error}
                        onRetry={() => retry(handleGenerate)}
                        onDismiss={dismissError}
                        onReport={reportError}
                    />
                )}

                {/* AI 처리 상태 표시 */}
                {(state.status === 'loading' || state.status === 'error' || state.status === 'success') && (
                    <AIProcessStatusComponent
                        state={state}
                        onRetry={handleRetry}
                        onCancel={cancelProcess}
                        onDismiss={handleDismiss}
                    />
                )}

                {/* 정상 상태에서 요약 표시 */}
                {state.status === 'idle' && localSummary && (
                    <div className="space-y-2">
                        <SummaryEditor
                            noteId={noteId}
                            initialSummary={localSummary}
                            onSave={handleSaveEdit}
                            onCancel={cancelEdit}
                            isEditing={isEditing}
                            onEdit={handleEdit}
                        />
                        {summaryGeneratedAt && (
                            <p className="text-xs text-muted-foreground mt-2">
                                {formatDistanceToNow(summaryGeneratedAt, { 
                                    addSuffix: true, 
                                    locale: ko 
                                })} 생성됨
                                {summaryIsEdited && (
                                    <span className="ml-2 text-amber-600">
                                        (수동 편집됨)
                                    </span>
                                )}
                            </p>
                        )}
                    </div>
                )}

                {/* 요약이 없을 때 안내 메시지 */}
                {state.status === 'idle' && !localSummary && (
                    <div className="text-center py-8 text-muted-foreground">
                        <Sparkles className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        {!canGenerate ? (
                            <>
                                <p>요약을 생성하려면 노트 내용이 100자 이상이어야 합니다</p>
                                <p className="text-sm">현재 {noteContent?.length || 0}자</p>
                            </>
                        ) : (
                            <>
                                <p>AI 요약을 생성해보세요</p>
                                <p className="text-sm">노트의 핵심 내용을 자동으로 정리해드립니다</p>
                            </>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
