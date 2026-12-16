'use client'

import React, { useEffect, useRef, useState } from 'react'

export interface SafeImageProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string | null
  fallback: React.ReactNode
  onLoadError?: () => void
}

export function SafeImage({
  src,
  alt = '',
  fallback,
  onError,
  onLoadError,
  ...rest
}: SafeImageProps) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : ''
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)

  const isFailed = !normalizedSrc || failedSrc === normalizedSrc

  useEffect(() => {
    if (!normalizedSrc) return
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth === 0) {
      setFailedSrc(normalizedSrc)
      onLoadError?.()
    }
  }, [normalizedSrc, onLoadError])

  if (isFailed) {
    return <>{fallback}</>
  }

  return (
    <img
      ref={imgRef}
      src={normalizedSrc}
      alt={alt}
      onError={(e) => {
        setFailedSrc(normalizedSrc)
        onLoadError?.()
        onError?.(e)
      }}
      {...rest}
    />
  )
}
