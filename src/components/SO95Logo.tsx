interface SO95LogoProps {
  className?: string
}

export function SO95Logo({ className = 'h-32 w-32' }: SO95LogoProps) {
  return (
    <img
      src="/wedding/so95-logo.svg"
      alt="SO95"
      className={`select-none drop-shadow-[0_0_36px_rgba(231,201,143,0.28)] ${className}`}
    />
  )
}
