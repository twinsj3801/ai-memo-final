// app/api/ai/usage-limits/route.ts
// AI 사용량 한도 조회 API
// Story 4.8: 토큰 사용량 모니터링

import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AIUsageTracker } from '@/lib/ai/usage-tracking'

export async function GET() {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }
        
        const limits = await AIUsageTracker.getUserLimits(user.id)
        
        return NextResponse.json(limits)
    } catch (error) {
        console.error('Failed to fetch usage limits:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
