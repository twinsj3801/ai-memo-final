// app/api/ai/usage/route.ts
// AI 사용량 조회 API
// Story 4.8: 토큰 사용량 모니터링

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { AIUsageTracker } from '@/lib/ai/usage-tracking'

export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient()
        const { data: { user }, error: authError } = await supabase.auth.getUser()
        
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const period = searchParams.get('period') as 'daily' | 'weekly' | 'monthly' || 'daily'
        
        const usage = await AIUsageTracker.getCurrentUsage(user.id, period)
        
        return NextResponse.json(usage)
    } catch (error) {
        console.error('Failed to fetch usage data:', error)
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
    }
}
