'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { db } from '@/lib/db/connection'
import { notes, insertNoteSchema } from '@/lib/db/schema/notes'
import { aiRegenerationHistory } from '@/lib/db/schema/ai-regeneration-history'
import { aiEditHistory } from '@/lib/db/schema/ai-edit-history'
import { AIUsageTracker } from '@/lib/ai/usage-tracking'
import { eq, and, gte, count } from 'drizzle-orm'
import { z } from 'zod'
import { GeminiClient } from '@/lib/ai/gemini-client'
import { estimateTokens, validateTokenLimit } from '@/lib/ai/utils'

export async function createNote(formData: FormData) {
    console.log('createNote 함수 시작')
    
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    console.log('사용자 인증 확인:', { user: !!user, authError })

    if (authError || !user) {
        console.log('인증 실패, 로그인 페이지로 리다이렉트')
        redirect('/signin')
    }

    // 폼 데이터 추출
    const title = formData.get('title') as string
    const content = formData.get('content') as string

    console.log('폼 데이터:', { title, contentLength: content?.length })

    // 데이터 검증
    let validatedData
    try {
        validatedData = insertNoteSchema.parse({
            userId: user.id,
            title: title.trim() || '제목 없음',
            content: content.trim() || null
        })
        console.log('데이터 검증 성공:', validatedData)
    } catch (validationError) {
        console.error('데이터 검증 실패:', validationError)
        throw new Error('입력 데이터가 올바르지 않습니다.')
    }

    try {
        console.log('데이터베이스에 노트 삽입 시작')
        // 노트 생성
        const result = await db.insert(notes).values(validatedData)
        console.log('노트 삽입 성공:', result)

        // 캐시 무효화
        revalidatePath('/notes')
        console.log('캐시 무효화 완료')
    } catch (error) {
        console.error('노트 생성 실패:', error)
        throw new Error('노트 저장에 실패했습니다. 다시 시도해주세요.')
    }

    console.log('노트 생성 완료, 리다이렉트 시작')
    // 성공 시 노트 목록 페이지로 리다이렉트
    redirect('/notes')
}

// 노트 업데이트 스키마
const updateNoteSchema = z.object({
    title: z.string().min(1, '제목은 필수입니다').optional(),
    content: z.string().optional()
})

export type UpdateNoteInput = z.infer<typeof updateNoteSchema>

export async function updateNote(
    noteId: string,
    data: UpdateNoteInput
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { success: false, error: '인증이 필요합니다' }
    }

    try {
        // 데이터 검증
        const validatedData = updateNoteSchema.parse(data)

        // 노트 소유자 확인
        const [existingNote] = await db
            .select()
            .from(notes)
            .where(eq(notes.id, noteId))
            .limit(1)

        if (!existingNote || existingNote.userId !== user.id) {
            return {
                success: false,
                error: '노트를 찾을 수 없거나 권한이 없습니다'
            }
        }

        // 업데이트할 데이터 준비
        const updateData: {
            updatedAt: Date
            title?: string
            content?: string | null
        } = {
            updatedAt: new Date()
        }

        if (validatedData.title !== undefined) {
            updateData.title = validatedData.title.trim() || '제목 없음'
        }

        if (validatedData.content !== undefined) {
            updateData.content = validatedData.content.trim() || null
        }

        // 노트 업데이트
        await db.update(notes).set(updateData).where(eq(notes.id, noteId))

        // 캐시 무효화
        revalidatePath('/notes')
        revalidatePath(`/notes/${noteId}`)

        return { success: true }
    } catch (error) {
        console.error('노트 업데이트 실패:', error)

        if (error instanceof z.ZodError) {
            return { success: false, error: '입력 데이터가 올바르지 않습니다' }
        }

        return { success: false, error: '노트 저장에 실패했습니다' }
    }
}

export async function deleteNote(noteId: string): Promise<{
    success: boolean
    error?: string
}> {
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { success: false, error: '인증이 필요합니다' }
    }

    try {
        // 노트 소유자 확인
        const [existingNote] = await db
            .select()
            .from(notes)
            .where(eq(notes.id, noteId))
            .limit(1)

        if (!existingNote) {
            return { success: false, error: '노트를 찾을 수 없습니다' }
        }

        if (existingNote.userId !== user.id) {
            return { success: false, error: '이 노트를 삭제할 권한이 없습니다' }
        }

        // 노트 삭제
        await db.delete(notes).where(eq(notes.id, noteId))

        // 캐시 무효화
        revalidatePath('/notes')
        revalidatePath(`/notes/${noteId}`)

        return { success: true }
    } catch (error) {
        console.error('노트 삭제 실패:', error)
        return { success: false, error: '노트 삭제에 실패했습니다' }
    }
}

// 요약 생성 프롬프트 빌더
function buildSummaryPrompt(noteContent: string): string {
    return `
다음 노트 내용을 3-6개의 불릿 포인트로 요약해주세요.
정중하고 전문적인 톤으로 작성해주세요.

노트 내용:
${noteContent}

요약 요구사항:
- 핵심 내용만 간결하게 정리
- 각 불릿 포인트는 1-2문장으로 구성
- 중요도 순으로 정렬
- 한국어로 작성

요약 결과:
`.trim()
}

// 요약 결과 검증
function validateSummary(summary: string): boolean {
    const bulletPoints = summary.split('\n').filter(line => 
        line.trim().startsWith('-') || 
        line.trim().startsWith('•') || 
        line.trim().startsWith('*')
    )
    return bulletPoints.length >= 3 && bulletPoints.length <= 6
}

// 노트 요약 생성
export async function generateNoteSummary(
    noteId: string
): Promise<{
    success: boolean
    summary?: string
    error?: string
    tokensUsed?: number
}> {
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { success: false, error: '인증이 필요합니다' }
    }

    try {
        // 1. 노트 존재 및 권한 확인
        const [note] = await db
            .select()
            .from(notes)
            .where(eq(notes.id, noteId))
            .limit(1)

        if (!note) {
            return { success: false, error: '노트를 찾을 수 없습니다.' }
        }

        if (note.userId !== user.id) {
            return { success: false, error: '이 노트에 접근할 권한이 없습니다.' }
        }

        // 2. 노트 내용 길이 검증
        if (!note.content || note.content.length < 100) {
            return { 
                success: false, 
                error: '요약을 생성하려면 노트 내용이 100자 이상이어야 합니다.' 
            }
        }

        // 3. 토큰 사용량 검증
        const estimatedTokens = estimateTokens(note.content)
        if (!validateTokenLimit(estimatedTokens)) {
            return { 
                success: false, 
                error: '노트 내용이 너무 길어 요약을 생성할 수 없습니다.' 
            }
        }

        // 4. Gemini API로 요약 생성
        console.log('Gemini 클라이언트 생성 중...')
        const geminiClient = new GeminiClient()
        const prompt = buildSummaryPrompt(note.content)
        console.log('프롬프트 생성 완료, 길이:', prompt.length)
        
        console.log('Gemini API 호출 중...')
        const summary = await geminiClient.generateText(prompt)
        console.log('Gemini API 응답 받음, 길이:', summary.length)
        console.log('요약 내용:', summary.substring(0, 200) + '...')

        // 5. 요약 결과 검증
        console.log('요약 결과 검증 중...')
        const isValid = validateSummary(summary)
        console.log('요약 검증 결과:', isValid)
        
        if (!isValid) {
            console.log('요약 검증 실패, 불릿 포인트 수:', summary.split('\n').filter(line => 
                line.trim().startsWith('-') || line.trim().startsWith('•')
            ).length)
            return { 
                success: false, 
                error: '요약 생성에 실패했습니다. 다시 시도해주세요.' 
            }
        }

        // 6. DB에 요약 저장
        const tokensUsed = estimatedTokens + estimateTokens(summary)
        await db.update(notes)
            .set({
                aiSummary: summary,
                summaryGeneratedAt: new Date(),
                summaryTokensUsed: tokensUsed,
                summaryVersion: (note.summaryVersion || 0) + 1,
                updatedAt: new Date()
            })
            .where(eq(notes.id, noteId))

        // 7. 사용량 추적
        await AIUsageTracker.recordUsage({
            userId: user.id,
            noteId: noteId,
            type: 'summary',
            inputTokens: estimatedTokens,
            outputTokens: estimateTokens(summary),
            model: 'gemini-pro'
        })

        // 캐시 무효화
        revalidatePath(`/notes/${noteId}`)

        return { 
            success: true, 
            summary, 
            tokensUsed 
        }

    } catch (error) {
        console.error('Summary generation failed:', error)
        return { 
            success: false, 
            error: '요약 생성 중 오류가 발생했습니다.' 
        }
    }
}

// 요약 삭제
export async function deleteNoteSummary(
    noteId: string
): Promise<{ success: boolean; error?: string }> {
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { success: false, error: '인증이 필요합니다' }
    }

    try {
        // 노트 소유자 확인
        const [note] = await db
            .select()
            .from(notes)
            .where(eq(notes.id, noteId))
            .limit(1)

        if (!note || note.userId !== user.id) {
            return { success: false, error: '노트를 찾을 수 없거나 권한이 없습니다' }
        }

        // 요약 정보 삭제
        await db.update(notes)
            .set({
                aiSummary: null,
                summaryGeneratedAt: null,
                summaryTokensUsed: null,
                updatedAt: new Date()
            })
            .where(eq(notes.id, noteId))

        // 캐시 무효화
        revalidatePath(`/notes/${noteId}`)

        return { success: true }
    } catch (error) {
        console.error('Summary deletion failed:', error)
        return { success: false, error: '요약 삭제에 실패했습니다' }
    }
}

// 일괄 노트 삭제
export async function bulkDeleteNotes(
    noteIds: string[]
): Promise<{ success: boolean; error?: string; deletedCount?: number }> {
    const supabase = await createClient()

    // 사용자 인증 확인
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { success: false, error: '인증이 필요합니다' }
    }

    if (!noteIds || noteIds.length === 0) {
        return { success: false, error: '삭제할 노트를 선택해주세요' }
    }

    try {
        // 노트 소유자 확인
        const userNotes = await db
            .select({ id: notes.id })
            .from(notes)
            .where(eq(notes.userId, user.id))

        const userNoteIds = new Set(userNotes.map(note => note.id))
        const validNoteIds = noteIds.filter(id => userNoteIds.has(id))

        if (validNoteIds.length === 0) {
            return { success: false, error: '삭제할 권한이 있는 노트가 없습니다' }
        }

        // 노트 일괄 삭제
        await db.delete(notes).where(
            eq(notes.id, validNoteIds[0]) // 첫 번째 노트로 시작
        )

        // 나머지 노트들도 삭제 (OR 조건으로 여러 노트 삭제)
        for (let i = 1; i < validNoteIds.length; i++) {
            await db.delete(notes).where(eq(notes.id, validNoteIds[i]))
        }

        // 캐시 무효화
        revalidatePath('/notes')

        return { 
            success: true, 
            deletedCount: validNoteIds.length 
        }
    } catch (error) {
        console.error('Bulk delete failed:', error)
        return { success: false, error: '노트 삭제에 실패했습니다' }
    }
}

// AI 요약 재생성 액션
export async function regenerateNoteSummary(
    noteId: string,
    reason?: string
): Promise<{
    success: boolean
    summary?: string
    error?: string
    tokensUsed?: number
    regenerationCount?: number
}> {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !user) {
            return { success: false, error: '인증이 필요합니다.' }
        }

        // 1. 노트 존재 및 권한 확인
        const note = await db
            .select()
            .from(notes)
            .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
            .limit(1)

        if (note.length === 0) {
            return { success: false, error: '노트를 찾을 수 없습니다.' }
        }

        const currentNote = note[0]

        // 2. 일일 재생성 제한 확인
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        
        const regenerationCount = await db
            .select({ count: count() })
            .from(aiRegenerationHistory)
            .where(
                and(
                    eq(aiRegenerationHistory.noteId, noteId),
                    eq(aiRegenerationHistory.type, 'summary'),
                    gte(aiRegenerationHistory.regeneratedAt, today)
                )
            )

        if ((regenerationCount[0]?.count || 0) >= 10) {
            return { 
                success: false, 
                error: '하루 최대 10회까지만 재생성할 수 있습니다.' 
            }
        }

        // 3. 기존 요약 저장 (히스토리용)
        const previousSummary = currentNote.aiSummary

        // 4. 기존 요약 삭제
        await db
            .update(notes)
            .set({
                aiSummary: null,
                summaryGeneratedAt: null,
                summaryTokensUsed: null
            })
            .where(eq(notes.id, noteId))

        // 5. 새 요약 생성
        const summaryResult = await generateNoteSummary(noteId)
        
        if (!summaryResult.success) {
            // 실패 시 이전 결과 복원
            await db
                .update(notes)
                .set({
                    aiSummary: previousSummary,
                    summaryGeneratedAt: currentNote.summaryGeneratedAt,
                    summaryTokensUsed: currentNote.summaryTokensUsed
                })
                .where(eq(notes.id, noteId))
            return summaryResult
        }

        // 6. 재생성 횟수 업데이트
        const newRegenerationCount = (currentNote.summaryRegenerationCount || 0) + 1
        await db
            .update(notes)
            .set({
                summaryRegenerationCount: newRegenerationCount,
                summaryLastRegeneratedAt: new Date()
            })
            .where(eq(notes.id, noteId))

        // 7. 히스토리 저장
        await db.insert(aiRegenerationHistory).values({
            noteId,
            userId: user.id,
            type: 'summary',
            previousResult: previousSummary,
            newResult: summaryResult.summary,
            tokensUsed: summaryResult.tokensUsed,
            reason
        })

        // 캐시 무효화
        revalidatePath(`/notes/${noteId}`)

        return {
            success: true,
            summary: summaryResult.summary,
            tokensUsed: summaryResult.tokensUsed,
            regenerationCount: newRegenerationCount
        }

    } catch (error) {
        console.error('Summary regeneration failed:', error)
        return { 
            success: false, 
            error: '요약 재생성 중 오류가 발생했습니다.' 
        }
    }
}

// 요약 수동 편집 액션
export async function editNoteSummary(
    noteId: string,
    newSummary: string,
    editReason?: string
): Promise<{
    success: boolean
    error?: string
}> {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !user) {
            return { success: false, error: '인증이 필요합니다.' }
        }

        // 1. 노트 존재 및 권한 확인
        const note = await db
            .select()
            .from(notes)
            .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
            .limit(1)

        if (note.length === 0) {
            return { success: false, error: '노트를 찾을 수 없습니다.' }
        }

        const currentNote = note[0]

        // 2. 요약 내용 검증
        if (!newSummary.trim()) {
            return { success: false, error: '요약 내용을 입력해주세요.' }
        }

        // 3. 기존 요약 내용 백업
        const previousSummary = currentNote.aiSummary

        // 4. 요약 업데이트
        await db
            .update(notes)
            .set({
                aiSummary: newSummary.trim(),
                summaryIsEdited: true,
                summaryEditedAt: new Date(),
                summaryEditedBy: 'user',
                summaryVersion: (currentNote.summaryVersion || 0) + 1
            })
            .where(eq(notes.id, noteId))

        // 5. 편집 히스토리 저장
        await db.insert(aiEditHistory).values({
            noteId,
            userId: user.id,
            type: 'summary',
            previousContent: previousSummary,
            newContent: newSummary.trim(),
            editedBy: 'user',
            editReason
        })

        // 캐시 무효화
        revalidatePath(`/notes/${noteId}`)

        return { success: true }

    } catch (error) {
        console.error('Summary edit failed:', error)
        return { 
            success: false, 
            error: '요약 편집 중 오류가 발생했습니다.' 
        }
    }
}

// 태그 수동 편집 액션
export async function editNoteTags(
    noteId: string,
    newTags: string[],
    editReason?: string
): Promise<{
    success: boolean
    error?: string
}> {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !user) {
            return { success: false, error: '인증이 필요합니다.' }
        }

        // 1. 노트 존재 및 권한 확인
        const note = await db
            .select()
            .from(notes)
            .where(and(eq(notes.id, noteId), eq(notes.userId, user.id)))
            .limit(1)

        if (note.length === 0) {
            return { success: false, error: '노트를 찾을 수 없습니다.' }
        }

        const currentNote = note[0]

        // 2. 태그 검증
        if (newTags.length === 0) {
            return { success: false, error: '최소 하나의 태그를 입력해주세요.' }
        }

        if (newTags.length > 6) {
            return { success: false, error: '최대 6개까지 태그를 입력할 수 있습니다.' }
        }

        // 3. 기존 태그 내용 백업
        const previousTags = currentNote.aiTags

        // 4. 태그 업데이트
        await db
            .update(notes)
            .set({
                aiTags: JSON.stringify(newTags),
                tagsIsEdited: true,
                tagsEditedAt: new Date(),
                tagsEditedBy: 'user',
                tagsVersion: (currentNote.tagsVersion || 0) + 1
            })
            .where(eq(notes.id, noteId))

        // 5. 편집 히스토리 저장
        await db.insert(aiEditHistory).values({
            noteId,
            userId: user.id,
            type: 'tags',
            previousContent: previousTags,
            newContent: JSON.stringify(newTags),
            editedBy: 'user',
            editReason
        })

        // 캐시 무효화
        revalidatePath(`/notes/${noteId}`)

        return { success: true }

    } catch (error) {
        console.error('Tags edit failed:', error)
        return { 
            success: false, 
            error: '태그 편집 중 오류가 발생했습니다.' 
        }
    }
}
