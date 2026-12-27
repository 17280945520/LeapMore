import { useCallback, useEffect, useState } from 'react';

const motionQuery = '(prefers-reduced-motion: reduce)';
type Phase = 'waiting' | 'revealing' | 'ready' | 'unavailable';

// Only the first viewport is gated. Later zooms, pans and live updates must
// leave the track visible, even if the provider needs a replacement image.
export function useTripMapReveal(enabled: boolean, illustrated: boolean) {
  const [phase, setPhase] = useState<Phase>(enabled ? 'waiting' : 'ready');
  const onFrame = useCallback((available: boolean) => {
    const reduce = matchMedia(motionQuery).matches;
    setPhase(current => {
      if (current === 'unavailable' && available) return 'ready';
      if (current !== 'waiting') return current;
      return !available ? 'unavailable' : reduce ? 'ready' : 'revealing';
    });
  }, []);
  const finish = useCallback(() => setPhase(current => current === 'revealing' ? 'ready' : current), []);
  useEffect(() => {
    if (phase === 'waiting') {
      if (illustrated) { onFrame(true); return; }
      // A stalled provider must not hide the only copy of an offline trip.
      // Show it statically, never start a drawing animation on a blank map.
      const timer = window.setTimeout(() => onFrame(false), 12_000);
      return () => clearTimeout(timer);
    }
    if (phase !== 'revealing') return;
    const media = matchMedia(motionQuery);
    if (media.matches) finish();
    media.addEventListener('change', finish);
    return () => media.removeEventListener('change', finish);
  }, [phase, illustrated, onFrame, finish]);

  const covered = phase === 'waiting' || phase === 'revealing';
  return { covered, phase, finish, onFrame: phase === 'waiting' || phase === 'unavailable' ? onFrame : undefined };
}

// Sweep across four columns in a few overlapping waves. A single cover works
// for both tiled maps and the single, already decoded MapKit / AMap snapshots.
export function TripMapCover({ rows, revealing, finish }: { rows: number; revealing: boolean; finish: () => void }) {
  return <div className="trip-map-cover" data-revealing={revealing || undefined} aria-hidden="true">
    {Array.from({ length: rows * 4 }, (_, index) => {
      const row = Math.floor(index / 4), column = index % 4;
      const wave = column + row % 2;
      return <i key={index} style={{ animationDelay: wave * 30 + 'ms' }} onAnimationEnd={wave === 4 ? finish : undefined} />;
    })}
  </div>;
}
