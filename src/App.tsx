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
  Film,
  Heart,
  Pause,
  Play,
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

const SHOWCASE = [
  {
    src: '/wedding/123_6133.jpg',
    chapter: 'Scene 01',
    title: 'Ánh nhìn đầu tiên',
    caption: 'Khoảnh khắc mọi ồn ào ngoài kia lắng lại, chỉ còn hai trái tim cùng chung nhịp đập.',
  },
  {
    src: '/wedding/123_6433.jpg',
    chapter: 'Scene 02',
    title: 'Nụ cười bình yên',
    caption: 'Chẳng cần điều gì xa xôi, chỉ cần mỗi ngày đều có nhau và cùng sẻ chia những điều giản dị.',
  },
  {
    src: '/wedding/20240519122511_IMG_9785.JPG',
    chapter: 'Scene 03',
    title: 'Hành trình phía trước',
    caption: 'Từ hôm nay và mãi về sau — viết tiếp câu chuyện của Thái Sơn & Khánh Trân.',
  },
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
    number: '01',
    title: 'Chạm',
    subtitle: 'Khoảnh khắc đầu tiên',
    text: 'Cuộc sống của chúng ta trở nên tươi đẹp không phải vì hoàn hảo, mà bởi vì chúng ta đặt trọn trái tim vào từng điều mình cùng làm.',
  },
  {
    icon: Heart,
    number: '02',
    title: 'Yêu & Thương',
    subtitle: 'Hành trình đồng hành',
    text: 'Từng nụ cười, từng ánh mắt sẻ chia và những chuyến đi cùng nhau đã viết nên câu chuyện bình dị mà rực rỡ nhất.',
  },
  {
    icon: Film,
    number: '03',
    title: 'Về chung một nhà',
    subtitle: 'Cảm ơn gia đình & bạn bè',
    text: 'Xin gửi lời tri ân chân thành đến cha mẹ hai bên và tất cả người thân, bạn bè đã luôn yêu thương và chúc phúc cho tụi mình.',
  },
]

const AMBIENT_DOTS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 5) % 97}%`,
  top: `${(i * 29 + 9) % 94}%`,
  size: 2 + (i % 4) * 1.5,
  duration: `${5.5 + (i % 5) * 1.3}s`,
  delay: `${(i % 7) * 0.5}s`,
}))

const REEL_PHOTOS = [
  '/wedding/123_6133.jpg',
  '/wedding/tskt/ab25x35/album 25x35. (1).jpg',
  '/wedding/123_6433.jpg',
  '/wedding/tskt/anhle/123_6093.jpg',
  '/wedding/tskt/ab25x35/album 25x35. (3).jpg',
  '/wedding/20240519122511_IMG_9785.JPG',
  '/wedding/tskt/anhle/123_6238.jpg',
  '/wedding/tskt/ab25x35/album 25x35. (6).jpg',
]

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
  const [slideIdx, setSlideIdx] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [pointer, setPointer] = useState({ x: 50, y: 30 })

  const heroRef = useRef<HTMLElement | null>(null)
  const interludeRef = useRef<HTMLElement | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 })

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '20%'])
  const heroTextY = useTransform(heroScroll, [0, 1], ['0%', '28%'])
  const heroOpacity = useTransform(heroScroll, [0, 0.92], [1, 0.1])

  const { scrollYProgress: interludeScroll } = useScroll({
    target: interludeRef,
    offset: ['start end', 'end start'],
  })
  const interludeY = useTransform(interludeScroll, [0, 1], ['-10%', '10%'])

  const visible = tab === 'all' ? PHOTOS : PHOTOS.filter((p) => p.group === tab)

  const close = () => setLightboxIndex(null)
  const prev = () =>
    setLightboxIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length))
  const next = () => setLightboxIndex((i) => (i === null ? null : (i + 1) % visible.length))

  useEffect(() => {
    if (!autoPlay) return
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % SHOWCASE.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [autoPlay])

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

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setPointer({
      x: (e.clientX / window.innerWidth) * 100,
      y: (e.clientY / window.innerHeight) * 100,
    })
  }

  const sendLove = () => {
    setLikes((n) => n + 1)
    const now = Date.now()
    const batch: BurstHeart[] = Array.from({ length: 6 }, (_, i) => ({
      id: now + i,
      left: `${40 + Math.random() * 20}%`,
      drift: `${Math.round((Math.random() - 0.5) * 160)}px`,
    }))
    setHearts((prevHearts) => [...prevHearts.slice(-24), ...batch])
    window.setTimeout(() => {
      setHearts((prevHearts) => prevHearts.filter((h) => !batch.some((b) => b.id === h.id)))
    }, 2500)
  }

  const activeSlide = SHOWCASE[slideIdx]

  return (
    <div onMouseMove={onMouseMove} className="relative">
      <SiteShell activePath="/wedding/">
        {/* Cinema film grain overlay */}
        <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-[55]" />

        {/* Cursor-reactive subtle spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[5] transition-opacity duration-500 hidden md:block"
          style={{
            background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(236,72,153,0.08), transparent 65%)`,
          }}
        />

        {/* Scroll progress bar */}
        <motion.div
          style={{ scaleX }}
          className="fixed top-0 left-0 right-0 z-[65] h-[2px] origin-left bg-gradient-to-r from-indigo-400 via-pink-400 to-amber-300"
        />

        {/* Ambient floating bokeh sparkles */}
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
              className="animate-float-slow absolute rounded-full bg-gradient-to-tr from-pink-300/60 via-amber-200/40 to-indigo-300/60 blur-[1px]"
            />
          ))}
        </div>

        {/* Floating burst hearts */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70]">
          {hearts.map((h) => (
            <span
              key={h.id}
              style={{ left: h.left, '--drift': h.drift } as React.CSSProperties}
              className="animate-heart-rise absolute bottom-0 text-pink-400 drop-shadow-[0_0_16px_rgba(236,72,153,0.8)]"
            >
              <Heart className="h-6 w-6 fill-pink-400" />
            </span>
          ))}
        </div>

        {/* Cinematic Opening Letterbox Hero */}
        <section
          ref={heroRef}
          className="relative z-10 flex min-h-[92vh] items-center justify-center overflow-hidden border-b border-border-subtle/70"
        >
          {/* Letterbox top & bottom cinema bars */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-10 bg-gradient-to-b from-black/80 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-canvas to-transparent" />

          <motion.div style={{ y: heroImageY }} className="absolute inset-0">
            <img
              src="/wedding/123_6133.jpg"
              alt="Thái Sơn & Khánh Trân"
              className="animate-ken-burns h-full w-full object-cover object-center opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-canvas" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(236,72,153,0.2),transparent_60%)]" />
          </motion.div>

          <motion.div
            style={{ y: heroTextY, opacity: heroOpacity }}
            className="relative z-30 mx-auto max-w-4xl px-5 py-24 text-center"
          >
            <motion.div
              initial={{ opacity: 0, filter: 'blur(8px)', y: 12 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              transition={{ duration: 0.9 }}
              className="mb-7 inline-flex items-center gap-2 rounded-full border border-pink-300/35 bg-black/35 px-4 py-1.5 text-[11px] font-medium tracking-[0.25em] text-pink-200 uppercase backdrop-blur-md"
            >
              <Film className="h-3.5 w-3.5 text-pink-300" />
              A Love Story Film
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, filter: 'blur(12px)', y: 24 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              transition={{ duration: 1.05, delay: 0.12 }}
              className="mb-5 bg-gradient-to-r from-white via-pink-100 to-amber-100 bg-clip-text font-serif text-5xl font-semibold tracking-tight text-transparent drop-shadow-[0_12px_40px_rgba(236,72,153,0.25)] sm:text-7xl lg:text-8xl"
            >
              Thái Sơn &amp; Khánh Trân
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3 }}
              className="mx-auto mb-10 max-w-xl font-serif text-lg italic leading-relaxed text-zinc-200/95 sm:text-2xl"
            >
              “Tụi mình thật sự rất hạnh phúc — hạnh phúc của bạn cũng chính là hạnh phúc của tụi
              mình.”
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.45 }}
              className="flex flex-wrap items-center justify-center gap-3.5"
            >
              <a
                href="#cinema"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-6 py-3 text-sm font-medium text-white shadow-[0_0_32px_rgba(236,72,153,0.4)] transition-transform hover:scale-[1.04]"
              >
                Khám phá bộ phim
                <ArrowDown className="h-4 w-4" />
              </a>

              <button
                type="button"
                onClick={sendLove}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-black/40 px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition-all hover:scale-[1.04] hover:border-pink-400/70 hover:bg-pink-500/20"
              >
                <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
                Gửi yêu thương ({likes})
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* Continuous Cinema Filmstrip Marquee */}
        <section aria-label="Cuộn phim kỷ niệm" className="relative z-10 overflow-hidden border-b border-border-subtle/70 bg-black/40 py-6">
          <div className="animate-marquee flex w-max gap-4">
            {[...REEL_PHOTOS, ...REEL_PHOTOS].map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="h-28 w-44 shrink-0 overflow-hidden rounded-xl border border-white/10 opacity-85 transition-opacity hover:opacity-100 sm:h-32 sm:w-52"
              >
                <img src={src} alt="Khoảnh khắc cưới" loading="lazy" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </section>

        {/* Cinema Auto-Playing Showcase */}
        <section id="cinema" className="relative z-10 mx-auto max-w-6xl px-5 py-20">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="relative aspect-[16/9] min-h-[340px] w-full overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.src}
                  initial={{ opacity: 0, scale: 1.06 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <img
                    src={activeSlide.src}
                    alt={activeSlide.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20" />
                </motion.div>
              </AnimatePresence>

              {/* Top Controls */}
              <div className="absolute top-5 right-5 left-5 z-20 flex items-center justify-between">
                <span className="rounded-full border border-white/20 bg-black/45 px-3.5 py-1 text-[11px] font-medium tracking-[0.2em] text-pink-200 uppercase backdrop-blur-md">
                  {activeSlide.chapter} · 0{slideIdx + 1} / 0{SHOWCASE.length}
                </span>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:border-pink-400/60"
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlay ? 'Tạm dừng' : 'Tự chạy'}
                </button>
              </div>

              {/* Caption Overlay */}
              <div className="absolute right-6 bottom-6 left-6 z-20 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.title}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.5 }}
                    className="max-w-xl"
                  >
                    <h2 className="mb-1.5 font-serif text-3xl font-semibold text-white sm:text-4xl">
                      {activeSlide.title}
                    </h2>
                    <p className="text-sm text-zinc-200/90 sm:text-base">{activeSlide.caption}</p>
                  </motion.div>
                </AnimatePresence>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Cảnh trước"
                    onClick={() => setSlideIdx((i) => (i - 1 + SHOWCASE.length) % SHOWCASE.length)}
                    className="cursor-pointer rounded-full border border-white/25 bg-black/45 p-2.5 text-white backdrop-blur-md hover:bg-pink-500"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cảnh tiếp"
                    onClick={() => setSlideIdx((i) => (i + 1) % SHOWCASE.length)}
                    className="cursor-pointer rounded-full border border-white/25 bg-black/45 p-2.5 text-white backdrop-blur-md hover:bg-pink-500"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scene Progress Dots */}
            <div className="flex gap-2 bg-black/60 px-6 py-3">
              {SHOWCASE.map((s, i) => (
                <button
                  key={s.chapter}
                  type="button"
                  aria-label={s.title}
                  onClick={() => setSlideIdx(i)}
                  className="h-1 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/15"
                >
                  <motion.div
                    initial={false}
                    animate={{ width: i === slideIdx ? '100%' : '0%' }}
                    transition={{ duration: i === slideIdx && autoPlay ? 5.2 : 0.35, ease: 'linear' }}
                    className="h-full bg-gradient-to-r from-indigo-400 via-pink-400 to-amber-300"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Three Chapters */}
        <section className="relative z-10 mx-auto max-w-6xl px-5 pb-20">
          <div className="grid gap-6 md:grid-cols-3">
            {MILESTONES.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.article
                  key={item.title}
                  initial={{ opacity: 0, filter: 'blur(6px)', y: 26 }}
                  whileInView={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.65, delay: idx * 0.12 }}
                  className="group relative overflow-hidden rounded-3xl border border-border-subtle bg-surface/80 p-7 backdrop-blur-xl transition-all hover:-translate-y-1.5 hover:border-pink-400/45"
                >
                  <span className="pointer-events-none absolute top-4 right-5 font-serif text-5xl font-bold text-white/5 transition-colors group-hover:text-pink-400/15">
                    {item.number}
                  </span>
                  <div className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/20 to-indigo-500/20 text-pink-300 ring-1 ring-white/10">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.2em] text-zinc-500">
                    {item.subtitle}
                  </p>
                  <h3 className="mb-3 font-serif text-2xl font-semibold text-white">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-zinc-400">{item.text}</p>
                </motion.article>
              )
            })}
          </div>
        </section>

        {/* Full-bleed Parallax Quote Interlude */}
        <section
          ref={interludeRef}
          className="relative z-10 mb-20 flex min-h-[380px] items-center justify-center overflow-hidden border-y border-border-subtle/70"
        >
          <motion.img
            style={{ y: interludeY }}
            src="/wedding/20240519122511_IMG_9785.JPG"
            alt="Thái Sơn & Khánh Trân"
            className="absolute inset-0 h-[120%] w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-canvas via-black/45 to-canvas" />
          <motion.blockquote
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.8 }}
            className="relative z-10 mx-auto max-w-3xl px-5 text-center"
          >
            <p className="font-serif text-3xl italic leading-snug text-white sm:text-5xl">
              “Hạnh phúc không phải là đích đến, mà là từng bước chân chúng ta cùng đi bên nhau.”
            </p>
            <footer className="mt-5 text-xs font-medium uppercase tracking-[0.28em] text-pink-200/80">
              Thái Sơn · Khánh Trân
            </footer>
          </motion.blockquote>
        </section>

        {/* Interactive Bento Gallery */}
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
                  initial={{ opacity: 0, filter: 'blur(6px)', scale: 0.94 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.4 }}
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <div className="absolute inset-x-0 bottom-0 flex translate-y-2 items-center justify-between p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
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
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.07 }}
          onClick={sendLove}
          aria-label="Thả tim chúc phúc"
          className="fixed right-5 bottom-6 z-50 inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-400/45 bg-surface/90 px-4 py-2.5 text-xs font-semibold text-pink-200 shadow-[0_8px_32px_rgba(236,72,153,0.35)] backdrop-blur-xl"
        >
          <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
          <span>{likes}</span>
        </motion.button>

        {/* Cinema Lightbox with Thumbnail Filmstrip */}
        <AnimatePresence>
          {lightboxIndex !== null && visible[lightboxIndex] && (
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-black/94 p-4 backdrop-blur-2xl"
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
                className="flex max-h-[76vh] max-w-[90vw] flex-col items-center gap-3"
              >
                <img
                  src={visible[lightboxIndex].src}
                  alt={visible[lightboxIndex].alt}
                  className="max-h-[70vh] max-w-[90vw] rounded-2xl object-contain shadow-2xl"
                />
                <figcaption className="text-xs font-medium tracking-wider text-zinc-300">
                  {visible[lightboxIndex].alt} · {lightboxIndex + 1} / {visible.length}
                </figcaption>
              </motion.figure>

              {/* Thumbnail strip */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-w-[90vw] gap-2 overflow-x-auto pb-1"
              >
                {visible.map((thumb, idx) => (
                  <button
                    key={thumb.src}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all ${
                      idx === lightboxIndex
                        ? 'scale-105 border-pink-400 opacity-100'
                        : 'border-white/15 opacity-45 hover:opacity-80'
                    }`}
                  >
                    <img src={thumb.src} alt={thumb.alt} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>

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
    </div>
  )
}

export default App
