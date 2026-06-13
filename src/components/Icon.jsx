// Thin wrapper around Material Symbols Outlined.
export default function Icon({ name, fill = false, className = '', style }) {
  return (
    <span className={`material-symbols-outlined${fill ? ' fill' : ''} ${className}`} style={style}>
      {name}
    </span>
  )
}
