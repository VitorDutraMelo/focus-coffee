// Renders ambient loops off the main thread so the UI never stutters.
import { renderAmbient, type SoundId } from './synth';

self.onmessage = (e: MessageEvent<{ id: SoundId; sampleRate: number }>) => {
  const out = renderAmbient(e.data.id, e.data.sampleRate);
  (self as unknown as Worker).postMessage({ id: e.data.id, ...out }, [out.left.buffer, out.right.buffer]);
};
