// Company logos for the dashboard's demo data, each drawn in its company's colours on a dark tile.
// Path data: Simple Icons 16.40.0 (CC0) for NVIDIA, Meta, Tesla, UPS and Mastercard; Font Awesome Free
// 7.3.1 (CC BY 4.0, https://fontawesome.com/license/free) for Amazon and Microsoft. Coca-Cola, BMW and AMD are
// the art exported from the design's Figma file (logos/); Skyline and Amstro (made-up companies in the design),
// Apple and Google are cut from its render.
// The logos are trademarks of their owners and appear only to illustrate the demo's market data.
import type { ReactElement } from 'react'
import amdArt from './logos/amd.svg'
import amstroArt from './logos/amstro.webp'
import appleArt from './logos/apple.webp'
import bmwArt from './logos/bmw.svg'
import cocaColaArt from './logos/cocacola.svg'
import googleArt from './logos/googl.webp'
import skylineArt from './logos/skyline.webp'

export type BrandId = 'nvidia' | 'meta' | 'tesla' | 'cocacola' | 'bmw' | 'ups' | 'amazon' | 'microsoft' | 'mastercard' | 'amd' | 'skyline' | 'apple' | 'google' | 'amstro'

const NVIDIA =
  'M8.948 8.798v-1.43a6.7 6.7 0 0 1 .424-.018c3.922-.124 6.493 3.374 6.493 3.374s-2.774 3.851-5.75 3.851c-.398 0-.787-.062-1.158-.185v-4.346c1.528.185 1.837.857 2.747 2.385l2.04-1.714s-1.492-1.952-4-1.952a6.016 6.016 0 0 0-.796.035m0-4.735v2.138l.424-.027c5.45-.185 9.01 4.47 9.01 4.47s-4.08 4.964-8.33 4.964c-.37 0-.733-.035-1.095-.097v1.325c.3.035.61.062.91.062 3.957 0 6.82-2.023 9.593-4.408.459.371 2.34 1.263 2.73 1.652-2.633 2.208-8.772 3.984-12.253 3.984-.335 0-.653-.018-.971-.053v1.864H24V4.063zm0 10.326v1.131c-3.657-.654-4.673-4.46-4.673-4.46s1.758-1.944 4.673-2.262v1.237H8.94c-1.528-.186-2.73 1.245-2.73 1.245s.68 2.412 2.739 3.11M2.456 10.9s2.164-3.197 6.5-3.533V6.201C4.153 6.59 0 10.653 0 10.653s2.35 6.802 8.948 7.42v-1.237c-4.84-.6-6.492-5.936-6.492-5.936z'
const META =
  'M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z'
const TESLA =
  'M12 5.362l2.475-3.026s4.245.09 8.471 2.054c-1.082 1.636-3.231 2.438-3.231 2.438-.146-1.439-1.154-1.79-4.354-1.79L12 24 8.619 5.034c-3.18 0-4.188.354-4.335 1.792 0 0-2.146-.795-3.229-2.43C5.28 2.431 9.525 2.34 9.525 2.34L12 5.362l-.004.002H12v-.002zm0-3.899c3.415-.03 7.326.528 11.328 2.28.535-.968.672-1.395.672-1.395C19.625.612 15.528.015 12 0 8.472.015 4.375.61 0 2.349c0 0 .195.525.672 1.396C4.674 1.989 8.585 1.435 12 1.46v.003z'
const UPS =
  'M11.668 14.544l-.028-5.226c.138-.055.387-.111.608-.111.995 0 1.41.774 1.41 2.682 0 1.853-.47 2.765-1.438 2.765-.22 0-.441-.055-.552-.11zM3.124 7.438c4.203-3.843 9.29-4.866 14.018-4.866 1.3 0 2.544.083 3.76.194h-.028v11.253c0 2.184-.774 3.926-2.295 5.171-1.355 1.134-5.447 2.959-6.581 3.456-1.161-.525-5.253-2.378-6.581-3.456-1.493-1.244-2.295-3.014-2.295-5.171V7.438zm12.664 2.599c.028.912.276 1.576 1.687 2.406.747.442 1.051.747 1.051 1.272 0 .581-.387.94-1.023.94-.553 0-1.189-.304-1.631-.691v1.576c.553.304 1.217.525 1.88.525 1.687 0 2.433-1.189 2.461-2.267.028-.995-.249-1.742-1.659-2.571-.608-.387-1.134-.636-1.106-1.244 0-.581.525-.802.995-.802.581 0 1.161.332 1.521.691V8.378c-.304-.221-.94-.581-1.88-.553-1.135.028-2.296.829-2.296 2.212zm-5.834 9.484h1.714l-.028-3.594c.166.028.415.083.774.083 1.908 0 2.986-1.687 2.986-4.175 0-2.461-1.106-4.009-3.152-4.009-.94 0-1.687.221-2.295.608v11.087zm-5.945-6.166c0 1.797.829 2.71 2.516 2.71 1.051 0 1.908-.249 2.571-.691V7.991H7.41v6.387c-.194.138-.47.221-.802.221-.774 0-.885-.719-.885-1.189V7.991H4.009v5.364zM22.12 2.295v11.723c0 2.516-.94 4.645-2.765 6.111-1.549 1.3-6.332 3.429-7.355 3.871-1.023-.442-5.806-2.571-7.355-3.843-1.797-1.465-2.765-3.594-2.765-6.111V2.295C4.756.747 8.074 0 12 0s7.244.747 10.12 2.295zm-.304.221c-2.71-1.465-6-2.184-9.788-2.184s-7.079.746-9.788 2.184v11.502c0 2.433.912 4.452 2.627 5.862 1.576 1.3 6.581 3.484 7.161 3.76.581-.249 5.585-2.433 7.161-3.733 1.714-1.41 2.627-3.429 2.627-5.862V2.516z'
// The shield's outer edge alone (from the same icon), to lay the gold under the brown.
const UPS_SHIELD =
  'M22.12 2.295v11.723c0 2.516-.94 4.645-2.765 6.111-1.549 1.3-6.332 3.429-7.355 3.871-1.023-.442-5.806-2.571-7.355-3.843-1.797-1.465-2.765-3.594-2.765-6.111V2.295C4.756.747 8.074 0 12 0s7.244.747 10.12 2.295z'
const MASTERCARD_LENS =
  'M12 6.174c-.096.075-.189.15-.28.231C10.156 7.764 9.169 9.765 9.169 12c0 2.236.987 4.236 2.551 5.595.09.08.185.158.28.232.096-.074.189-.152.28-.232 1.563-1.359 2.551-3.359 2.551-5.595 0-2.235-.987-4.236-2.551-5.595-.09-.08-.184-.156-.28-.231z'
const AMAZON_A =
  'M257.7 162.7c-48.7 1.8-169.5 15.5-169.5 117.5 0 109.5 138.3 114 183.5 43.2 6.5 10.2 35.4 37.5 45.3 46.8l56.8-56s-32.3-25.3-32.3-52.8l0-147.1C341.5 89 317 32 229.2 32 141.2 32 94.5 87 94.5 136.3l73.5 6.8c16.3-49.5 54.2-49.5 54.2-49.5 40.7-.1 35.5 29.8 35.5 69.1zm0 86.8c0 80-84.2 68-84.2 17.2 0-47.2 50.5-56.7 84.2-57.8l0 40.6z'
const AMAZON_SMILE =
  'M393.7 413c-7.7 10-70 67-174.5 67S34.7 408.5 10.2 379c-6.8-7.7 1-11.3 5.5-8.3 73.3 44.5 187.8 117.8 372.5 30.3 7.5-3.7 13.3 2 5.5 12zM433.5 415.2c-6.5 15.8-16 26.8-21.2 31-5.5 4.5-9.5 2.7-6.5-3.8s19.3-46.5 12.7-55c-6.5-8.3-37-4.3-48-3.2-10.8 1-13 2-14-.3-2.3-5.7 21.7-15.5 37.5-17.5 15.7-1.8 41-.8 46 5.7 3.7 5.1 0 27.1-6.5 43.1z'

/** Each mark's drawing and how much of its tile it fills, matched to the shot. */
const MARKS: Record<BrandId, { fill: number; svg: ReactElement }> = {
  nvidia: {
    fill: 0.72,
    svg: (
      <svg viewBox="0 3.4 24 17.2">
        <path d={NVIDIA} fill="#76b900" />
      </svg>
    ),
  },
  meta: {
    fill: 0.7,
    svg: (
      <svg viewBox="0 3.5 24 17">
        <path d={META} fill="#0081fb" />
      </svg>
    ),
  },
  tesla: {
    fill: 0.58,
    svg: (
      <svg viewBox="0 0 24 24">
        <path d={TESLA} fill="#e82127" />
      </svg>
    ),
  },
  // Coca-Cola and BMW are the Figma file's own logo art: 18 px in the design's 28 px tile.
  cocacola: {
    fill: 18 / 28,
    svg: <img src={cocaColaArt} alt="" width={18} height={18} decoding="async" draggable={false} />,
  },
  bmw: {
    fill: 18 / 28,
    svg: <img src={bmwArt} alt="" width={18} height={18} decoding="async" draggable={false} />,
  },
  amd: {
    fill: 14 / 28,
    svg: <img src={amdArt} alt="" width={14} height={15.5} decoding="async" draggable={false} />,
  },
  skyline: {
    fill: 18 / 28,
    svg: <img src={skylineArt} alt="" width={18} height={18} decoding="async" draggable={false} />,
  },
  google: {
    fill: 19 / 28,
    svg: <img src={googleArt} alt="" width={19} height={19} decoding="async" draggable={false} />,
  },
  amstro: {
    fill: 19 / 28,
    svg: <img src={amstroArt} alt="" width={19} height={19} decoding="async" draggable={false} />,
  },
  apple: {
    fill: 12 / 28,
    svg: <img src={appleArt} alt="" width={12} height={14.5} decoding="async" draggable={false} />,
  },
  ups: {
    fill: 0.66,
    svg: (
      <svg viewBox="2 0 20 24">
        <path d={UPS_SHIELD} fill="#ffb500" />
        <path d={UPS} fill="#4a2a1a" />
      </svg>
    ),
  },
  amazon: {
    fill: 0.62,
    svg: (
      <svg viewBox="0 32 448 448">
        <path d={AMAZON_A} fill="#f2f2f3" />
        <path d={AMAZON_SMILE} fill="#ff9900" />
      </svg>
    ),
  },
  microsoft: {
    fill: 0.62,
    svg: (
      <svg viewBox="0 32 448 448">
        <path d="M0 32h214.6v214.6H0z" fill="#f25022" />
        <path d="M233.4 32H448v214.6H233.4z" fill="#7fba00" />
        <path d="M0 265.4h214.6V480H0z" fill="#00a4ef" />
        <path d="M233.4 265.4H448V480H233.4z" fill="#ffb900" />
      </svg>
    ),
  },
  mastercard: {
    fill: 0.74,
    svg: (
      <svg viewBox="0 4.5 24 15">
        <circle cx="7.416" cy="12" r="7.416" fill="#eb001b" />
        <circle cx="16.584" cy="12" r="7.416" fill="#f79e1b" />
        <path d={MASTERCARD_LENS} fill="#ff5f00" />
      </svg>
    ),
  },
}

interface BrandMarkProps {
  brand: BrandId | null
  /** Shown as a monogram when there is no logo. */
  symbol: string
  /** The tile's size in px. */
  size: number
}

/** A company's logo on the dark rounded tile the shot uses. Decorative: the name is always beside it. */
export function BrandMark({ brand, symbol, size }: BrandMarkProps) {
  const mark = brand ? MARKS[brand] : null
  return (
    <span className="brand" style={{ width: size, height: size }} aria-hidden="true">
      {mark ? (
        <span className="brand__art" style={{ width: `${mark.fill * 100}%` }}>
          {mark.svg}
        </span>
      ) : (
        <span className="brand__monogram">{symbol.slice(0, 2)}</span>
      )}
    </span>
  )
}
