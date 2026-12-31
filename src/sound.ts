// All audio starts from a user gesture. The score runs on the audio clock.
import type { Face } from './faces'
let ctx: AudioContext | undefined, bus: GainNode, wind: AudioBuffer
let timer: number | undefined,
  measure = 0
function tone(
  hz: number,
  end: number,
  life: number,
  volume: number,
  delay = 0,
  type: OscillatorType = 'sine',
  rise = 0.012,
) {
  if (!ctx) return
  const at = ctx.currentTime + delay,
    g = ctx.createGain(),
    o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(hz, at)
  o.frequency.exponentialRampToValueAtTime(end, at + life)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(volume, at + rise)
  g.gain.exponentialRampToValueAtTime(0.0001, at + life)
  o.connect(g).connect(bus)
  o.start(at)
  o.stop(at + life + 0.01)
}
function brush(hz: number, life: number, volume: number, delay = 0) {
  if (!ctx) return
  const at = ctx.currentTime + delay,
    noise = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain()
  noise.buffer = wind
  noise.loop = true
  f.type = 'bandpass'
  f.frequency.setValueAtTime(hz, at)
  f.frequency.exponentialRampToValueAtTime(hz * 0.42, at + life)
  g.gain.setValueAtTime(0, at)
  g.gain.linearRampToValueAtTime(volume, at + life * 0.12)
  g.gain.exponentialRampToValueAtTime(0.0001, at + life)
  noise.connect(f).connect(g).connect(bus)
  noise.start(at)
  noise.stop(at + life + 0.03)
}
function breathe() {
  const note = [146.83, 196, 164.81, 110, 130.81, 146.83, 98, 110][
    measure++ % 8
  ]
  brush(610, 9, 0.068)
  tone(note, note * 0.997, 7, 0.068, 0, 'sine', 1.1)
  tone(note * 1.5, note * 1.502, 6, 0.038, 0.45, 'sine', 0.75)
  tone(note * 3, note * 3, 2.6, 0.029, 1.5, 'triangle')
  tone(note * 4, note * 4.002, 2.8, 0.021, 2.65)
  if (measure % 3 === 1) tone(note * 2, note * 2, 3, 0.048, 3.3)
}
export function audio(enabled: boolean) {
  try {
    if (!enabled) {
      clearInterval(timer)
      timer = undefined
      if (ctx) void ctx.suspend()
      return
    }
    if (!ctx) {
      ctx = new AudioContext()
      bus = ctx.createGain()
      bus.gain.value = 0.52
      bus.connect(ctx.destination)
      wind = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = wind.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
    }
    if (ctx.state === 'suspended') void ctx.resume()
    if (!timer) {
      breathe()
      timer = window.setInterval(breathe, 5300)
    }
  } catch {
    /* Silent play on browsers without Web Audio. */
  }
}
export function tapSound() {
  if (timer) tone(475, 315, 0.13, 0.085, 0, 'triangle')
}
export function cue(phase: number, faces: (Face | undefined)[], fell: boolean) {
  if (!timer) return
  if (phase === 1) {
    tone(392, 392, 0.63, 0.15)
    tone(587, 587, 0.54, 0.13, 0.09)
  }
  if (phase === 2) {
    if (faces.some((f) => f?.effect === 'Pierce')) {
      brush(5100, 0.16, 0.42)
      tone(1440, 620, 0.23, 0.07)
    }
    if (faces.some((f) => f?.effect === 'Crush')) {
      tone(169, 50, 0.52, 0.52, 0.08, 'triangle')
      brush(670, 0.25, 0.62, 0.07)
    }
    if (faces.some((f) => f?.effect === 'Burn')) brush(2430, 0.67, 0.45, 0.12)
  }
  if (phase === 3) {
    tone(92, 32, 1.2, 0.56, 0, 'triangle')
    brush(230, 1.2, 0.82)
    if (fell)
      [294, 370, 440, 587].forEach((hz, i) => tone(hz, hz, 2, 0.17, i * 0.13))
  }
}
