// Shimmer placeholder block. Compose with width/height utility classes.
export default function Skeleton({ className = '', style }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} style={style} />
}
