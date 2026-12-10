import { useLayoutEffect, type ReactNode } from 'react'
import { BatteryFull, CellSignalFull, WifiHigh } from '@phosphor-icons/react'

const DEVICE_H = 872 // the frame around a 390 x 844 screen

/** An iPhone-sized frame for wide screens. On a phone the app fills the screen and the frame goes. */
export function Device({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    const fit = () => document.documentElement.style.setProperty('--fit', String(Math.min(1, (window.innerHeight - 48) / DEVICE_H)))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  return (
    <div className="device-slot">
      <div className="device">
        <div className="device__screen">
          <div className="status" aria-hidden="true">
            <span className="status__time">9:41</span>
            <span className="status__icons">
              <CellSignalFull size={17} weight="fill" />
              <WifiHigh size={17} weight="bold" />
              <BatteryFull size={24} weight="fill" />
            </span>
          </div>
          {children}
          <div className="device__home" aria-hidden="true" />
        </div>
        <div className="device__island" aria-hidden="true" />
      </div>
    </div>
  )
}
