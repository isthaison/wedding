import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, MessageSquareHeart, Send, ShieldCheck } from 'lucide-react'

const API_BASE = 'https://wedding-guestbook-api.so95-studio.workers.dev'
const TURNSTILE_SITEKEY = '0x4AAAAAAHJo7QF5qgMaOITW'
const TURNSTILE_ACTION = 'wedding_wish'

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string
          action?: string
          theme?: 'dark' | 'light' | 'auto'
          size?: 'normal' | 'flexible' | 'compact'
          callback?: (token: string) => void
          'expired-callback'?: () => void
          'error-callback'?: () => void
        },
      ) => string
      reset: (widgetId?: string) => void
      remove: (widgetId?: string) => void
    }
  }
}

interface WishItem {
  id: number
  name: string
  message: string
  created_at: string
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function Guestbook() {
  const [wishes, setWishes] = useState<WishItem[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const widgetRef = useRef<HTMLDivElement | null>(null)
  const widgetIdRef = useRef<string | null>(null)

  useEffect(() => {
    fetch(`${API_BASE}/wishes`)
      .then((r) => (r.ok ? r.json() : { wishes: [] }))
      .then((data: { wishes?: WishItem[] }) => {
        setWishes(Array.isArray(data.wishes) ? data.wishes : [])
      })
      .catch(() => setWishes([]))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const renderWidget = () => {
      if (!widgetRef.current || !window.turnstile || widgetIdRef.current) return
      widgetIdRef.current = window.turnstile.render(widgetRef.current, {
        sitekey: TURNSTILE_SITEKEY,
        action: TURNSTILE_ACTION,
        theme: 'dark',
        size: 'flexible',
        callback: (token) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      })
    }

    if (window.turnstile) {
      renderWidget()
    } else {
      const existing = document.querySelector('script[data-turnstile-script]')
      if (!existing) {
        const script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.async = true
        script.defer = true
        script.dataset.turnstileScript = 'true'
        script.onload = renderWidget
        document.head.appendChild(script)
      } else {
        existing.addEventListener('load', renderWidget)
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus(null)

    const cleanName = name.trim()
    const cleanMsg = message.trim()
    if (!cleanName || !cleanMsg) {
      setStatus({ type: 'err', text: 'Vui lòng nhập đầy đủ tên và lời chúc.' })
      return
    }
    if (!turnstileToken) {
      setStatus({ type: 'err', text: 'Vui lòng hoàn tất xác thực bảo mật bên dưới.' })
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${API_BASE}/wishes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          message: cleanMsg,
          'cf-turnstile-response': turnstileToken,
        }),
      })
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string }
      if (!res.ok) {
        setStatus({ type: 'err', text: data.error || 'Chưa gửi được lời chúc. Vui lòng thử lại.' })
      } else {
        setStatus({
          type: 'ok',
          text: data.message || 'Cảm ơn lời chúc của bạn! Lời nhắn sẽ hiển thị sau khi được duyệt.',
        })
        setName('')
        setMessage('')
      }
    } catch {
      setStatus({ type: 'err', text: 'Không thể kết nối máy chủ. Vui lòng thử lại sau.' })
    } finally {
      setSubmitting(false)
      setTurnstileToken('')
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current)
      }
    }
  }

  return (
    <section id="guestbook" className="relative z-10 mx-auto max-w-5xl px-5 pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.7 }}
        className="mb-10 text-center"
      >
        <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[11px] font-medium tracking-[0.24em] text-gold uppercase">
          <MessageSquareHeart className="h-3.5 w-3.5" />
          Sổ lưu bút
        </span>
        <h2 className="font-serif text-4xl font-semibold text-white sm:text-5xl">
          Gửi lời chúc &amp; lời nhắn nhủ
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-zinc-400">
          Lời chúc được bảo vệ bằng Cloudflare Turnstile &amp; kiểm duyệt trước khi hiển thị công khai.
          Chúng mình không thu thập email hay số điện thoại.
        </p>
      </motion.div>

      <div className="grid gap-8 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-border-subtle bg-surface/85 p-6 backdrop-blur-xl lg:col-span-2"
        >
          <div>
            <label htmlFor="wish-name" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Tên của bạn
            </label>
            <input
              id="wish-name"
              type="text"
              maxLength={60}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Anh Minh / Gia đình chú Ba"
              className="w-full rounded-xl border border-border-subtle bg-canvas/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-gold/60"
            />
          </div>

          <div>
            <label htmlFor="wish-message" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Lời chúc &amp; lời nhắn nhủ
            </label>
            <textarea
              id="wish-message"
              rows={4}
              maxLength={500}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Chúc hai bạn trăm năm hạnh phúc..."
              className="w-full resize-none rounded-xl border border-border-subtle bg-canvas/80 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-gold/60"
            />
            <div className="mt-1 text-right text-[10px] text-zinc-500 tabular-nums">
              {message.length} / 500
            </div>
          </div>

          <div
            ref={widgetRef}
            className="flex min-h-[65px] w-full items-center justify-center overflow-hidden rounded-xl"
          />

          {status && (
            <div
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                status.type === 'ok'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              {status.type === 'ok' && <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
              <span>{status.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-gold via-amber-200 to-pink-200 px-5 py-3 text-sm font-semibold text-zinc-950 transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Đang gửi...' : 'Gửi lời chúc'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[10px] text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-gold/70" />
            Cloudflare Workers · D1 · Turnstile
          </p>
        </form>

        <div className="space-y-4 lg:col-span-3">
          {loading ? (
            <div className="rounded-3xl border border-border-subtle bg-surface/60 p-8 text-center text-sm text-zinc-500">
              Đang tải lời chúc...
            </div>
          ) : wishes.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-border-subtle bg-surface/50 p-8 text-center">
              <MessageSquareHeart className="mb-3 h-8 w-8 text-gold/50" />
              <p className="font-serif text-xl text-white">Hãy là người đầu tiên gửi lời chúc</p>
              <p className="mt-1 text-xs text-zinc-500">
                Mỗi lời chúc đều được giữ lại làm kỷ niệm quý giá của Thái Sơn &amp; Khánh Trân.
              </p>
            </div>
          ) : (
            <div className="grid max-h-[520px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
              {wishes.map((w) => (
                <article
                  key={w.id}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-5 backdrop-blur"
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-200">
                    “{w.message}”
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3 text-xs">
                    <span className="font-medium text-gold">{w.name}</span>
                    <span className="text-[10px] text-zinc-500">{formatDate(w.created_at)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
