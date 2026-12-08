/**
 * Where the sun is, in solar time: noon is when the sun is due south.
 * The same formulas run in bake/houses.py, so the live model and the rendered stills agree.
 */

export type Season = 'winter' | 'spring' | 'summer'

/** How far the sun stands north or south of the equator at the turn of each season, in degrees. */
export const DECLINATION: Record<Season, number> = { winter: -23.44, spring: 0, summer: 23.44 }

export interface SunPosition {
  /** Angle above the horizon, in radians. Negative when the sun is down. */
  altitude: number
  /** Angle from due south, in radians, positive towards west. */
  azimuth: number
  /** Unit vector towards the sun in the page's axes: x east, y up, z south. */
  direction: [number, number, number]
}

export interface Daylight {
  sunrise: number
  sunset: number
  /** Height of the sun at noon, in degrees. */
  noonAltitude: number
}

const RADIANS = Math.PI / 180

export function sunPosition(hour: number, latitude: number, declination: number): SunPosition {
  const phi = latitude * RADIANS
  const delta = declination * RADIANS
  const hourAngle = 15 * (hour - 12) * RADIANS
  const altitude = Math.asin(
    Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(hourAngle),
  )
  const azimuth = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(phi) - Math.tan(delta) * Math.cos(phi),
  )
  return {
    altitude,
    azimuth,
    direction: [
      -Math.cos(altitude) * Math.sin(azimuth),
      Math.sin(altitude),
      Math.cos(altitude) * Math.cos(azimuth),
    ],
  }
}

export function daylight(latitude: number, declination: number): Daylight {
  const cosine = -Math.tan(latitude * RADIANS) * Math.tan(declination * RADIANS)
  const halfDay = Math.acos(Math.min(1, Math.max(-1, cosine))) / (15 * RADIANS)
  return {
    sunrise: 12 - halfDay,
    sunset: 12 + halfDay,
    noonAltitude: 90 - Math.abs(latitude - declination),
  }
}

/** 8.4 becomes "08:24". */
export function formatClock(hour: number): string {
  const minutes = Math.round(hour * 60)
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
  const mm = String(minutes % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

/** 9.25 becomes "9 h 15 min". */
export function formatSpan(hours: number): string {
  const minutes = Math.round(hours * 60)
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']

/** The compass point the sun stands over, from its angle measured from south towards west. */
export function compassPoint(azimuth: number): string {
  const bearing = (((180 + azimuth / RADIANS) % 360) + 360) % 360
  return COMPASS[Math.round(bearing / 45) % 8]
}
