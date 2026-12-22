// A real QR code (it scans) for a person's contact, as one SVG path of its dark modules.
import qrcode from 'qrcode-generator'

export interface QrPath {
  /** Modules per side, the quiet zone not included. */
  size: number
  d: string
}

export function qrPath(text: string): QrPath {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const size = qr.getModuleCount()
  let d = ''
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`
    }
  }
  return { size, d }
}
