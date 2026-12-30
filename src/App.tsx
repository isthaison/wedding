import { useState } from 'react'
import { ChevronLeft, ChevronRight, Heart, X } from 'lucide-react'
import { SiteShell } from './components/SiteShell'

interface Photo {
  src: string
  alt: string
  group: 'featured' | 'album' | 'moments'
}

const PHOTOS: Photo[] = [
  { src: '/wedding/123_6133.jpg', alt: 'Thái Sơn & Khánh Trân', group: 'featured' },
  { src: '/wedding/123_6433.jpg', alt: 'Khoảnh khắc yêu thương', group: 'featured' },
  { src: '/wedding/20240519122511_IMG_9785.JPG', alt: 'Thái Sơn & Khánh Trân', group: 'featured' },
  ...Array.from({ length: 10 }, (_, i) => ({
    src: `/wedding/tskt/ab25x35/album 25x35. (${i + 1}).jpg`,
    alt: `Album cưới trang ${i + 1}`,
    group: 'album' as const,
  })),
  { src: '/wedding/tskt/anhle/123_6093.jpg', alt: 'Ảnh kỷ niệm 1', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6200.jpg', alt: 'Ảnh kỷ niệm 2', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6212.jpg', alt: 'Ảnh kỷ niệm 3', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6238.jpg', alt: 'Ảnh kỷ niệm 4', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6241.jpg', alt: 'Ảnh kỷ niệm 5', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6260.jpg', alt: 'Ảnh kỷ niệm 6', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6261.jpg', alt: 'Ảnh kỷ niệm 7', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6266.jpg', alt: 'Ảnh kỷ niệm 8', group: 'moments' },
  { src: '/wedding/tskt/anhle/123_6439.jpg', alt: 'Ảnh kỷ niệm 9', group: 'moments' },
]

const TABS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'featured', label: 'Nổi bật' },
  { id: 'album', label: 'Album' },
  { id: 'moments', label: 'Khoảnh khắc' },
] as const

type TabId = (typeof TABS)[number]['id']

export function App() {
  const [tab, setTab] = useState<TabId>('all')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  const visible = tab === 'all' ? PHOTOS : PHOTOS.filter((p) => p.group === tab)

  const close = () => setLightboxIndex(null)
  const prev = () =>
    setLightboxIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length))
  const next = () => setLightboxIndex((i) => (i === null ? null : (i + 1) % visible.length))

  return (
    <SiteShell activePath="/wedding/">
      <section className="mx-auto max-w-4xl px-5 pt-16 pb-12 text-center">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-pink-400/30 bg-pink-400/10 px-3.5 py-1 text-xs font-medium text-pink-300">
          <Heart className="h-3.5 w-3.5" />
          Thái Sơn &amp; Khánh Trân
        </span>

        <h1 className="mb-4 bg-gradient-to-r from-indigo-300 via-pink-300 to-purple-300 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
          Tụi mình thật sự rất hạnh phúc
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          Hạnh phúc của bạn là hạnh phúc của tụi mình. Cảm ơn cha mẹ hai bên gia đình và tất cả bạn
          bè đã luôn yêu thương, ủng hộ và sẻ chia khoảnh khắc ý nghĩa này cùng tụi mình.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id)
                  setLightboxIndex(null)
                }}
                className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  tab === t.id
                    ? 'bg-brand text-white'
                    : 'border border-border-subtle bg-surface text-zinc-300 hover:border-brand/50 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-zinc-500">{visible.length} hình ảnh</span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((photo, idx) => (
            <button
              key={photo.src}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-border-subtle bg-surface text-left transition-all hover:-translate-y-1 hover:border-brand/60"
            >
              <div className="aspect-[4/3] overflow-hidden bg-canvas">
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="px-4 py-3 text-xs font-medium text-zinc-300">{photo.alt}</div>
            </button>
          ))}
        </div>
      </section>

      {lightboxIndex !== null && visible[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={close}
        >
          <button
            type="button"
            aria-label="Đóng"
            onClick={close}
            className="absolute top-5 right-5 cursor-pointer rounded-full border border-white/15 bg-surface/80 p-2 text-white hover:bg-brand"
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
            className="absolute left-4 cursor-pointer rounded-full border border-white/15 bg-surface/80 p-2 text-white hover:bg-brand"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <img
            src={visible[lightboxIndex].src}
            alt={visible[lightboxIndex].alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
          />

          <button
            type="button"
            aria-label="Ảnh tiếp theo"
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            className="absolute right-4 cursor-pointer rounded-full border border-white/15 bg-surface/80 p-2 text-white hover:bg-brand"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </SiteShell>
  )
}

export default App
