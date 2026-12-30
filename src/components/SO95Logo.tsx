interface SO95LogoProps {
  className?: string
}

export function SO95Logo({ className = 'h-44 w-44' }: SO95LogoProps) {
  return (
    <img
      src="/wedding/so95-logo.svg"
      alt="SO95 QR Code — https://isthaison.github.io/"
      className={`select-none rounded-2xl shadow-[0_0_48px_rgba(231,201,143,0.28)] ${className}`}
    />
  )
}
