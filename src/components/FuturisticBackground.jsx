const particles = [
  { id: 1, x: 8, y: 12, size: 4, delay: 0, duration: 11 },
  { id: 2, x: 18, y: 76, size: 3, delay: 1.7, duration: 13 },
  { id: 3, x: 30, y: 28, size: 5, delay: 0.8, duration: 14 },
  { id: 4, x: 43, y: 62, size: 3, delay: 2.2, duration: 12 },
  { id: 5, x: 58, y: 18, size: 4, delay: 1.1, duration: 15 },
  { id: 6, x: 68, y: 82, size: 6, delay: 0.4, duration: 16 },
  { id: 7, x: 78, y: 36, size: 3, delay: 2.8, duration: 12 },
  { id: 8, x: 90, y: 68, size: 5, delay: 1.5, duration: 14 },
  { id: 9, x: 12, y: 48, size: 6, delay: 3.1, duration: 17 },
  { id: 10, x: 86, y: 10, size: 4, delay: 2.4, duration: 13 },
]

function FuturisticBackground() {
  return (
    <div className="background-system" aria-hidden="true">
      <div className="aurora-field" />
      <div className="neural-grid" />
      <div className="scanline" />
      <div className="particle-field">
        {particles.map((particle) => (
          <span
            key={particle.id}
            className="particle"
            style={{
              '--particle-x': `${particle.x}%`,
              '--particle-y': `${particle.y}%`,
              '--particle-size': `${particle.size}px`,
              '--particle-delay': `${particle.delay}s`,
              '--particle-duration': `${particle.duration}s`,
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default FuturisticBackground
