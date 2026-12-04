import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSafeMonitorUrl } from '@/lib/monitor-url'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // ログインユーザーを確認
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '認証が必要です。' },
        { status: 401 }
      )
    }

    const { monitorId } = await request.json()

    if (!monitorId) {
      return NextResponse.json(
        { error: '監視対象IDが必要です。' },
        { status: 400 }
      )
    }

    // 自分の監視対象だけ取得
    const { data: monitor, error: monitorError } = await supabase
      .from('monitors')
      .select('*')
      .eq('id', monitorId)
      .eq('user_id', user.id)
      .single()

    if (monitorError || !monitor) {
      return NextResponse.json(
        { error: '監視対象が見つかりません。' },
        { status: 404 }
      )
    }

    if (!monitor.is_active) {
      return NextResponse.json(
        { error: 'この監視対象は無効になっています。' },
        { status: 400 }
      )
    }
    // URLの安全性を確認
    let targetUrl: URL

    try {
    targetUrl = new URL(monitor.url)
    } catch {
    return NextResponse.json(
        { error: 'URLの形式が正しくありません。' },
        { status: 400 }
    )
    }

    if (
    targetUrl.protocol !== 'https:' &&
    targetUrl.protocol !== 'http:'
    ) {
    return NextResponse.json(
        { error: 'HTTPまたはHTTPSのURLのみ監視できます。' },
        { status: 400 }
    )
    }

    if (
    targetUrl.username ||
    targetUrl.password
    ) {
    return NextResponse.json(
        { error: '認証情報を含むURLは使用できません。' },
        { status: 400 }
    )
    }

    const isSafe = await isSafeMonitorUrl(targetUrl)

    if (!isSafe) {
    return NextResponse.json(
        { error: '安全でないURL、またはアクセスできないホストです。' },
        { status: 400 }
    )
    }

    // URLにアクセスして応答を確認
    const startTime = Date.now()

    let status: 'up' | 'down' = 'down'
    let statusCode: number | null = null
    let errorMessage: string | null = null

    try {
        const response = await fetch(monitor.url, {
        method: 'GET',
        signal: AbortSignal.timeout(10000),
        cache: 'no-store',
        redirect: 'manual',
        })

      statusCode = response.status
      status = response.ok ? 'up' : 'down'
    } catch (error) {
      errorMessage =
        error instanceof Error ? error.message : '接続に失敗しました。'
    }

    const responseTime = Date.now() - startTime

    // 監視結果を保存
    const { error: insertError } = await supabase
      .from('monitor_results')
      .insert({
        monitor_id: monitor.id,
        status,
        status_code: statusCode,
        response_time_ms: responseTime,
        error_message: errorMessage,
      })

    if (insertError) {
      console.error('監視結果の保存エラー:', insertError)

      return NextResponse.json(
        { error: '監視結果の保存に失敗しました。' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      monitor: monitor.name,
      status,
      statusCode,
      responseTime,
      errorMessage,
    })
  } catch (error) {
    console.error('監視APIエラー:', error)

    return NextResponse.json(
      { error: '予期しないエラーが発生しました。' },
      { status: 500 }
    )
  }
}