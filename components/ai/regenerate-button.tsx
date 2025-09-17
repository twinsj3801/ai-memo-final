// components/ai/regenerate-button.tsx
// AI 결과 재생성 버튼 컴포넌트
// Story 4.5: AI 결과 재생성 기능

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { RefreshCw, Loader2 } from 'lucide-react'

interface RegenerateButtonProps {
    type: 'summary' | 'tags'
    noteId: string
    currentResult?: string
    regenerationCount?: number
    onRegenerate: (reason?: string) => void
    isRegenerating: boolean
    disabled?: boolean
}

export function RegenerateButton({
    type,
    currentResult,
    regenerationCount = 0,
    onRegenerate,
    isRegenerating,
    disabled = false
}: RegenerateButtonProps) {
    const [showConfirmDialog, setShowConfirmDialog] = useState(false)
    const [reason, setReason] = useState('')

    const handleRegenerate = () => {
        if (regenerationCount >= 10) {
            return
        }
        setShowConfirmDialog(true)
    }

    const confirmRegenerate = () => {
        onRegenerate(reason)
        setShowConfirmDialog(false)
        setReason('')
    }

    if (!currentResult) return null

    return (
        <>
            <Button
                variant="outline"
                size="sm"
                onClick={handleRegenerate}
                disabled={disabled || isRegenerating || regenerationCount >= 10}
                className="gap-2"
            >
                {isRegenerating ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        재생성 중...
                    </>
                ) : (
                    <>
                        <RefreshCw className="h-4 w-4" />
                        다시 생성
                    </>
                )}
                {regenerationCount > 0 && (
                    <Badge variant="secondary" className="ml-1">
                        {regenerationCount}
                    </Badge>
                )}
            </Button>

            <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {type === 'summary' ? '요약' : '태그'} 재생성
                        </DialogTitle>
                        <DialogDescription>
                            기존 {type === 'summary' ? '요약' : '태그'}을 삭제하고 새로 생성합니다.
                            재생성 횟수: {regenerationCount}/10
                        </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="reason">재생성 이유 (선택사항)</Label>
                            <Textarea
                                id="reason"
                                placeholder="왜 재생성하고 싶으신가요?"
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="mt-1"
                            />
                        </div>
                        
                        <div className="bg-yellow-50 p-3 rounded-md">
                            <p className="text-sm text-yellow-800">
                                ⚠️ 기존 {type === 'summary' ? '요약' : '태그'}이 삭제되고 새로 생성됩니다.
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setShowConfirmDialog(false)}
                        >
                            취소
                        </Button>
                        <Button
                            onClick={confirmRegenerate}
                            disabled={isRegenerating}
                        >
                            재생성하기
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
