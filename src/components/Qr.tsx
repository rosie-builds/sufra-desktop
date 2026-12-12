import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export function QrImage({ value, size = 260, className }: { value: string; size?: number; className?: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      color: { dark: '#14201A', light: '#FFFFFF' },
      errorCorrectionLevel: 'M'
    })
      .then((d) => alive && setSrc(d))
      .catch(() => alive && setSrc(''))
    return () => {
      alive = false
    }
  }, [value, size])
  if (!src) return <div style={{ width: size, height: size, background: '#fff', borderRadius: 8 }} />
  return <img src={src} width={size} height={size} alt="QR" className={className} />
}

export function tableUrl(token: string) {
  return `${window.location.origin}/t/${token}`
}
