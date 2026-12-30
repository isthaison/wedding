import { motion } from 'framer-motion'

interface SO95LogoProps {
  className?: string
  animated?: boolean
}

export function SO95Logo({ className = 'h-32 w-32', animated = false }: SO95LogoProps) {
  if (!animated) {
    return (
      <img
        src="/wedding/so95-logo.svg"
        alt="SO95"
        className={`select-none drop-shadow-[0_0_36px_rgba(231,201,143,0.28)] ${className}`}
      />
    )
  }

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      role="img"
      aria-label="SO95"
      className={`select-none drop-shadow-[0_0_40px_rgba(231,201,143,0.38)] ${className}`}
      initial="hidden"
      animate="visible"
    >
      <defs>
        <linearGradient id="so95-anim-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#e7c98f" />
          <stop offset="100%" stopColor="#f5c6d6" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke="url(#so95-anim-gold)"
        strokeWidth="8.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      >
        {/* S */}
        <motion.polyline
          points="43,14 10,14 10,29.5 43,29.5 43,45 10,45"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: { pathLength: 1, opacity: 1, transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] } },
          }}
        />
        {/* O */}
        <motion.rect
          x="57"
          y="14"
          width="33"
          height="31"
          rx="0"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: { pathLength: 1, opacity: 1, transition: { duration: 0.75, delay: 0.14, ease: [0.22, 1, 0.36, 1] } },
          }}
        />
        {/* 9 */}
        <motion.polyline
          points="43,72 10,72 10,55 43,55 43,86 10,86"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: { pathLength: 1, opacity: 1, transition: { duration: 0.75, delay: 0.28, ease: [0.22, 1, 0.36, 1] } },
          }}
        />
        {/* 5 */}
        <motion.polyline
          points="90,55 57,55 57,70.5 90,70.5 90,86 57,86"
          variants={{
            hidden: { pathLength: 0, opacity: 0 },
            visible: { pathLength: 1, opacity: 1, transition: { duration: 0.75, delay: 0.42, ease: [0.22, 1, 0.36, 1] } },
          }}
        />
      </g>
    </motion.svg>
  )
}
