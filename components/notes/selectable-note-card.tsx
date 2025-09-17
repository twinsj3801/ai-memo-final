// components/notes/selectable-note-card.tsx
// 선택 가능한 노트 카드 컴포넌트
// 노트 목록에서 개별 노트를 선택할 수 있는 체크박스가 포함된 카드
// 관련 파일: note-card.tsx, notes-list.tsx

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { DeleteNoteButton } from './delete-note-button'
import { HighlightText } from './highlight-text'
import { formatRelativeDate, getContentPreview } from '@/lib/notes/utils'
import { cn } from '@/lib/utils'
import type { Note } from '@/lib/db/schema/notes'

interface SelectableNoteCardProps {
    note: Note
    isSelected: boolean
    onSelect: (noteId: string, selected: boolean) => void
    onDelete?: (noteId: string) => void
    searchQuery?: string
    className?: string
}

export function SelectableNoteCard({
    note,
    isSelected,
    onSelect,
    onDelete,
    searchQuery = '',
    className
}: SelectableNoteCardProps) {
    const [isDeleted, setIsDeleted] = useState(false)

    const handleDelete = () => {
        setIsDeleted(true)
        if (onDelete) {
            onDelete(note.id)
        }
    }

    const handleSelectChange = (checked: boolean) => {
        onSelect(note.id, checked)
    }

    if (isDeleted) {
        return null
    }

    return (
        <Card
            className={cn(
                'hover:shadow-lg transition-all duration-200 h-full group',
                isSelected && 'ring-2 ring-blue-500 bg-blue-50/50',
                className
            )}
        >
            <div className="flex h-full">
                {/* 체크박스 영역 */}
                <div className="flex items-start p-4">
                    <Checkbox
                        checked={isSelected}
                        onCheckedChange={handleSelectChange}
                        className="mt-1"
                    />
                </div>

                {/* 노트 내용 영역 */}
                <Link href={`/notes/${note.id}`} className="flex-1 block">
                    <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                            <CardTitle className="text-lg line-clamp-2 flex-1">
                                <HighlightText
                                    text={note.title}
                                    highlight={searchQuery}
                                />
                            </CardTitle>
                            <div
                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={e => e.preventDefault()}
                            >
                                <DeleteNoteButton
                                    noteId={note.id}
                                    noteTitle={note.title}
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8"
                                    onDelete={handleDelete}
                                />
                            </div>
                        </div>
                        <p className="text-sm text-gray-500">
                            {formatRelativeDate(note.updatedAt)}
                        </p>
                    </CardHeader>
                    <CardContent>
                        <HighlightText
                            text={getContentPreview(note.content)}
                            highlight={searchQuery}
                            className="text-gray-700 text-sm line-clamp-3"
                        />
                    </CardContent>
                </Link>
            </div>
        </Card>
    )
}
