import { useEffect, useRef, useState } from 'react'
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react'
import { SiteShell } from './components/SiteShell'

interface Photo {
  src: string
  alt: string
  group: 'featured' | 'album' | 'moments'
  span?: 'tall' | 'wide'
}

const PHOTOS: Photo[] = [
  { src: '/wedding/123_6133.jpg', alt: 'Thái Sơn & Khánh Trân', group: 'featured', span: 'wide' },
  { src: '/wedding/123_6433.jpg', alt: 'Khoảnh khắc yêu thương', group: 'featured', span: 'tall' },
  { src: '/wedding/20240519122511_IMG_9785.JPG', alt: 'Cùng nhau đi khắp thế gian', group: 'featured' },
  ...Array.from({ length: 10 }, (_, i) => ({
    src: `/wedding/tskt/ab25x35/album 25x35. (${i + 1}).jpg`,
    alt: `Album cưới · Trang ${i + 1}`,
    group: 'album' as const,
    span: i === 0 || i === 5 ? ('wide' as const) : undefined,
  })),
  { src: '/wedding/tskt/anhle/123_6093.jpg', alt: 'Kỷ niệm 01', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6200.jpg', alt: 'Kỷ niệm 02', group: 'moments', span: 'tall' },
  { src: '/wedding/tskt/anhle/123_6212.jpg', alt: 'Kỷ niệm 03', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6238.jpg', alt: 'Kỷ niệm 04', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6241.jpg', alt: 'Kỷ niệm 05', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6260.jpg', alt: 'Kỷ niệm 06', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6261.jpg', alt: 'Kỷ niệm 07', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6266.jpg', alt: 'Kỷ niệm 08', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6439.jpg', alt: 'Kỷ niệm 09', group: 'moments' },
]

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'featured', label: 'Nổi bật' },
  { id: 'album', label: 'Album' },
  { id: 'moments', label: 'Khoảnh khắc' },
] as const

type TabId = (typeof TABS)[number]['id']

const MILESTONES = [
  {
    icon: Sparkles,
    title: 'Chạm',
    subtitle: 'Khoảnh khắc đầu tiên',
    text: 'Cuộc sống của chúng ta trở nên tươi đẹp không phải vì hoàn hảo, mà bởi vì chúng ta đặt trọn trái tim vào từng điều mình cùng làm.',
  },
  {
    icon: Heart,
    title: 'Yêu & Thương',
    subtitle: 'Hành trình đồng hành',
    text: 'Từng nụ cười, từng ánh mắt sẻ chia và những chuyến đi cùng nhau đã viết nên câu chuyện bình dị mà rực rỡ nhất.',
  },
  {
    icon: Sparkles,
    title: 'Về chung một nhà',
    subtitle: 'Cảm ơn gia đình & bạn bè',
    text: 'Xin gửi lời tri ân chân thành đến cha mẹ hai bên và tất cả người thân, bạn bè đã luôn yêu thương và chúc phúc cho tụi mình.',
  },
]

const AMBIENT_DOTS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 96}%`,
  top: `${(i * 23 + 11) % 92}%`,
  size: 2 + (i % 3) * 2,
  duration: `${5 + (i % 5) * 1.4}s`,
  delay: `${(i % 6) * 0.6}s`,
}))

interface BurstHeart {
  id: number
  left: string
  drift: string
}

export function App() {
  const [tab, setTab] = useState<TabId>('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [likes, setLikes] = useState(520)
  const [hearts, setHearts] = useState<BurstHeart[]>([])
  const heroRef = useRef<HTMLElement | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '18%'])
  const heroTextY = useTransform(heroScroll, [0, 1], ['0%', '26%'])
  const heroOpacity = useTransform(heroScroll, [0, 0.9], [1, 0.15])

  const visible = tab === 'all' ? PHOTOS : PHOTOS.filter((p) => p.group === tab)

  const close = () => setLightboxIndex(null)
  const prev = () =>
    setLightboxIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length))
  const next = () => setLightboxIndex((i) => (i === null ? null : (i + 1) % visible.length))

  useEffect(() => {
    if (lightboxIndex === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIndex, visible.length])

  const sendLove = () => {
    setLikes((n) => n + 1)
    const now = Date.now()
    const batch: BurstHeart[] = Array.from({ length: 5 }, (_, i) => ({
      id: now + i,
      left: `${42 + Math.random() * 16}%`,
      drift: `${Math.round((Math.random() - 0.5) * 140)}px`,
    }))
    setHearts((prevHearts) => [...prevHearts.slice(-20), ...batch])
    window.setTimeout(() => {
      setHearts((prevHearts) => prevHearts.filter((h) => !batch.some((b) => b.id === h.id)))
    }, 2400)
  }

  return (
    <SiteShell activePath="/wedding/">
      {/* Scroll progress bar */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-indigo-400 via-pink-400 to-purple-400"
      />

      {/* Ambient floating sparkles */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {AMBIENT_DOTS.map((d) => (
          <span
            key={d.id}
            style={
              {
                left: d.left,
                top: d.top,
                width: d.size,
                height: d.size,
                '--duration': d.duration,
                '--delay': d.delay,
              } as React.CSSProperties
            }
            className="animate-float-slow absolute rounded-full bg-gradient-to-tr from-pink-300/70 to-indigo-300/70 blur-[0.5px]"
          />
        ))}
      </div>

      {/* Burst hearts */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] overflow-visible">
        {hearts.map((h) => (
          <span
            key={h.id}
            style={{ left: h.left, '--drift': h.drift } as React.CSSProperties}
            className="animate-heart-rise absolute bottom-0 text-pink-400 drop-shadow-[0_0_12px_rgba(236,72,153,0.7)]"
          >
            <Heart className="h-6 w-6 fill-pink-400" />
          </span>
        ))}
      </div>

      {/* Cinematic Parallax Hero */}
      <section
        ref={heroRef}
        className="relative z-10 flex min-h-[88vh] items-center justify-center overflow-hidden border-b border-border-subtle/70"
      >
        <motion.div style={{ y: heroImageY }} className="absolute inset-0">
          <img
            src="/wedding/123_6133.jpg"
            alt="Thái Sơn & Khánh Trân"
            className="h-full w-full scale-105 object-cover object-center opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-canvas/70 via-canvas/45 to-canvas" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.18),transparent_65%)]" />
        </motion.div>

        <motion.div
          style={{ y: heroTextY, opacity: heroOpacity }}
          className="relative mx-auto max-w-4xl px-5 py-24 text-center"
        >
          <motion.span
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-pink-400/35 bg-pink-500/10 px-4 py-1.5 text-xs font-medium tracking-wider text-pink-200 uppercase backdrop-blur-md"
          >
            <Heart className="h-3.5 w-3.5 fill-pink-400 text-pink-400" />
            Save Our Story
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1 }}
            className="mb-4 bg-gradient-to-r from-white via-pink-100 to-indigo-200 bg-clip-text font-serif text-5xl font-semibold tracking-tight text-transparent sm:text-7xl"
          >
            Thái Sơn &amp; Khánh Trân
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.22 }}
            className="mx-auto mb-10 max-w-xl text-sm leading-relaxed text-zinc-200/90 sm:text-base"
          >
            “Tụi mình thật sự rất hạnh phúc — hạnh phúc của bạn cũng chính là hạnh phúc của tụi
            mình.”
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.34 }}
            className="flex flex-wrap items-center justify-center gap-3"
          >
            <a
              href="#gallery"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-3 text-sm font-medium text-white shadow-[0_0_28px_rgba(236,72,153,0.35)] transition-transform hover:scale-[1.03]"
            >
              Xem album ảnh
              <ArrowDown className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={sendLove}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition-all hover:scale-[1.03] hover:border-pink-400/60 hover:bg-pink-500/20"
            >
              <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
              Gửi yêu thương ({likes})
            </button>
          </motion.div>
        </motion.div>
      </section>

      {/* Story Milestones */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.6 }}
          className="mb-12 text-center"
        >
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-pink-300">
            Câu chuyện của tụi mình
          </p>
          <h2 className="font-serif text-3xl font-semibold text-white sm:text-4xl">
            Ba chương yêu thương
          </h2>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {MILESTONES.map((item, idx) => {
            const Icon = item.icon
            return (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.6, delay: idx * 0.12 }}
                className="group relative overflow-hidden rounded-3xl border border-border-subtle bg-surface/80 p-7 backdrop-blur-xl transition-all hover:-translate-y-1 hover:border-pink-400/40"
              >
                <div className="pointer-events-none absolute -top-16 -right-16 h-36 w-36 rounded-full bg-gradient-to-br from-pink-500/15 to-indigo-500/10 blur-2xl transition-opacity group-hover:opacity-100" />
                <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/20 to-indigo-500/20 text-pink-300 ring-1 ring-white/10">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mb-1 text-xs font-medium uppercase tracking-widest text-zinc-500">
                  {item.subtitle}
                </p>
                <h3 className="mb-3 font-serif text-2xl font-semibold text-white">{item.title}</h3>
                <p className="text-sm leading-relaxed text-zinc-400">{item.text}</p>
              </motion.article>
            )
          })}
        </div>
      </section>

      {/* Bento Interactive Gallery */}
      <section id="gallery" className="relative z-10 mx-auto max-w-6xl px-5 pb-24">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-surface/80 p-1.5 backdrop-blur-xl">
            {TABS.map((t) => {
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id)
                    setLightboxIndex(null)
                  }}
                  className={`relative cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                    active ? 'text-white' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wedding-active-tab"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-500 to-pink-500"
                    />
                  )}
                  <span className="relative z-10">{t.label}</span>
                </button>
              )
            })}
          </div>
          <span className="text-xs font-medium text-zinc-400">{visible.length} khoảnh khắc</span>
        </div>

        <motion.div layout className="grid auto-rows-[230px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {visible.map((photo, idx) => (
              <motion.button
                layout
                key={photo.src}
                type="button"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.35 }}
                onClick={() => setLightboxIndex(idx)}
                className={`group relative cursor-pointer overflow-hidden rounded-3xl border border-border-subtle bg-surface text-left transition-colors hover:border-pink-400/50 ${
                  photo.span === 'wide' ? 'sm:col-span-2' : ''
                } ${photo.span === 'tall' ? 'sm:row-span-2' : ''}`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  <span className="text-xs font-medium text-white">{photo.alt}</span>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </div>
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Floating Heart CTA */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.9 }}
        whileHover={{ scale: 1.06 }}
        onClick={sendLove}
        aria-label="Thả tim chúc phúc"
        className="fixed right-5 bottom-6 z-50 inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-400/40 bg-surface/90 px-4 py-2.5 text-xs font-semibold text-pink-200 shadow-[0_8px_28px_rgba(236,72,153,0.3)] backdrop-blur-xl"
      >
        <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
        <span>{likes}</span>
      </motion.button>

      {/* Animated Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && visible[lightboxIndex] && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4 backdrop-blur-xl"
            onClick={close}
          >
            <button
              type="button"
              aria-label="Đóng"
              onClick={close}
              className="absolute top-5 right-5 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-pink-500"
            >
              <X className="h-5 w-5" />
            </button>

            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={(e) => {
                e.stopPropagation()
                prev()
              }}
              className="absolute left-4 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-pink-500"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <motion.figure
              key={visible[lightboxIndex].src}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] max-w-[90vw] flex-col items-center gap-3"
            >
              <img
                src={visible[lightboxIndex].src}
                alt={visible[lightboxIndex].alt}
                className="max-h-[80vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
              />
              <figcaption className="text-xs font-medium text-zinc-300">
                {visible[lightboxIndex].alt} · {lightboxIndex + 1} / {visible.length}
              </figcaption>
            </motion.figure>

            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={(e) => {
                e.stopPropagation()
                next()
              }}
              className="absolute right-4 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-pink-500"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </SiteShell>
  )
}

export default App
