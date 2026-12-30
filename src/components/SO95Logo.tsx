interface SO95LogoProps {
  className?: string
  showFrame?: boolean
}

export function SO95Logo({ className = 'h-28 w-28', showFrame = true }: SO95LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label="SO95"
      className={className}
    >
      <defs>
        <linearGradient id="so95-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="52%" stopColor="#e7c98f" />
          <stop offset="100%" stopColor="#f9a8d4" />
        </linearGradient>
      </defs>

      {showFrame && (
        <rect
          x="6"
          y="6"
          width="108"
          height="108"
          rx="18"
          fill="#09090d"
          stroke="url(#so95-grad)"
          strokeWidth="2.5"
        />
      )}

      <line
        x1="24"
        y1="60"
        x2="96"
        y2="60"
        stroke="url(#so95-grad)"
        strokeOpacity="0.38"
        strokeWidth="1"
      />

      <text
        x="62"
        y="49"
        textAnchor="middle"
        fill="url(#so95-grad)"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="40"
        fontWeight="800"
        letterSpacing="4"
      >
        SO
      </text>
      <text
        x="63"
        y="94"
        textAnchor="middle"
        fill="url(#so95-grad)"
        fontFamily="Inter, system-ui, -apple-system, sans-serif"
        fontSize="40"
        fontWeight="800"
        letterSpacing="6"
      >
        95
      </text>
    </svg>
  )
}
