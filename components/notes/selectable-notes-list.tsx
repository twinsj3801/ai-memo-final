// components/notes/selectable-notes-list.tsx
// 선택 가능한 노트 목록 컴포넌트
// 노트들을 선택하고 일괄 작업을 수행할 수 있는 목록 컴포넌트
// 관련 파일: selectable-note-card.tsx, notes-list.tsx

'use client'

import { useState, useEffect } from 'react'
import { SelectableNoteCard } from './selectable-note-card'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PenTool, Plus, Trash2, CheckSquare, Square } from 'lucide-react'
import Link from 'next/link'
import { bulkDeleteNotes } from '@/lib/notes/actions'
import type { Note } from '@/lib/db/schema/notes'

interface SelectableNotesListProps {
    initialNotes: Note[]
    searchQuery?: string
}

export function SelectableNotesList({ 
    initialNotes, 
    searchQuery = '' 
}: SelectableNotesListProps) {
    const [notes, setNotes] = useState(initialNotes)
    const [selectedNotes, setSelectedNotes] = useState<Set<string>>(new Set())
    const [isSelectMode, setIsSelectMode] = useState(false)

    // initialNotes가 변경될 때마다 notes 상태 업데이트
    useEffect(() => {
        setNotes(initialNotes)
        setSelectedNotes(new Set()) // 새 노트 로드 시 선택 초기화
    }, [initialNotes])

    const handleNoteSelect = (noteId: string, selected: boolean) => {
        setSelectedNotes(prev => {
            const newSet = new Set(prev)
            if (selected) {
                newSet.add(noteId)
            } else {
                newSet.delete(noteId)
            }
            return newSet
        })
    }

    const handleSelectAll = () => {
        if (selectedNotes.size === notes.length) {
            // 모두 선택된 상태면 모두 해제
            setSelectedNotes(new Set())
        } else {
            // 일부만 선택된 상태면 모두 선택
            setSelectedNotes(new Set(notes.map(note => note.id)))
        }
    }

    const handleNoteDelete = (noteId: string) => {
        // 낙관적 업데이트: 즉시 UI에서 노트 제거
        setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId))
        setSelectedNotes(prev => {
            const newSet = new Set(prev)
            newSet.delete(noteId)
            return newSet
        })
    }

    const handleBulkDelete = async () => {
        const selectedNoteIds = Array.from(selectedNotes)
        
        try {
            const result = await bulkDeleteNotes(selectedNoteIds)
            
            if (result.success) {
                // 성공 시 UI 업데이트
                setNotes(prevNotes => 
                    prevNotes.filter(note => !selectedNotes.has(note.id))
                )
                setSelectedNotes(new Set())
                setIsSelectMode(false)
                
                // 성공 메시지 표시 (선택사항)
                console.log(`${result.deletedCount}개의 노트가 삭제되었습니다.`)
            } else {
                // 실패 시 에러 메시지 표시
                console.error('삭제 실패:', result.error)
                alert(`삭제에 실패했습니다: ${result.error}`)
            }
        } catch (error) {
            console.error('삭제 중 오류 발생:', error)
            alert('삭제 중 오류가 발생했습니다.')
        }
    }

    const toggleSelectMode = () => {
        setIsSelectMode(!isSelectMode)
        if (isSelectMode) {
            setSelectedNotes(new Set())
        }
    }

    return (
        <>
            {/* 선택 모드 컨트롤 */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Button
                        variant={isSelectMode ? "default" : "outline"}
                        onClick={toggleSelectMode}
                        className="flex items-center gap-2"
                    >
                        {isSelectMode ? (
                            <>
                                <CheckSquare className="w-4 h-4" />
                                선택 모드 종료
                            </>
                        ) : (
                            <>
                                <Square className="w-4 h-4" />
                                선택 모드
                            </>
                        )}
                    </Button>
                    
                    {isSelectMode && (
                        <>
                            <Button
                                variant="outline"
                                onClick={handleSelectAll}
                                className="flex items-center gap-2"
                            >
                                {selectedNotes.size === notes.length ? (
                                    <>
                                        <Square className="w-4 h-4" />
                                        전체 해제
                                    </>
                                ) : (
                                    <>
                                        <CheckSquare className="w-4 h-4" />
                                        전체 선택
                                    </>
                                )}
                            </Button>
                            
                            {selectedNotes.size > 0 && (
                                <Button
                                    variant="destructive"
                                    onClick={handleBulkDelete}
                                    className="flex items-center gap-2"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    선택된 {selectedNotes.size}개 삭제
                                </Button>
                            )}
                        </>
                    )}
                </div>
                
                {isSelectMode && selectedNotes.size > 0 && (
                    <div className="text-sm text-gray-600">
                        {selectedNotes.size}개 선택됨
                    </div>
                )}
            </div>

            {/* 노트 목록 */}
            {notes.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {notes.map(note => (
                        <SelectableNoteCard
                            key={note.id}
                            note={note}
                            isSelected={selectedNotes.has(note.id)}
                            onSelect={handleNoteSelect}
                            onDelete={handleNoteDelete}
                            searchQuery={searchQuery}
                        />
                    ))}
                </div>
            ) : (
                /* 빈 상태 */
                <Card>
                    <CardContent className="py-16">
                        <div className="text-center">
                            {searchQuery ? (
                                // 검색 결과 없음
                                <>
                                    <PenTool className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        검색 결과가 없습니다
                                    </h3>
                                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                                        &apos;{searchQuery}&apos;와 일치하는
                                        노트를 찾을 수 없습니다.
                                        <br />
                                        다른 검색어를 시도해보세요.
                                    </p>
                                </>
                            ) : (
                                // 노트 없음
                                <>
                                    <PenTool className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        아직 작성된 노트가 없습니다
                                    </h3>
                                    <p className="text-gray-500 mb-6 max-w-md mx-auto">
                                        첫 번째 노트를 작성해보세요. AI가
                                        자동으로 요약하고 태그를 생성해드립니다.
                                    </p>
                                    <Link href="/notes/new">
                                        <Button>
                                            <Plus className="w-4 h-4 mr-2" />첫
                                            번째 노트 작성하기
                                        </Button>
                                    </Link>
                                </>
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}
        </>
    )
}
