import { useState } from 'react'

// Tries each image in order. If none loads, the dark gradient shows instead.
export default function Photo({ srcs = [], alt = '', className = '', children }) {
  const list = srcs.filter(Boolean)
  const [i, setI] = useState(0)
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-charcoal to-slate-600 ${className}`}>
      {i < list.length && (
        <img
          key={list[i]}
          src={list[i]}
          alt={alt}
          loading="lazy"
          onError={() => setI(i + 1)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {children}
    </div>
  )
}