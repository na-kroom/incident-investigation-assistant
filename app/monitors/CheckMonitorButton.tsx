'use client'

import { useState } from 'react'

type CheckResult = {
  success?: boolean
  status?: 'up' | 'down'
  statusCode?: number | null
  responseTime?: number
  errorMessage?: string | null
  error?: string
}

export default function CheckMonitorButton({
  monitorId,
}: {
  monitorId: string
}) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<CheckResult | null>(null)
  const [message, setMessage] = useState('')

  async function handleCheck() {
    setLoading(true)
    setResult(null)
    setMessage('')

    try {
      const response = await fetch('/api/monitor/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ monitorId }),
      })

      const data: CheckResult = await response.json()

      if (!response.ok) {
        setMessage(data.error ?? 'チェックに失敗しました。')
        return
      }

      setResult(data)
    } catch {
      setMessage('通信に失敗しました。')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ marginTop: '12px' }}>
      <button onClick={handleCheck} disabled={loading}>
        {loading ? 'チェック中...' : '今すぐチェック'}
      </button>

      {result && (
        <p>
          結果：
          {result.status === 'up' ? '正常（UP）' : '異常（DOWN）'}
          {' / '}
          HTTPステータス：{result.statusCode ?? '取得できず'}
          {' / '}
          応答時間：{result.responseTime}ms
        </p>
      )}

      {message && <p style={{ color: 'red' }}>{message}</p>}
    </div>
  )
}