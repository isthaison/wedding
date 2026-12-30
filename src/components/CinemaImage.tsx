import { useEffect, useRef, useState } from 'react'

interface CinemaImageProps {
  src: string
  alt: string
  className?: string
  wrapperClassName?: string
  priority?: boolean
  onLoad?: () => void
  onClick?: (e: React.MouseEvent<HTMLImageElement>) => void
}

export function CinemaImage({
  src,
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
    <div className={`relative overflow-hidden bg-[#0c0c12] ${wrapperClassName}`}>
      {/* Darkroom shimmer skeleton while image develops */}
      {!loaded && !errored && (
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#101018] via-[#151522] to-[#0a0a10]"
        >
          <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-gold/12 to-transparent" />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="h-6 w-6 rounded-full border border-gold/30 border-t-gold/80 animate-spin" />
          </div>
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
            transition: 'opacity 850ms cubic-bezier(0.22, 1, 0.36, 1), filter 900ms cubic-bezier(0.22, 1, 0.36, 1), transform 950ms cubic-bezier(0.22, 1, 0.36, 1)',
            opacity: loaded ? 1 : 0,
            filter: loaded ? 'blur(0px)' : 'blur(14px)',
          }}
          className={className}
        />
      )}
    </div>
  )
}
