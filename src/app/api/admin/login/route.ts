import { NextRequest, NextResponse } from 'next/server'
import {
  getConfigStatus,
  checkPasswordWithDb,
  checkUsername,
  setSessionCookie,
  checkOrigin,
  getClientIp,
  loginRateLimitAllow,
  loginLockSecondsLeft,
  loginRecordFailure,
  loginClearFailures,
} from '@/lib/auth'
import { strings } from '@/lib/strings'

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  if ((await getConfigStatus()) !== 'ok') {
    return NextResponse.json({ error: strings.adminSetupErrorTitle }, { status: 503 })
  }
  if (!checkOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const ip = getClientIp(req)
  if (!loginRateLimitAllow(ip)) {
    const minutes = Math.ceil(loginLockSecondsLeft(ip) / 60)
    return NextResponse.json(
      { error: strings.adminLoginRateLimitMinutes(minutes) },
      { status: 429 },
    )
  }

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: strings.adminLoginWrong }, { status: 400 })
  }

  const candidate         = typeof body.password === 'string' ? body.password : ''
  const usernameCandidate = typeof body.username === 'string' ? body.username : ''

  const passwordOk = await checkPasswordWithDb(candidate)
  const usernameOk = checkUsername(usernameCandidate)

  if (!passwordOk || !usernameOk) {
    loginRecordFailure(ip)
    await wait(400)
    return NextResponse.json({ error: strings.adminLoginWrong }, { status: 401 })
  }

  loginClearFailures(ip)
  await setSessionCookie()
  return NextResponse.json({ ok: true })
}