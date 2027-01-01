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
  Music,
  Pause,
  Play,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react'
import { SiteShell } from './components/SiteShell'
import { CinemaImage } from './components/CinemaImage'
import { SO95Logo } from './components/SO95Logo'
import { Guestbook } from './components/Guestbook'
import { ambientAudio, AMBIENT_TRACKS } from './ambientAudio'
import { PHOTOS } from './galleryData'

const byId = (id: string) => PHOTOS.find((p) => p.id === id) ?? PHOTOS[0]

const SHOWCASE = [
  {
    photo: byId('p01'),
    chapter: 'ACT I',
    title: 'Ánh nhìn đầu tiên',
    caption: 'Giữa thế giới vội vã, hai trái tim bỗng chậm lại và nhận ra nhau.',
  },
  {
    photo: byId('p02'),
    chapter: 'ACT II',
    title: 'Nụ cười bình yên',
    caption: 'Chẳng cần lời hứa hoa mỹ, chỉ cần mỗi sớm mai đều có nhau bên cạnh.',
  },
  {
    photo: byId('p03'),
    chapter: 'ACT III',
    title: 'Trọn đời bên nhau',
    caption: 'Viết tiếp những chương đẹp nhất của Thái Sơn & Khánh Trân.',
  },
]

const EDITORIAL_SCENES = [
  {
    act: 'CHƯƠNG I · CHẠM',
    title: 'Mọi điều đẹp nhất đều bắt đầu từ một cái chạm',
    text: 'Cuộc sống trở nên tươi đẹp không phải vì hoàn hảo, mà vì chúng ta đặt trọn trái tim vào từng khoảnh khắc bên nhau.',
    photo: byId('p02'),
    reverse: false,
  },
  {
    act: 'CHƯƠNG II · YÊU & THƯƠNG',
    title: 'Từ những chuyến đi nhỏ đến một mái nhà lớn',
    text: 'Từng nụ cười, từng cái nắm tay và sự thấu hiểu lặng thầm đã dệt nên câu chuyện tình yêu dịu dàng và bền chặt.',
    photo: byId('p04'),
    reverse: true,
  },
]

const REEL_TOP = ['p01', 'p05', 'p02', 'p14', 'p07', 'p03'].map(byId)
const REEL_BOTTOM = ['p17', 'p09', 'p19', 'p11', 'p22', 'p13'].map(byId)

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'featured', label: 'Nổi bật' },
  { id: 'album', label: 'Album' },
  { id: 'moments', label: 'Khoảnh khắc' },
] as const

type TabId = (typeof TABS)[number]['id']

const AMBIENT_DOTS = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 5) % 97}%`,
  top: `${(i * 29 + 9) % 94}%`,
  size: 2 + (i % 4) * 1.4,
  duration: `${5.5 + (i % 5) * 1.3}s`,
  delay: `${(i % 7) * 0.5}s`,
}))

interface BurstHeart {
  id: number
  left: string
  drift: string
}

function TiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    setTilt({
      rx: (0.5 - y) * 7,
      ry: (x - 0.5) * 7,
      gx: x * 100,
      gy: y * 100,
    })
  }

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 })}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 180ms ease-out',
      }}
      className={`relative ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(231,201,143,0.16), transparent 60%)`,
        }}
      />
    </div>
  )
}

export function App() {
  const [introOpen, setIntroOpen] = useState(true)
  const [heroReady, setHeroReady] = useState(false)
  const [loadPct, setLoadPct] = useState(12)
  const [tab, setTab] = useState<TabId>('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [likes, setLikes] = useState(520)
  const [hearts, setHearts] = useState<BurstHeart[]>([])
  const [slideIdx, setSlideIdx] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [soundOn, setSoundOn] = useState(false)
  const [trackIdx, setTrackIdx] = useState(0)
  const [pointer, setPointer] = useState({ x: 50, y: 30 })

  const heroRef = useRef<HTMLElement | null>(null)
  const interludeRef = useRef<HTMLElement | null>(null)

  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 170, damping: 28, restDelta: 0.001 })

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  })
  const heroImageY = useTransform(heroScroll, [0, 1], ['0%', '22%'])
  const heroTextY = useTransform(heroScroll, [0, 1], ['0%', '30%'])
  const heroOpacity = useTransform(heroScroll, [0, 0.9], [1, 0.08])

  const { scrollYProgress: interludeScroll } = useScroll({
    target: interludeRef,
    offset: ['start end', 'end start'],
  })
  const interludeY = useTransform(interludeScroll, [0, 1], ['-12%', '12%'])

  const visible = tab === 'all' ? PHOTOS : PHOTOS.filter((p) => p.group === tab)
  const heroPhoto = byId('p01')
  const interludePhoto = byId('p03')

  // Smooth film-gate loading progress tied to real hero image load
  useEffect(() => {
    const step = window.setInterval(() => {
      setLoadPct((p) => {
        if (heroReady) return Math.min(100, p + 18)
        return p < 88 ? p + Math.max(2, Math.floor((90 - p) * 0.14)) : p
      })
    }, 90)
    return () => window.clearInterval(step)
  }, [heroReady])

  useEffect(() => {
    const minTimer = window.setTimeout(() => {
      if (heroReady) setIntroOpen(false)
    }, 1650)
    const maxTimer = window.setTimeout(() => setIntroOpen(false), 3200)
    return () => {
      window.clearTimeout(minTimer)
      window.clearTimeout(maxTimer)
    }
  }, [heroReady])

  useEffect(() => {
    const nextSlide = SHOWCASE[(slideIdx + 1) % SHOWCASE.length]
    const img = new Image()
    img.src = nextSlide.photo.full
  }, [slideIdx])

  useEffect(() => {
    return () => ambientAudio.stop()
  }, [])

  useEffect(() => {
    if (!autoPlay) return
    const timer = window.setInterval(() => {
      setSlideIdx((i) => (i + 1) % SHOWCASE.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [autoPlay])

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

  const toggleSound = () => {
    if (soundOn) {
      ambientAudio.stop()
      setSoundOn(false)
    } else {
      ambientAudio.start(trackIdx)
      setSoundOn(true)
    }
  }

  const switchTrack = (dir: -1 | 1) => {
    const nextIdx = (trackIdx + dir + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length
    setTrackIdx(nextIdx)
    ambientAudio.setTrack(nextIdx)
    if (!soundOn) {
      ambientAudio.start(nextIdx)
      setSoundOn(true)
    }
  }

  const activeTrack = AMBIENT_TRACKS[trackIdx]

  const sendLove = () => {
    setLikes((n) => n + 1)
    const now = Date.now()
    const batch: BurstHeart[] = Array.from({ length: 7 }, (_, i) => ({
      id: now + i,
      left: `${38 + Math.random() * 24}%`,
      drift: `${Math.round((Math.random() - 0.5) * 180)}px`,
    }))
    setHearts((prevHearts) => [...prevHearts.slice(-28), ...batch])
    window.setTimeout(() => {
      setHearts((prevHearts) => prevHearts.filter((h) => !batch.some((b) => b.id === h.id)))
    }, 2500)
  }

  const activeSlide = SHOWCASE[slideIdx]

  return (
    <div
      onMouseMove={(e) =>
        setPointer({
          x: (e.clientX / window.innerWidth) * 100,
          y: (e.clientY / window.innerHeight) * 100,
        })
      }
      className="relative"
    >
      {/* Theatrical Opening Title Curtain with Stroke-Draw SO95 Logo */}
      <AnimatePresence>
        {introOpen && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: 1.04,
              filter: 'blur(8px)',
              transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] },
            }}
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#040406]"
          >
            {/* Ambient drifting dust on intro curtain */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {AMBIENT_DOTS.slice(0, 12).map((d) => (
                <span
                  key={`intro-${d.id}`}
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
                  className="animate-float-slow absolute rounded-full bg-gold/45 blur-[1px]"
                />
              ))}
            </div>

            <motion.p
              initial={{ opacity: 0, letterSpacing: '0.55em' }}
              animate={{ opacity: 1, letterSpacing: '0.35em' }}
              transition={{ duration: 0.9 }}
              className="mb-6 text-[10px] uppercase text-gold/75"
            >
              A Film By
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <SO95Logo animated className="h-32 w-32 sm:h-40 sm:w-40" />
            </motion.div>

            <div className="mt-8 flex w-52 flex-col items-center gap-2.5">
              <div className="h-[1.5px] w-full overflow-hidden rounded-full bg-white/12">
                <motion.div
                  initial={{ width: '0%' }}
                  animate={{ width: `${loadPct}%` }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="h-full bg-gradient-to-r from-indigo-300 via-gold to-pink-300"
                />
              </div>
              <div className="flex w-full items-center justify-between text-[10px] font-medium tracking-[0.22em] text-zinc-500 uppercase tabular-nums">
                <span>Developing</span>
                <span className="text-gold/85">{loadPct}%</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIntroOpen(false)}
              className="mt-10 cursor-pointer text-[10px] uppercase tracking-[0.28em] text-zinc-600 transition-colors hover:text-gold"
            >
              Bỏ qua intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Scene Selector Dots (right edge) */}
      <nav
        aria-label="Chọn cảnh phim"
        className="fixed top-1/2 right-5 z-50 hidden -translate-y-1/2 flex-col gap-3 lg:flex"
      >
        {[
          { label: 'Mở đầu', href: '#hero' },
          { label: 'Phim', href: '#cinema' },
          { label: 'Câu chuyện', href: '#story' },
          { label: 'Thư viện', href: '#gallery' },
          { label: 'Lưu bút', href: '#guestbook' },
          { label: 'Credits', href: '#credits' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            title={item.label}
            aria-label={item.label}
            className="group flex items-center justify-end gap-2.5"
          >
            <span className="rounded bg-black/70 px-2 py-0.5 text-[10px] tracking-widest text-gold/90 uppercase opacity-0 backdrop-blur transition-opacity group-hover:opacity-100">
              {item.label}
            </span>
            <span className="h-2 w-2 rounded-full border border-gold/50 bg-transparent transition-all group-hover:scale-125 group-hover:bg-gold" />
          </a>
        ))}
      </nav>

      <SiteShell activePath="/wedding/">
        <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-[55]" />
        <div aria-hidden="true" className="vignette pointer-events-none fixed inset-0 z-[54]" />

        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[5] hidden md:block"
          style={{
            background: `radial-gradient(560px circle at ${pointer.x}% ${pointer.y}%, rgba(231,201,143,0.08), transparent 65%)`,
          }}
        />

        <motion.div
          style={{ scaleX }}
          className="fixed top-0 right-0 left-0 z-[65] h-[2px] origin-left bg-gradient-to-r from-indigo-400 via-pink-400 to-gold"
        />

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
              className="animate-float-slow absolute rounded-full bg-gradient-to-tr from-gold/70 via-pink-300/50 to-indigo-300/50 blur-[1px]"
            />
          ))}
        </div>

        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70]">
          {hearts.map((h) => (
            <span
              key={h.id}
              style={{ left: h.left, '--drift': h.drift } as React.CSSProperties}
              className="animate-heart-rise absolute bottom-0 text-pink-400 drop-shadow-[0_0_16px_rgba(236,72,153,0.85)]"
            >
              <Heart className="h-6 w-6 fill-pink-400" />
            </span>
          ))}
        </div>

        {/* Floating Cinema Soundtrack Mini-Player (bottom-left) */}
        <div className="fixed bottom-6 left-5 z-50 hidden items-center gap-2 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs text-zinc-200 backdrop-blur-xl sm:inline-flex">
          <button
            type="button"
            onClick={() => switchTrack(-1)}
            aria-label="Bản trước"
            className="cursor-pointer rounded-full p-1 text-zinc-400 transition-colors hover:text-gold"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? 'Tạm dừng nhạc' : 'Phát nhạc'}
            className="inline-flex cursor-pointer items-center gap-2 px-1"
          >
            {soundOn ? <Pause className="h-3.5 w-3.5 text-gold" /> : <Play className="h-3.5 w-3.5 text-zinc-300" />}
            <span className="min-w-[78px] text-left">
              <span className="block text-[11px] font-medium leading-tight text-white">
                {activeTrack.title}
              </span>
              <span className="block text-[9px] leading-tight text-zinc-400">
                {activeTrack.subtitle}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => switchTrack(1)}
            aria-label="Bản tiếp theo"
            className="cursor-pointer rounded-full p-1 text-zinc-400 transition-colors hover:text-gold"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Ultra-Cinematic Hero */}
        <section
          id="hero"
          ref={heroRef}
          className="relative z-10 flex min-h-[94vh] items-center justify-center overflow-hidden border-b border-border-subtle/70"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-20 h-14 bg-black/85" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 bg-gradient-to-t from-canvas via-black/75 to-transparent" />

          <motion.div style={{ y: heroImageY }} className="absolute inset-0">
            <CinemaImage
              src={heroPhoto.full}
              blurSrc={heroPhoto.blur}
              alt={heroPhoto.alt}
              priority
              onLoad={() => setHeroReady(true)}
              wrapperClassName="h-full w-full"
              className="animate-ken-burns h-full w-full object-cover object-center opacity-50"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/30 to-canvas" />
          </motion.div>

          <motion.div
            style={{ y: heroTextY, opacity: heroOpacity }}
            className="relative z-30 mx-auto max-w-5xl px-5 py-24 text-center"
          >
            <motion.div
              initial={{ opacity: 0, filter: 'blur(8px)', y: 14 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="mb-7 inline-flex items-center gap-2 rounded-full border border-gold/40 bg-black/45 px-4 py-1.5 text-[11px] font-medium tracking-[0.28em] text-gold uppercase backdrop-blur-md"
            >
              <Film className="h-3.5 w-3.5" />
              Original Love Story Film
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, filter: 'blur(14px)', y: 26 }}
              animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
              transition={{ duration: 1.15, delay: 0.35 }}
              className="mb-5 bg-gradient-to-r from-white via-gold to-pink-200 bg-clip-text font-serif text-5xl font-semibold tracking-tight text-transparent drop-shadow-[0_14px_48px_rgba(231,201,143,0.22)] sm:text-7xl lg:text-8xl"
            >
              Thái Sơn &amp; Khánh Trân
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.55 }}
              className="mx-auto mb-10 max-w-2xl font-serif text-lg italic leading-relaxed text-zinc-200 sm:text-2xl"
            >
              “Hạnh phúc của bạn cũng chính là hạnh phúc của tụi mình — cảm ơn vì đã đến và viết
              cùng tụi mình những thước phim đáng nhớ nhất.”
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.7 }}
              className="flex flex-wrap items-center justify-center gap-3.5"
            >
              <a
                href="#cinema"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-gold via-amber-200 to-pink-300 px-6 py-3 text-sm font-semibold text-zinc-950 shadow-[0_0_32px_rgba(231,201,143,0.35)] transition-transform hover:scale-[1.04]"
              >
                Xem bộ phim
                <ArrowDown className="h-4 w-4" />
              </a>

              <a
                href="#guestbook"
                className="inline-flex items-center gap-2 rounded-full border border-pink-300/40 bg-pink-500/15 px-5 py-3 text-sm font-medium text-pink-100 backdrop-blur-md transition-all hover:scale-[1.04] hover:border-pink-300/70 hover:bg-pink-500/25"
              >
                <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
                Gửi lời chúc
              </a>

              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-black/45 px-5 py-3 text-sm font-medium text-white backdrop-blur-md transition-all hover:border-gold/70 hover:text-gold"
              >
                {soundOn ? <Music className="h-4 w-4 animate-pulse text-gold" /> : <VolumeX className="h-4 w-4" />}
                {soundOn ? `Đang phát: ${activeTrack.title}` : 'Bật nhạc nền'}
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* Dual-Row Counter-Scrolling Cinema Filmstrip (fast thumb + LQIP blur-up!) */}
        <section aria-label="Cuộn phim kỷ niệm" className="relative z-10 space-y-4 overflow-hidden border-b border-border-subtle/70 bg-black/55 py-7">
          <div className="animate-marquee-left flex w-max gap-4">
            {[...REEL_TOP, ...REEL_TOP].map((photo, i) => (
              <CinemaImage
                key={`top-${photo.id}-${i}`}
                src={photo.thumb}
                blurSrc={photo.blur}
                alt={photo.alt}
                wrapperClassName="h-28 w-48 shrink-0 rounded-xl border border-white/10 opacity-85 hover:opacity-100 sm:h-32 sm:w-56"
                className="h-full w-full object-cover"
              />
            ))}
          </div>
          <div className="animate-marquee-right flex w-max gap-4">
            {[...REEL_BOTTOM, ...REEL_BOTTOM].map((photo, i) => (
              <CinemaImage
                key={`bot-${photo.id}-${i}`}
                src={photo.thumb}
                blurSrc={photo.blur}
                alt={photo.alt}
                wrapperClassName="h-28 w-48 shrink-0 rounded-xl border border-white/10 opacity-75 hover:opacity-100 sm:h-32 sm:w-56"
                className="h-full w-full object-cover"
              />
            ))}
          </div>
        </section>

        {/* Auto-Playing Widescreen 2.39:1 Showcase */}
        <section id="cinema" className="relative z-10 mx-auto max-w-6xl px-5 py-24">
          <div className="relative overflow-hidden rounded-[2rem] border border-gold/25 bg-surface shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
            <div className="relative aspect-[16/9] min-h-[340px] w-full overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide.photo.id}
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0"
                >
                  <CinemaImage
                    src={activeSlide.photo.full}
                    blurSrc={activeSlide.photo.blur}
                    alt={activeSlide.title}
                    priority
                    wrapperClassName="h-full w-full"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/35" />
                </motion.div>
              </AnimatePresence>

              <div className="absolute top-5 right-5 left-5 z-20 flex items-center justify-between">
                <span className="rounded-full border border-gold/35 bg-black/50 px-3.5 py-1 text-[11px] font-medium tracking-[0.22em] text-gold uppercase backdrop-blur-md">
                  {activeSlide.chapter} · 0{slideIdx + 1} / 0{SHOWCASE.length}
                </span>
                <button
                  type="button"
                  onClick={() => setAutoPlay((p) => !p)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-black/50 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md hover:border-gold/60"
                >
                  {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {autoPlay ? 'Tạm dừng' : 'Tự chạy'}
                </button>
              </div>

              <div className="absolute right-6 bottom-6 left-6 z-20 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSlide.title}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.55 }}
                    className="max-w-xl"
                  >
                    <h2 className="mb-1.5 font-serif text-3xl font-semibold text-white sm:text-5xl">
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
                    className="cursor-pointer rounded-full border border-white/25 bg-black/50 p-2.5 text-white backdrop-blur-md hover:bg-gold hover:text-black"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cảnh tiếp"
                    onClick={() => setSlideIdx((i) => (i + 1) % SHOWCASE.length)}
                    className="cursor-pointer rounded-full border border-white/25 bg-black/50 p-2.5 text-white backdrop-blur-md hover:bg-gold hover:text-black"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2 bg-black/70 px-6 py-3">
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
                    className="h-full bg-gradient-to-r from-gold via-pink-300 to-indigo-400"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Split-Screen Editorial Love Story Chapters */}
        <section id="story" className="relative z-10 mx-auto max-w-6xl space-y-24 px-5 pb-24">
          {EDITORIAL_SCENES.map((scene) => (
            <div
              key={scene.act}
              className={`grid items-center gap-10 md:grid-cols-2 ${scene.reverse ? 'md:[&>*:first-child]:order-2' : ''}`}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }}
                whileInView={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.85 }}
                className="group"
              >
                <TiltCard className="overflow-hidden rounded-[2rem] border border-white/10 bg-surface shadow-2xl">
                  <CinemaImage
                    src={scene.photo.full}
                    blurSrc={scene.photo.blur}
                    alt={scene.title}
                    wrapperClassName="aspect-[4/3] w-full"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </TiltCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.75, delay: 0.1 }}
                className="space-y-4"
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-gold">
                  {scene.act}
                </p>
                <h2 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-5xl">
                  {scene.title}
                </h2>
                <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">{scene.text}</p>
              </motion.div>
            </div>
          ))}
        </section>

        {/* Full-bleed Parallax Quote Interlude */}
        <section
          ref={interludeRef}
          className="relative z-10 mb-24 flex min-h-[420px] items-center justify-center overflow-hidden border-y border-border-subtle/70"
        >
          <motion.div style={{ y: interludeY }} className="absolute inset-0 h-[125%] w-full">
            <CinemaImage
              src={interludePhoto.full}
              blurSrc={interludePhoto.blur}
              alt={interludePhoto.alt}
              wrapperClassName="h-full w-full"
              className="h-full w-full object-cover opacity-35"
            />
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-canvas via-black/45 to-canvas" />
          <motion.blockquote
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.9 }}
            className="relative z-10 mx-auto max-w-3xl px-5 text-center"
          >
            <p className="font-serif text-3xl italic leading-snug text-white sm:text-5xl">
              “Hạnh phúc không phải là đích đến, mà là từng bước chân chúng ta cùng đi bên nhau.”
            </p>
            <footer className="mt-6 text-xs font-medium uppercase tracking-[0.3em] text-gold/90">
              Thái Sơn · Khánh Trân
            </footer>
          </motion.blockquote>
        </section>

        {/* Interactive Bento Gallery (crisp fast thumb + LQIP blur-up!) */}
        <section id="gallery" className="relative z-10 mx-auto max-w-6xl px-5 pb-24">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2 rounded-2xl border border-border-subtle bg-surface/85 p-1.5 backdrop-blur-xl">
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
                      active ? 'text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="wedding-active-tab"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-gold to-pink-200"
                      />
                    )}
                    <span className="relative z-10">{t.label}</span>
                  </button>
                )
              })}
            </div>
            <span className="text-xs font-medium text-zinc-400">{visible.length} khung hình</span>
          </div>

          <motion.div layout className="grid auto-rows-[235px] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {visible.map((photo, idx) => (
                <motion.button
                  layout
                  key={photo.id}
                  type="button"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.35 }}
                  onClick={() => setLightboxIndex(idx)}
                  className={`group relative cursor-pointer overflow-hidden rounded-3xl border border-border-subtle bg-surface text-left transition-colors hover:border-gold/50 ${
                    photo.span === 'wide' ? 'sm:col-span-2' : ''
                  } ${photo.span === 'tall' ? 'sm:row-span-2' : ''}`}
                >
                  <CinemaImage
                    src={photo.thumb}
                    blurSrc={photo.blur}
                    alt={photo.alt}
                    wrapperClassName="h-full w-full"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 items-center justify-between p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <span className="text-xs font-medium text-white">{photo.alt}</span>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-gold backdrop-blur-md">
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </motion.div>
        </section>

        {/* Secure Wedding Guestbook (Cloudflare Workers + D1 + Turnstile) */}
        <Guestbook />

        {/* Film End Credits */}
        <section id="credits" className="relative z-10 border-t border-border-subtle/70 bg-black/55 py-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.9 }}
            className="mx-auto max-w-2xl space-y-6 px-5"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.35em] text-gold/80">
              End Credits
            </p>
            <h2 className="font-serif text-4xl font-semibold text-white sm:text-5xl">
              Cảm ơn đã xem hết bộ phim
            </h2>
            <div className="mx-auto h-px w-24 bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
            <div className="grid gap-4 pt-2 text-xs tracking-widest text-zinc-400 uppercase sm:grid-cols-2">
              <div>
                <p className="text-zinc-500">Directed With Love</p>
                <p className="mt-1 font-serif text-lg normal-case tracking-normal text-white">
                  Thái Sơn &amp; Khánh Trân
                </p>
              </div>
              <div>
                <p className="text-zinc-500">Special Thanks</p>
                <p className="mt-1 font-serif text-lg normal-case tracking-normal text-white">
                  Gia đình hai bên &amp; Bạn bè
                </p>
              </div>
            </div>
            <div className="mt-8 flex flex-col items-center gap-3">
              <a href="https://isthaison.github.io/" aria-label="Mở isthaison.github.io">
                <SO95Logo className="h-24 w-24 transition-transform hover:scale-105" />
              </a>
              <span className="text-[10px] uppercase tracking-[0.28em] text-zinc-500">
                isthaison.github.io
              </span>
            </div>
            <button
              type="button"
              onClick={sendLove}
              className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-6 py-2.5 text-sm font-medium text-gold transition-all hover:bg-gold hover:text-black"
            >
              <Heart className="h-4 w-4 fill-current" />
              Gửi một lời chúc phúc ({likes})
            </button>
          </motion.div>
        </section>

        {/* Floating Heart Button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          whileHover={{ scale: 1.07 }}
          onClick={sendLove}
          aria-label="Thả tim chúc phúc"
          className="fixed right-5 bottom-6 z-50 inline-flex cursor-pointer items-center gap-2 rounded-full border border-pink-400/45 bg-black/75 px-4 py-2.5 text-xs font-semibold text-pink-200 shadow-[0_8px_32px_rgba(236,72,153,0.35)] backdrop-blur-xl"
        >
          <Heart className="h-4 w-4 fill-pink-400 text-pink-400" />
          <span>{likes}</span>
        </motion.button>

        {/* Cinema Lightbox (full WebP + instant LQIP blur-up + fast thumb strip!) */}
        <AnimatePresence>
          {lightboxIndex !== null && visible[lightboxIndex] && (
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-black/95 p-4 backdrop-blur-2xl"
              onClick={close}
            >
              <button
                type="button"
                aria-label="Đóng"
                onClick={close}
                className="absolute top-5 right-5 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-gold hover:text-black"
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
                className="absolute left-4 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-gold hover:text-black"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <motion.figure
                key={visible[lightboxIndex].id}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[76vh] max-w-[90vw] flex-col items-center gap-3"
              >
                <CinemaImage
                  src={visible[lightboxIndex].full}
                  blurSrc={visible[lightboxIndex].blur}
                  alt={visible[lightboxIndex].alt}
                  priority
                  wrapperClassName="max-h-[70vh] max-w-[90vw] rounded-2xl shadow-2xl"
                  className="max-h-[70vh] max-w-[90vw] rounded-2xl object-contain"
                />
                <figcaption className="text-xs font-medium tracking-widest text-gold/90 uppercase">
                  {visible[lightboxIndex].alt} · {lightboxIndex + 1} / {visible.length}
                </figcaption>
              </motion.figure>

              <div
                onClick={(e) => e.stopPropagation()}
                className="flex max-w-[90vw] gap-2 overflow-x-auto pb-1"
              >
                {visible.map((thumb, idx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className={`h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all ${
                      idx === lightboxIndex
                        ? 'scale-105 border-gold opacity-100'
                        : 'border-white/15 opacity-45 hover:opacity-80'
                    }`}
                  >
                    <img src={thumb.thumb} alt={thumb.alt} className="h-full w-full object-cover" />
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
                className="absolute right-4 cursor-pointer rounded-full border border-white/20 bg-white/10 p-2.5 text-white backdrop-blur hover:bg-gold hover:text-black"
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
