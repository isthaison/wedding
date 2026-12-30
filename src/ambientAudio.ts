// Gentle zero-dependency Web Audio romantic ambient pad
class AmbientCinemaAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private timer: number | null = null
  private chordIndex = 0
  private active = false

  // Warm dreamy major 7th / add9 progression (C, Am7, Fmaj7, G6)
  private chords = [
    [261.63, 329.63, 392.0, 493.88],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ]

  start() {
    if (this.active) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    if (!this.ctx) {
      this.ctx = new AudioCtx()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.001
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    this.active = true
    const now = this.ctx.currentTime
    this.master!.gain.cancelScheduledValues(now)
    this.master!.gain.linearRampToValueAtTime(0.055, now + 1.8)
    this.playChord()
    this.timer = window.setInterval(() => this.playChord(), 4800)
  }

  private playChord() {
    if (!this.ctx || !this.master || !this.active) return
    const now = this.ctx.currentTime
    const notes = this.chords[this.chordIndex % this.chords.length]
    this.chordIndex++

    for (const freq of notes) {
      const osc = this.ctx.createOscillator()
      const filter = this.ctx.createBiquadFilter()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      filter.type = 'lowpass'
      filter.frequency.value = 900
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.28, now + 1.6)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2)
      osc.connect(filter)
      filter.connect(gain)
      gain.connect(this.master)
      osc.start(now)
      osc.stop(now + 5.4)
    }
  }

  stop() {
    this.active = false
    if (this.timer !== null) {
      window.clearInterval(this.timer)
      this.timer = null
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime
      this.master.gain.cancelScheduledValues(now)
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.8)
    }
  }
}

export const ambientAudio = new AmbientCinemaAudio()
