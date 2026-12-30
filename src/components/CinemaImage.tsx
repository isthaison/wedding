import { useEffect, useRef, useState } from 'react'

interface CinemaImageProps {
  src: string
  blurSrc?: string
  alt: string
  className?: string
  wrapperClassName?: string
  priority?: boolean
  onLoad?: () => void
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void
}

export function CinemaImage({
  src,
  blurSrc,
  alt,
  className = '',
  wrapperClassName = '',
  priority = false,
  onLoad,
  onClick,
}: CinemaImageProps) {
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)
  const imgRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    setErrored(false)
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true)
      onLoad?.()
    } else {
      setLoaded(false)
    }
  }, [src])

  const handleLoad = () => {
    setLoaded(true)
    onLoad?.()
  }

  return (
    <div className={`relative overflow-hidden bg-[#09090f] ${wrapperClassName}`}>
      {/* Instant LQIP blurred film-frame backdrop (zero spinner, pure cinema!) */}
      {blurSrc && !errored && (
        <img
          src={blurSrc}
          alt=""
          aria-hidden="true"
          decoding="sync"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-2xl"
          style={{
            opacity: loaded ? 0 : 1,
            transition: 'opacity 750ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      )}

      {/* Subtle sweeping champagne light sheen while developing */}
      {!loaded && !errored && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="animate-shimmer h-full w-full bg-gradient-to-r from-transparent via-gold/15 to-transparent" />
        </div>
      )}

      {errored ? (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0d0d14] text-[11px] uppercase tracking-widest text-zinc-600">
          Không thể tải ảnh
        </div>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={handleLoad}
          onError={() => setErrored(true)}
          onClick={onClick}
          style={{
            transition:
              'opacity 900ms cubic-bezier(0.22, 1, 0.36, 1), filter 950ms cubic-bezier(0.22, 1, 0.36, 1), transform 1000ms cubic-bezier(0.22, 1, 0.36, 1)',
            opacity: loaded ? 1 : 0,
            filter: loaded ? 'blur(0px)' : 'blur(16px)',
          }}
          className={className}
        />
      )}
    </div>
  )
}
