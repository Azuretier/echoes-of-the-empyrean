import atlas from './atlas.json'
import bankUrl from './orchestra.ogg?url'

// The original bank also contains individual instrument samples. Only these
// sound effects and the two ambient loops are used in the public build.
export type Patch = 'foot' | 'cloth' | 'leaves' | 'splash' | 'swipe' | 'hit' | 'clash'
  | 'wing' | 'burst' | 'rise' | 'shards' | 'roar' | 'bird'

export async function loadBank(context: BaseAudioContext) {
  // Same-origin sample bank on the web. The portable build embeds a data URL.
  const response = await fetch(bankUrl)
  if (!response.ok) throw new Error('Effect bank '+response.status)
  return context.decodeAudioData(await response.arrayBuffer())
}

function gain(context: BaseAudioContext, out: AudioNode, value = 1) {
  const g = context.createGain()
  g.gain.value = value
  g.connect(out)
  return g
}

export function glide(param: AudioParam, value: number, time: number, seconds = .044) {
  // A target, unlike repeated cancelAndHold/ramp pairs, is smooth even when
  // the animation timestep changes. Only enqueue meaningful parameter changes.
  param.setTargetAtTime(value, time, seconds)
}

// Two decorrelated reflections with a short pre-delay, a scattering wall,
// and a diffuse tail. The loss of high frequencies increases with time.
function sanctuary(context: BaseAudioContext) {
  const rate = context.sampleRate
  const ir = context.createBuffer(2, Math.floor(rate * 2.65), rate)
  let seed = 191728
  function noise() {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return seed / 2147483648
  }
  for (let channel = 0; channel < 2; ++channel) {
    const c = ir.getChannelData(channel)
    const absorption = Math.exp(-4.4/rate), decay = Math.exp(-2.95/rate)
    let memory = 0, energy = 0, bright = .47, tail = 1
    for (let i = Math.floor(rate * .029); i < c.length; ++i) {
      const t = i / rate - .029
      memory += (noise() - memory) * (.15 + bright)
      c[i] = memory * tail * Math.min(1, t * 19)
      tail *= decay
      bright *= absorption
      energy += c[i]*c[i]
    }
    const scale = .93 / Math.sqrt(energy)
    for (let i = 0; i < c.length; ++i) c[i] *= scale
    for (const delay of [.023,.044,.065,.076,.109,.138]) {
      c[Math.floor(rate * (delay + .006 * noise()))] += (.17 - delay * .77) * Math.sign(noise())
    }
  }
  return ir
}

const sampleRate = 48000

/** One decoded mono bank backs the individual sounds and ambient loops. */
export class Desk {
  readonly master: GainNode
  readonly effects: GainNode
  readonly atmosphere: GainNode
  private readonly roundRobin = new Map<Patch, number>()
  private readonly loops: AudioBufferSourceNode[] = []
  private readonly hall: ConvolverNode

  constructor(readonly ctx: BaseAudioContext, private readonly bank: AudioBuffer) {
    this.master = gain(ctx, ctx.destination, 0)

    const ceiling = ctx.createDynamicsCompressor()
    ceiling.threshold.value = -9
    ceiling.knee.value = 6
    ceiling.ratio.value = 10
    ceiling.attack.value = .002
    ceiling.release.value = .18
    ceiling.connect(this.master)

    this.hall = ctx.createConvolver()
    this.hall.normalize = false
    this.hall.buffer = sanctuary(ctx)
    this.hall.connect(ceiling)
    const send = ctx.createBiquadFilter()
    send.type = 'highpass'
    send.frequency.value = 147
    send.Q.value = -.5
    send.channelCount = 1
    send.channelCountMode = 'explicit'
    send.connect(this.hall)

    this.effects = gain(ctx, ceiling)
    this.effects.connect(gain(ctx, send, .235))
    this.atmosphere = gain(ctx, this.effects, 0)
  }

  play(patch: Patch, at: number, volume: number, pitch: number, pan: number, gate: number) {
    if (volume <= .00001) return
    // Rotate through alternate takes on frequent sounds such as footsteps.
    const zones = atlas[patch]
    const take = this.roundRobin.get(patch) ?? 0
    this.roundRobin.set(patch, (take + 1) % zones.length)
    const [root, offset, samples, frequency] = zones[take]
    const attack = .002, release = .04
    const rate = frequency / sampleRate * 2 ** ((pitch - root) / 12)
    const length = Math.min(samples / (sampleRate * rate) - .003, gate + release)
    if (length < .008) return
    const source = this.ctx.createBufferSource()
    source.buffer = this.bank
    source.playbackRate.value = rate
    const g = this.ctx.createGain()
    source.connect(g)
    let place: StereoPannerNode | undefined
    if (Math.abs(pan) > .02) {
      place = this.ctx.createStereoPanner()
      place.pan.value = Math.max(-1, Math.min(1, pan))
      g.connect(place)
      place.connect(this.effects)
    } else g.connect(this.effects)
    const open = at + Math.min(.44 * length, attack)
    const close = at + length - Math.min(.46 * length, release)
    const end = at + length
    const a = g.gain
    a.setValueAtTime(0, at)
    a.linearRampToValueAtTime(volume, open)
    a.setValueAtTime(volume, close)
    a.linearRampToValueAtTime(volume*.27, close + (end-close)*.51)
    a.linearRampToValueAtTime(0, end)
    source.onended = () => {
      source.onended = null
      source.disconnect()
      g.disconnect()
      place?.disconnect()
    }
    source.start(at, offset / sampleRate)
    source.stop(end)
    return source
  }

  bed(patch: 'breeze'|'mist', pan: number, rate: number, offset: number) {
    const [,first,samples,frequency] = atlas[patch][0]
    const loop = this.ctx.createBufferSource()
    loop.buffer = this.bank
    loop.playbackRate.value = rate * frequency / sampleRate
    loop.loop = true
    loop.loopStart = first/sampleRate
    loop.loopEnd = (first+samples)/sampleRate
    const place = this.ctx.createStereoPanner()
    place.pan.value = pan
    loop.connect(place)
    const control = gain(this.ctx, this.atmosphere, 0)
    place.connect(control)
    loop.start(0, (first + samples*offset)/sampleRate)
    this.loops.push(loop)
    return control.gain
  }

  dispose() {
    for (const source of this.loops) {
      source.stop()
      source.disconnect()
    }
    this.loops.length = 0
    this.hall.disconnect()
    this.master.disconnect()
  }
}
