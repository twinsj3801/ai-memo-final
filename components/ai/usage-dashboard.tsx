// components/ai/usage-dashboard.tsx
// AI 사용량 대시보드 컴포넌트
// Story 4.8: 토큰 사용량 모니터링

'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Zap, DollarSign, Activity } from 'lucide-react'

interface UsageStats {
    totalTokens: number
    totalCost: number
    count: number
}

interface UsageLimits {
    dailyLimit: number
    weeklyLimit: number
    monthlyLimit: number
    alertThreshold: number
}

interface UsageDashboardProps {
    userId: string
}

export function UsageDashboard({ userId }: UsageDashboardProps) {
    const [usage, setUsage] = useState<UsageStats | null>(null)
    const [limits, setLimits] = useState<UsageLimits | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily')
    
    useEffect(() => {
        const fetchUsageData = async () => {
            setIsLoading(true)
            try {
                const [usageData, limitsData] = await Promise.all([
                    fetch(`/api/ai/usage?userId=${userId}&period=${period}`).then(res => res.json()),
                    fetch(`/api/ai/usage-limits?userId=${userId}`).then(res => res.json())
                ])
                setUsage(usageData)
                setLimits(limitsData)
            } catch (error) {
                console.error('Failed to fetch usage data:', error)
            } finally {
                setIsLoading(false)
            }
        }
        
        fetchUsageData()
    }, [userId, period])
    
    if (isLoading) {
        return <div className="p-4 text-center">사용량 데이터 로딩 중...</div>
    }
    
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">AI 사용량 대시보드</h2>
                <div className="flex gap-2">
                    {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                        <Button
                            key={p}
                            variant={period === p ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setPeriod(p)}
                        >
                            {p === 'daily' ? '일간' : p === 'weekly' ? '주간' : '월간'}
                        </Button>
                    ))}
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <UsageCard
                    title="토큰 사용량"
                    value={usage?.totalTokens || 0}
                    limit={limits?.dailyLimit || 0}
                    unit="토큰"
                    icon={<Zap className="h-5 w-5" />}
                />
                <UsageCard
                    title="예상 비용"
                    value={usage?.totalCost || 0}
                    unit="USD"
                    icon={<DollarSign className="h-5 w-5" />}
                />
                <UsageCard
                    title="사용 횟수"
                    value={usage?.count || 0}
                    unit="회"
                    icon={<Activity className="h-5 w-5" />}
                />
            </div>
        </div>
    )
}

interface UsageCardProps {
    title: string
    value: number
    limit?: number
    unit: string
    icon: React.ReactNode
}

function UsageCard({ title, value, limit, unit, icon }: UsageCardProps) {
    const percentage = limit ? (value / limit) * 100 : 0
    const isNearLimit = percentage >= 80
    const isOverLimit = percentage >= 100
    
    return (
        <Card className="p-6">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-600">{title}</p>
                    <p className="text-2xl font-bold text-gray-900">
                        {value.toLocaleString()} {unit}
                    </p>
                    {limit && (
                        <p className="text-sm text-gray-500">
                            한도: {limit.toLocaleString()} {unit}
                        </p>
                    )}
                </div>
                <div className={`p-3 rounded-full ${
                    isOverLimit ? 'bg-red-100 text-red-600' :
                    isNearLimit ? 'bg-yellow-100 text-yellow-600' :
                    'bg-blue-100 text-blue-600'
                }`}>
                    {icon}
                </div>
            </div>
            
            {limit && (
                <div className="mt-4">
                    <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>사용률</span>
                        <span>{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                            className={`h-2 rounded-full transition-all duration-300 ${
                                isOverLimit ? 'bg-red-500' :
                                isNearLimit ? 'bg-yellow-500' :
                                'bg-blue-500'
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                    </div>
                </div>
            )}
        </Card>
    )
}
