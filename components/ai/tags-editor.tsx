// components/ai/tags-editor.tsx
// 태그 편집기 컴포넌트
// Story 4.6: 요약/태그 수동 편집 기능

'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Edit, Loader2, X } from 'lucide-react'
import { editNoteTags } from '@/lib/notes/actions'

interface TagsEditorProps {
    noteId: string
    initialTags: string[]
    onSave: (newTags: string[]) => void
    onCancel: () => void
    isEditing: boolean
    onEdit: () => void
}

export function TagsEditor({
    noteId,
    initialTags,
    onSave,
    onCancel,
    isEditing,
    onEdit
}: TagsEditorProps) {
    const [tags, setTags] = useState(initialTags)
    const [newTag, setNewTag] = useState('')
    const [hasChanges, setHasChanges] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        setTags(initialTags)
        setHasChanges(false)
    }, [initialTags])

    const handleTagsChange = (newTags: string[]) => {
        setTags(newTags)
        setHasChanges(JSON.stringify(newTags.sort()) !== JSON.stringify(initialTags.sort()))
    }

    const addTag = () => {
        if (newTag.trim() && !tags.includes(newTag.trim()) && tags.length < 6) {
            handleTagsChange([...tags, newTag.trim()])
            setNewTag('')
        }
    }

    const removeTag = (tagToRemove: string) => {
        handleTagsChange(tags.filter(tag => tag !== tagToRemove))
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault()
            addTag()
        }
    }

    const handleSave = async () => {
        if (!hasChanges) return
        
        setIsSaving(true)
        try {
            const result = await editNoteTags(noteId, tags)
            if (result.success) {
                onSave(tags)
            } else {
                alert(result.error || '태그 저장에 실패했습니다.')
            }
        } catch {
            alert('태그 저장 중 오류가 발생했습니다.')
        } finally {
            setIsSaving(false)
        }
    }

    const handleCancel = () => {
        setTags(initialTags)
        setHasChanges(false)
        onCancel()
    }

    if (!isEditing) {
        return (
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h4 className="text-sm font-medium text-gray-900">AI 태그</h4>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onEdit}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                </div>
                <div className="flex flex-wrap gap-1">
                    {tags.map((tag, index) => (
                        <Badge key={index} variant="default">
                            {tag}
                        </Badge>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-gray-900">태그 편집</h4>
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
            
            <div className="space-y-3">
                <div className="flex gap-2">
                    <Input
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="새 태그 입력"
                        className="flex-1"
                    />
                    <Button
                        type="button"
                        onClick={addTag}
                        disabled={!newTag.trim() || tags.includes(newTag.trim()) || tags.length >= 6}
                    >
                        추가
                    </Button>
                </div>
                
                <div className="flex flex-wrap gap-1">
                    {tags.map((tag, index) => (
                        <Badge key={index} variant="default" className="gap-1">
                            {tag}
                            <button
                                onClick={() => removeTag(tag)}
                                className="ml-1 hover:bg-gray-200 rounded-full p-0.5"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </Badge>
                    ))}
                </div>
                
                <p className="text-xs text-gray-500">
                    최대 6개까지 태그를 추가할 수 있습니다.
                </p>
            </div>
        </div>
    )
}
