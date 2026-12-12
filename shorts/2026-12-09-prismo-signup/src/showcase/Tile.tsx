interface TileProps {
  label: string
  /** URL of the rendered 3D icon. */
  icon: string
  className: string
}

/** A small glass tile with a rendered 3D icon and its label. */
export function Tile({ label, icon, className }: TileProps) {
  return (
    <div className={`tile ${className}`}>
      <img className="tile__icon" src={icon} alt="" width="72" height="72" decoding="async" draggable={false} />
      <span className="tile__label">{label}</span>
    </div>
  )
}
