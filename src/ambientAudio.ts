// Rich zero-dependency Web Audio romantic soundtrack (3 original moods, 0 copyright)

export interface AmbientTrack {
  id: string
  title: string
  subtitle: string
  tempoMs: number
  filterCutoff: number
  chords: number[][]
  melody: number[][]
}

export const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    id: 'anh-nen',
    title: 'Ánh Nến',
    subtitle: 'Felt Piano & Warm Pad',
    tempoMs: 4600,
    filterCutoff: 1150,
    // Cmaj9 -> Am9 -> Fmaj9 -> G6
    chords: [
      [130.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ],
    melody: [
      [523.25, 659.25, 587.33, 493.88],
      [440.0, 523.25, 659.25, 587.33],
      [523.25, 587.33, 659.25, 783.99],
      [587.33, 493.88, 392.0, 493.88],
    ],
  },
  {
    id: 'hoang-hon',
    title: 'Hoàng Hôn',
    subtitle: 'Golden Arpeggio & Strings',
    tempoMs: 4400,
    filterCutoff: 1400,
    // Fmaj7 -> Dm9 -> Bbmaj7 -> Csus4/C
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 261.63, 329.63],
    ],
    melody: [
      [698.46, 659.25, 523.25, 440.0],
      [587.33, 523.25, 440.0, 523.25],
      [587.33, 659.25, 698.46, 587.33],
      [523.25, 587.33, 659.25, 523.25],
    ],
  },
  {
    id: 'binh-yen',
    title: 'Bình Yên',
    subtitle: 'Music Box & Soft Breeze',
    tempoMs: 4800,
    filterCutoff: 1650,
    // Gmaj7 -> Em9 -> Cmaj7 -> D6
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 293.66, 369.99],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 246.94, 293.66],
    ],
    melody: [
      [783.99, 739.99, 659.25, 587.33],
      [659.25, 587.33, 493.88, 587.33],
      [523.25, 659.25, 783.99, 739.99],
      [587.33, 493.88, 587.33, 739.99],
    ],
  },
]

class AmbientCinemaAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private barTimer: number | null = null
  private barIndex = 0
  private trackIndex = 0
  private active = false

  private ensureContext(): boolean {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return false
    if (!this.ctx) {
      this.ctx = new AudioCtx()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.0001
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return true
  }

  getTrackIndex(): number {
    return this.trackIndex
  }

  setTrack(index: number) {
    this.trackIndex = ((index % AMBIENT_TRACKS.length) + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length
    this.barIndex = 0
    if (this.active) {
      if (this.barTimer !== null) {
        window.clearInterval(this.barTimer)
        this.barTimer = null
      }
      this.playBar()
      const track = AMBIENT_TRACKS[this.trackIndex]
      this.barTimer = window.setInterval(() => this.playBar(), track.tempoMs)
    }
  }

  start(trackIndex?: number) {
    if (typeof trackIndex === 'number') {
      this.trackIndex =
        ((trackIndex % AMBIENT_TRACKS.length) + AMBIENT_TRACKS.length) % AMBIENT_TRACKS.length
    }
    if (!this.ensureContext()) return
    if (this.active) return

    this.active = true
    const now = this.ctx!.currentTime
    this.master!.gain.cancelScheduledValues(now)
    this.master!.gain.linearRampToValueAtTime(0.085, now + 1.4)

    this.playBar()
    const track = AMBIENT_TRACKS[this.trackIndex]
    this.barTimer = window.setInterval(() => this.playBar(), track.tempoMs)
  }

  private playPadNote(freq: number, startTime: number, duration: number, cutoff: number) {
    if (!this.ctx || !this.master) return
    const osc1 = this.ctx.createOscillator()
    const osc2 = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()

    osc1.type = 'sine'
    osc2.type = 'triangle'
    osc1.frequency.value = freq
    osc2.frequency.value = freq * 1.002 // gentle warm detune

    filter.type = 'lowpass'
    filter.frequency.value = cutoff

    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.exponentialRampToValueAtTime(0.18, startTime + 1.2)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc1.connect(filter)
    osc2.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)

    osc1.start(startTime)
    osc2.start(startTime)
    osc1.stop(startTime + duration + 0.15)
    osc2.stop(startTime + duration + 0.15)
  }

  private playMelodyNote(freq: number, startTime: number, isBox: boolean) {
    if (!this.ctx || !this.master) return
    const osc = this.ctx.createOscillator()
    const overtone = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()

    osc.type = isBox ? 'sine' : 'triangle'
    overtone.type = 'sine'
    osc.frequency.value = freq
    overtone.frequency.value = freq * 2

    const overGain = this.ctx.createGain()
    overGain.gain.value = isBox ? 0.25 : 0.12

    filter.type = 'lowpass'
    filter.frequency.value = isBox ? 2800 : 1800

    const decay = isBox ? 2.6 : 2.1
    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.linearRampToValueAtTime(isBox ? 0.2 : 0.24, startTime + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + decay)

    osc.connect(filter)
    overtone.connect(overGain)
    overGain.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)

    osc.start(startTime)
    overtone.start(startTime)
    osc.stop(startTime + decay + 0.1)
    overtone.stop(startTime + decay + 0.1)
  }

  private playBar() {
    if (!this.ctx || !this.master || !this.active) return
    const track = AMBIENT_TRACKS[this.trackIndex]
    const chord = track.chords[this.barIndex % track.chords.length]
    const phrase = track.melody[this.barIndex % track.melody.length]
    this.barIndex++

    const now = this.ctx.currentTime
    const durSec = track.tempoMs / 1000 + 0.9

    // Warm string/pad chord
    for (const freq of chord) {
      this.playPadNote(freq, now, durSec, track.filterCutoff)
    }

    // Soft staggered piano/music-box melody phrase
    const beatSec = (track.tempoMs / 1000) / phrase.length
    const isBox = track.id === 'binh-yen'
    phrase.forEach((freq, i) => {
      this.playMelodyNote(freq, now + i * beatSec + 0.12, isBox)
    })
  }

  stop() {
    this.active = false
    if (this.barTimer !== null) {
      window.clearInterval(this.barTimer)
      this.barTimer = null
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.65)
    }
  }
}

export const ambientAudio = new AmbientCinemaAudio()
