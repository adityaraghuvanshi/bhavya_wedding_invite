import { DISCO_BALLS, DISCO_BY_LEVEL, DISCO_SPARKS } from '../../animations/discoLights';

/**
 * Sangeet disco lights over the page artwork: mirror balls hanging from the top corners
 * with turning facets, coloured beams sweeping the dance floor, twinkling reflections and
 * a pulsing glow at the floor. Purely decorative; the page's text sits above it with its
 * own parchment halo, so it stays legible. Rig and timings: animations/discoLights.js.
 */
export default function DiscoLights({ motionLevel = 'full' }) {
  const level = DISCO_BY_LEVEL[motionLevel] ?? DISCO_BY_LEVEL.full;

  return (
    <div aria-hidden="true" className="pk-disco" data-motion={motionLevel}>
      <div className="pk-disco__dim" />
      <div className="pk-disco__floor" />

      {DISCO_SPARKS.slice(0, level.sparks).map((s) => (
        <span
          key={`${s.x}-${s.y}`}
          className="pk-disco__spark"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            '--size': `${s.size}cqw`,
            '--c': `var(--pk-color-disco-spark-${s.color})`,
            '--dur': `${s.dur}s`,
            '--delay': `${s.delay}s`,
          }}
        />
      ))}

      {DISCO_BALLS.map((ball) => (
        <div key={ball.x} className="pk-disco__rig" style={{ left: `${ball.x}%`, '--drop': `${ball.drop}cqh` }}>
          <div className="pk-disco__beams">
            {ball.beams.slice(0, level.beamsPerBall).map((beam) => (
              <span
                key={`${beam.color}-${beam.from}`}
                className="pk-disco__beam"
                style={{
                  '--c': `var(--pk-color-disco-${beam.color})`,
                  '--from': `${beam.from}deg`,
                  '--to': `${beam.to}deg`,
                  '--mid': `${(beam.from + beam.to) / 2}deg`,
                  '--dur': `${beam.dur}s`,
                  '--delay': `${-beam.delay}s`,
                }}
              />
            ))}
          </div>
          <span className="pk-disco__string" />
          <span className="pk-disco__ball" />
        </div>
      ))}
    </div>
  );
}
