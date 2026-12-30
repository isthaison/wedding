export interface Env {
  DB: D1Database
  TURNSTILE_SECRET: string
  ADMIN_TOKEN: string
  RATE_LIMIT_SALT: string
  ALLOWED_ORIGINS: string
  TURNSTILE_HOSTNAMES: string
  TURNSTILE_ACTION: string
}

interface WishRow {
  id: number
  name: string
  message: string
  approved?: number
  created_at: string
}

const MAX_NAME_LEN = 60
const MAX_MSG_LEN = 500
const RATE_WINDOW_SEC = 10 * 60 // 10 minutes
const RATE_MAX_REQUESTS = 3

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? ''
  const allowed = new Set(
    env.ALLOWED_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  }
  if (allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
  }
  return headers
}

function jsonResponse(
  data: unknown,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': status === 200 ? 'no-store' : 'no-store',
      ...corsHeaders,
    },
  })
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return ''
  // Strip ASCII control chars except newline, collapse whitespace neatly
  return input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLen)
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i]
  return diff === 0
}

function isAdmin(request: Request, env: Env): boolean {
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 16) return false
  const auth = request.headers.get('Authorization') ?? ''
  if (!auth.startsWith('Bearer ')) return false
  const token = auth.slice(7).trim()
  return timingSafeEqual(token, env.ADMIN_TOKEN)
}

async function verifyTurnstile(
  token: string,
  clientIp: string,
  env: Env,
): Promise<{ ok: boolean; reason?: string }> {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return { ok: false, reason: 'invalid_token' }
  }
  const expectedAction = env.TURNSTILE_ACTION || 'wedding_wish'
  const expectedHostnames = new Set(
    env.TURNSTILE_HOSTNAMES.split(',')
      .map((h) => h.trim())
      .filter(Boolean),
  )
  if (expectedHostnames.size === 0 || !env.TURNSTILE_SECRET) {
    return { ok: false, reason: 'server_misconfigured' }
  }

  let result: { success?: boolean; action?: string; hostname?: string }
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
        remoteip: clientIp,
      }),
    })
    if (!r.ok) return { ok: false, reason: `siteverify_${r.status}` }
    result = (await r.json()) as { success?: boolean; action?: string; hostname?: string }
  } catch {
    return { ok: false, reason: 'siteverify_unreachable' }
  }

  if (
    !result.success ||
    result.action !== expectedAction ||
    !result.hostname ||
    !expectedHostnames.has(result.hostname)
  ) {
    return { ok: false, reason: 'verification_failed' }
  }
  return { ok: true }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const cors = getCorsHeaders(request, env)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    // Public: list ONLY approved wishes
    if (request.method === 'GET' && url.pathname === '/wishes') {
      const { results } = await env.DB.prepare(
        'SELECT id, name, message, created_at FROM wishes WHERE approved = 1 ORDER BY created_at DESC LIMIT 100',
      ).all<WishRow>()
      return jsonResponse({ wishes: results ?? [] }, 200, cors)
    }

    // Public: submit a new wish (Turnstile + rate limit + moderation approved=0)
    if (request.method === 'POST' && url.pathname === '/wishes') {
      let body: Record<string, unknown>
      try {
        body = (await request.json()) as Record<string, unknown>
      } catch {
        return jsonResponse({ error: 'Dữ liệu JSON không hợp lệ.' }, 400, cors)
      }

      const name = sanitizeText(body.name, MAX_NAME_LEN)
      const message = sanitizeText(body.message, MAX_MSG_LEN)
      const token =
        typeof body['cf-turnstile-response'] === 'string'
          ? body['cf-turnstile-response']
          : typeof body.turnstileToken === 'string'
            ? body.turnstileToken
            : ''

      if (name.length < 1 || message.length < 1) {
        return jsonResponse({ error: 'Vui lòng nhập đầy đủ tên và lời chúc.' }, 400, cors)
      }

      const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown'
      const verify = await verifyTurnstile(token, clientIp, env)
      if (!verify.ok) {
        return jsonResponse(
          { error: 'Xác thực bảo mật chưa hợp lệ. Vui lòng thử lại.' },
          403,
          cors,
        )
      }

      const nowSec = Math.floor(Date.now() / 1000)
      const cutoff = nowSec - RATE_WINDOW_SEC
      const ipHash = await sha256Hex(`${clientIp}:${env.RATE_LIMIT_SALT || 'so95'}`)

      // Prune old rate-limit rows opportunistically and count recent submissions
      await env.DB.prepare('DELETE FROM rate_limits WHERE created_at < ?').bind(cutoff).run()
      const countRow = await env.DB.prepare(
        'SELECT COUNT(*) as cnt FROM rate_limits WHERE ip_hash = ? AND created_at >= ?',
      )
        .bind(ipHash, cutoff)
        .first<{ cnt: number }>()

      if ((countRow?.cnt ?? 0) >= RATE_MAX_REQUESTS) {
        return jsonResponse(
          { error: 'Bạn đã gửi quá nhanh. Vui lòng chờ ít phút rồi thử lại.' },
          429,
          cors,
        )
      }

      await env.DB.batch([
        env.DB.prepare('INSERT INTO rate_limits (ip_hash, created_at) VALUES (?, ?)').bind(
          ipHash,
          nowSec,
        ),
        env.DB.prepare('INSERT INTO wishes (name, message, approved) VALUES (?, ?, 0)').bind(
          name,
          message,
        ),
      ])

      return jsonResponse(
        {
          ok: true,
          message: 'Cảm ơn lời chúc của bạn! Lời nhắn sẽ hiển thị sau khi được duyệt.',
        },
        201,
        cors,
      )
    }

    // Admin: list all wishes (including pending)
    if (request.method === 'GET' && url.pathname === '/admin/wishes') {
      if (!isAdmin(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      }
      const { results } = await env.DB.prepare(
        'SELECT id, name, message, approved, created_at FROM wishes ORDER BY created_at DESC LIMIT 200',
      ).all<WishRow>()
      return jsonResponse({ wishes: results ?? [] }, 200, cors)
    }

    // Admin: approve a wish
    const approveMatch = url.pathname.match(/^\/admin\/wishes\/(\d+)\/approve$/)
    if (request.method === 'POST' && approveMatch) {
      if (!isAdmin(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      }
      const id = Number(approveMatch[1])
      await env.DB.prepare('UPDATE wishes SET approved = 1 WHERE id = ?').bind(id).run()
      return jsonResponse({ ok: true, id, approved: 1 }, 200, cors)
    }

    // Admin: delete a wish
    const deleteMatch = url.pathname.match(/^\/admin\/wishes\/(\d+)$/)
    if (request.method === 'DELETE' && deleteMatch) {
      if (!isAdmin(request, env)) {
        return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      }
      const id = Number(deleteMatch[1])
      await env.DB.prepare('DELETE FROM wishes WHERE id = ?').bind(id).run()
      return jsonResponse({ ok: true, id, deleted: true }, 200, cors)
    }

    return jsonResponse({ error: 'Not found' }, 404, cors)
  },
}
