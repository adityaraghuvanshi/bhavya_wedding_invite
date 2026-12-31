import { sweepName } from '../../animations/generatedKeyframes';
import { DISCO_BY_LEVEL, DISCO_LIGHTS, DISCO_SPARKS } from '../../animations/discoLights';

/**
 * Sangeet disco lights over the page artwork: coloured beams shining in from the top
 * corners and sweeping the dance floor, twinkling sparkles and a pulsing glow at the floor.
 * Purely decorative; the page's text sits above it with its own parchment halo, so it
 * stays legible. Rig and timings: animations/discoLights.js.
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

      {DISCO_LIGHTS.map((light) => (
        <div key={light.x} className="pk-disco__light" style={{ left: `${light.x}%`, top: `${light.y}%` }}>
          {light.beams.slice(0, level.beamsPerLight).map((beam) => (
            <span
              key={`${beam.color}-${beam.from}`}
              className="pk-disco__beam"
              style={{
                '--c': `var(--pk-color-disco-${beam.color})`,
                '--from': `${beam.from}deg`,
                '--to': `${beam.to}deg`,
                '--mid': `${(beam.from + beam.to) / 2}deg`,
                '--sweep': sweepName(beam.from, beam.to),
                '--dur': `${beam.dur}s`,
                '--delay': `${-beam.delay}s`,
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
