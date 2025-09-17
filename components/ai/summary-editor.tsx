// components/ai/summary-editor.tsx
// 요약 편집기 컴포넌트
// Story 4.6: 요약/태그 수동 편집 기능

'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Edit, Loader2 } from 'lucide-react'
import { editNoteSummary } from '@/lib/notes/actions'

interface SummaryEditorProps {
    noteId: string
    initialSummary: string
    onSave: (newSummary: string) => void
    onCancel: () => void
    isEditing: boolean
    onEdit: () => void
}

export function SummaryEditor({
    noteId,
    initialSummary,
    onSave,
    onCancel,
    isEditing,
    onEdit
}: SummaryEditorProps) {
    const [summary, setSummary] = useState(initialSummary)
    const [hasChanges, setHasChanges] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        setSummary(initialSummary)
        setHasChanges(false)
    }, [initialSummary])

    const handleSummaryChange = (value: string) => {
        setSummary(value)
        setHasChanges(value !== initialSummary)
    }

    const handleSave = async () => {
        if (!hasChanges) return
        
        setIsSaving(true)
        try {
            const result = await editNoteSummary(noteId, summary)
            if (result.success) {
                onSave(summary)
            } else {
                alert(result.error || '요약 저장에 실패했습니다.')
            }
        } catch {
            alert('요약 저장 중 오류가 발생했습니다.')
        } finally {
            setIsSaving(false)
        }
    }

    const handleCancel = () => {
        setSummary(initialSummary)
        setHasChanges(false)
        onCancel()
    }

    if (!isEditing) {
        return (
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900">AI 요약</h4>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onEdit}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                </div>
                <div className="prose prose-sm max-w-none">
                    <ul className="list-disc list-inside space-y-1">
                        {summary.split('\n')
                            .filter(line => line.trim().startsWith('-') || line.trim().startsWith('•'))
                            .map((bullet, index) => (
                                <li key={index} className="text-sm">
                                    {bullet.replace(/^[-•]\s*/, '')}
                                </li>
                            ))}
                    </ul>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-gray-900">요약 편집</h4>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancel}
                        disabled={isSaving}
                    >
                        취소
                    </Button>
                    <Button
                        size="sm"
                        onClick={handleSave}
                        disabled={!hasChanges || isSaving}
                    >
                        {isSaving ? (
                            <>
                                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                저장 중...
                            </>
                        ) : (
                            '저장'
                        )}
                    </Button>
                </div>
            </div>
            
            <div className="space-y-2">
                <Label htmlFor="summary-edit">요약 내용</Label>
                <Textarea
                    id="summary-edit"
                    value={summary}
                    onChange={(e) => handleSummaryChange(e.target.value)}
                    placeholder="요약 내용을 입력하세요. 불릿 포인트 형식을 유지해주세요."
                    className="min-h-[120px]"
                />
                <p className="text-xs text-gray-500">
                    • 각 불릿 포인트는 새 줄에 작성하세요<br/>
                    • 불릿 포인트는 - 또는 • 로 시작하세요
                </p>
            </div>
        </div>
    )
}
