export interface Env {
  DB: D1Database
  TURNSTILE_SECRET: string
  ADMIN_TOKEN?: string
  RATE_LIMIT_SALT: string
  APPROVE_SECRET: string
  RESEND_API_KEY?: string
  GAS_MAIL_URL?: string
  MAIL_RELAY_SECRET?: string
  NOTIFY_EMAIL?: string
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
const RATE_WINDOW_SEC = 10 * 60
const RATE_MAX_REQUESTS = 3
const LINK_TTL_SEC = 30 * 24 * 60 * 60 // 30 days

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
    Vary: 'Origin',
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
      'Cache-Control': 'no-store',
      ...corsHeaders,
    },
  })
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function htmlPage(title: string, body: string, status = 200): Response {
  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#070709;color:#f4f4f5;font-family:Inter,system-ui,sans-serif;padding:20px}
    .card{max-width:460px;width:100%;background:#111118;border:1px solid #262638;border-radius:20px;padding:32px;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,.5)}
    h1{margin:0 0 12px;font-size:22px;color:#e7c98f}
    p{margin:0 0 20px;font-size:14px;line-height:1.6;color:#d4d4d8;white-space:pre-wrap}
    a{display:inline-block;padding:10px 20px;border-radius:999px;background:#e7c98f;color:#09090b;text-decoration:none;font-size:13px;font-weight:600}
  </style>
</head>
<body><div class="card"><h1>${escapeHtml(title)}</h1>${body}</div></body>
</html>`
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return ''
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

async function hmacHex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload))
  return Array.from(new Uint8Array(sig))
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
  return timingSafeEqual(auth.slice(7).trim(), env.ADMIN_TOKEN)
}

async function verifyTurnstile(
  token: string,
  clientIp: string,
  env: Env,
): Promise<{ ok: boolean }> {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) {
    return { ok: false }
  }
  const expectedAction = env.TURNSTILE_ACTION || 'wedding_wish'
  const expectedHostnames = new Set(
    env.TURNSTILE_HOSTNAMES.split(',')
      .map((h) => h.trim())
      .filter(Boolean),
  )
  if (expectedHostnames.size === 0 || !env.TURNSTILE_SECRET) {
    return { ok: false }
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
    if (!r.ok) return { ok: false }
    result = (await r.json()) as { success?: boolean; action?: string; hostname?: string }
  } catch {
    return { ok: false }
  }

  return {
    ok: Boolean(
      result.success &&
        result.action === expectedAction &&
        result.hostname &&
        expectedHostnames.has(result.hostname),
    ),
  }
}

async function sendModerationEmail(
  env: Env,
  origin: string,
  id: number,
  name: string,
  message: string,
): Promise<void> {
  if (!env.APPROVE_SECRET) return
  if (!env.GAS_MAIL_URL && !env.RESEND_API_KEY) return

  const exp = Math.floor(Date.now() / 1000) + LINK_TTL_SEC
  const approveSig = await hmacHex(env.APPROVE_SECRET, `${id}:approve:${exp}`)
  const deleteSig = await hmacHex(env.APPROVE_SECRET, `${id}:delete:${exp}`)
  const approveUrl = `${origin}/moderate?id=${id}&action=approve&exp=${exp}&sig=${approveSig}`
  const deleteUrl = `${origin}/moderate?id=${id}&action=delete&exp=${exp}&sig=${deleteSig}`
  const subject = `💌 Lời chúc mới từ ${name}`

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0d0d13;color:#f4f4f5;border-radius:16px;border:1px solid #262638">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;color:#e7c98f;text-transform:uppercase">Sổ lưu bút đám cưới</p>
      <h2 style="margin:0 0 18px;font-size:20px;color:#ffffff">Lời chúc mới từ ${escapeHtml(name)}</h2>
      <div style="background:#161622;border-left:3px solid #e7c98f;padding:16px;border-radius:8px;margin-bottom:24px;white-space:pre-wrap;color:#e4e4e7;line-height:1.6">“${escapeHtml(message)}”</div>
      <div>
        <a href="${approveUrl}" style="display:inline-block;padding:12px 22px;background:#e7c98f;color:#09090b;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px">✓ Duyệt &amp; hiển thị</a>
        <a href="${deleteUrl}" style="display:inline-block;padding:12px 20px;background:#26171d;color:#fda4af;border:1px solid #7f1d35;text-decoration:none;border-radius:999px;font-weight:600;font-size:13px;margin-left:10px">✕ Xoá bỏ</a>
      </div>
      <p style="margin:22px 0 0;font-size:11px;color:#71717a">Liên kết có hiệu lực trong 30 ngày. Nhấn 1 lần để duyệt hoặc xoá ngay.</p>
    </div>
  `

  // Preferred: Google Apps Script Gmail relay (no domain or external SaaS needed)
  if (env.GAS_MAIL_URL && env.MAIL_RELAY_SECRET) {
    await fetch(env.GAS_MAIL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.MAIL_RELAY_SECRET,
        subject,
        html,
      }),
    })
    return
  }

  // Fallback: Resend API
  if (env.RESEND_API_KEY && env.NOTIFY_EMAIL) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Wedding Guestbook <onboarding@resend.dev>',
        to: [env.NOTIFY_EMAIL],
        subject,
        html,
      }),
    })
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const cors = getCorsHeaders(request, env)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    // 1-click signed email moderation link
    if (request.method === 'GET' && url.pathname === '/moderate') {
      const id = Number(url.searchParams.get('id'))
      const action = url.searchParams.get('action') ?? ''
      const exp = Number(url.searchParams.get('exp'))
      const sig = url.searchParams.get('sig') ?? ''

      if (
        !Number.isInteger(id) ||
        id <= 0 ||
        (action !== 'approve' && action !== 'delete') ||
        !Number.isFinite(exp) ||
        exp < Math.floor(Date.now() / 1000) ||
        !env.APPROVE_SECRET
      ) {
        return htmlPage('Liên kết không hợp lệ', '<p>Liên kết đã hết hạn hoặc không đúng định dạng.</p>', 400)
      }

      const expectedSig = await hmacHex(env.APPROVE_SECRET, `${id}:${action}:${exp}`)
      if (!timingSafeEqual(sig, expectedSig)) {
        return htmlPage('Chữ ký không hợp lệ', '<p>Không thể xác thực yêu cầu này.</p>', 403)
      }

      const existing = await env.DB.prepare('SELECT id, name, message FROM wishes WHERE id = ?')
        .bind(id)
        .first<WishRow>()
      if (!existing) {
        return htmlPage('Không tìm thấy lời chúc', '<p>Lời chúc này có thể đã được xoá trước đó.</p>', 404)
      }

      if (action === 'approve') {
        await env.DB.prepare('UPDATE wishes SET approved = 1 WHERE id = ?').bind(id).run()
        return htmlPage(
          '✓ Đã duyệt lời chúc',
          `<p>Lời chúc của <strong>${escapeHtml(existing.name)}</strong> đã được hiển thị trên trang cưới:\n\n“${escapeHtml(existing.message)}”</p><a href="https://isthaison.github.io/wedding/#guestbook">Xem sổ lưu bút</a>`,
        )
      }

      await env.DB.prepare('DELETE FROM wishes WHERE id = ?').bind(id).run()
      return htmlPage(
        'Đã xoá lời chúc',
        `<p>Lời chúc của <strong>${escapeHtml(existing.name)}</strong> đã được gỡ khỏi hệ thống.</p><a href="https://isthaison.github.io/wedding/#guestbook">Về trang cưới</a>`,
      )
    }

    if (request.method === 'GET' && url.pathname === '/wishes') {
      const { results } = await env.DB.prepare(
        'SELECT id, name, message, created_at FROM wishes WHERE approved = 1 ORDER BY created_at DESC LIMIT 100',
      ).all<WishRow>()
      return jsonResponse({ wishes: results ?? [] }, 200, cors)
    }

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

      const [, insertRes] = await env.DB.batch([
        env.DB.prepare('INSERT INTO rate_limits (ip_hash, created_at) VALUES (?, ?)').bind(
          ipHash,
          nowSec,
        ),
        env.DB.prepare('INSERT INTO wishes (name, message, approved) VALUES (?, ?, 0)').bind(
          name,
          message,
        ),
      ])

      const insertedId = Number((insertRes?.meta as { last_row_id?: number } | undefined)?.last_row_id ?? 0)
      if (insertedId > 0) {
        ctx.waitUntil(sendModerationEmail(env, url.origin, insertedId, name, message))
      }

      return jsonResponse(
        {
          ok: true,
          message: 'Cảm ơn lời chúc của bạn! Lời nhắn sẽ hiển thị sau khi được duyệt.',
        },
        201,
        cors,
      )
    }

    if (request.method === 'GET' && url.pathname === '/admin/wishes') {
      if (!isAdmin(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      const { results } = await env.DB.prepare(
        'SELECT id, name, message, approved, created_at FROM wishes ORDER BY created_at DESC LIMIT 200',
      ).all<WishRow>()
      return jsonResponse({ wishes: results ?? [] }, 200, cors)
    }

    const approveMatch = url.pathname.match(/^\/admin\/wishes\/(\d+)\/approve$/)
    if (request.method === 'POST' && approveMatch) {
      if (!isAdmin(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      const id = Number(approveMatch[1])
      await env.DB.prepare('UPDATE wishes SET approved = 1 WHERE id = ?').bind(id).run()
      return jsonResponse({ ok: true, id, approved: 1 }, 200, cors)
    }

    const deleteMatch = url.pathname.match(/^\/admin\/wishes\/(\d+)$/)
    if (request.method === 'DELETE' && deleteMatch) {
      if (!isAdmin(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401, cors)
      const id = Number(deleteMatch[1])
      await env.DB.prepare('DELETE FROM wishes WHERE id = ?').bind(id).run()
      return jsonResponse({ ok: true, id, deleted: true }, 200, cors)
    }

    return jsonResponse({ error: 'Not found' }, 404, cors)
  },
}
