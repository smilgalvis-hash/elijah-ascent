/** An AudioParam that records its automation, so a test can read what was scheduled. */
class FakeParam {
  constructor(value) {
    this.value = value;
    this.automation = [];
  }

  setValueAtTime(value, time) { this.automation.push(["set", value, time]); return this; }
  linearRampToValueAtTime(value, time) { this.automation.push(["linear", value, time]); return this; }
  exponentialRampToValueAtTime(value, time) {
    if (!(value > 0)) throw new RangeError("exponential ramps need a positive value");
    this.automation.push(["exponential", value, time]);
    return this;
  }
  setTargetAtTime(value, time, constant) { this.automation.push(["target", value, time, constant]); return this; }
  cancelScheduledValues(time) { this.automation.push(["cancel", time]); return this; }

  /** The value the last automation event heads for. */
  get target() {
    const last = this.automation.findLast((event) => event[0] !== "cancel");
    return last ? last[1] : this.value;
  }
}

class FakeNode {
  constructor(context, kind) {
    this.context = context;
    this.kind = kind;
    this.outputs = [];
    context.nodes.push(this);
  }

  connect(node) {
    this.outputs.push(node);
    return node;
  }

  disconnect() {
    this.outputs = [];
  }
}

class FakeSource extends FakeNode {
  start(time = 0) {
    this.startTime = time;
    this.context.started.push(this);
  }

  stop(time = 0) {
    this.stopTime = time;
  }
}

/**
 * Stands in for the browser's AudioContext in `node --test`: builds the same graph and records every
 * source started, without making a sound.
 */
export class FakeAudioContext {
  constructor() {
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.state = "suspended";
    this.resumeCalls = 0;
    this.nodes = [];
    this.started = [];
    this.destination = new FakeNode(this, "destination");
  }

  resume() {
    this.resumeCalls += 1;
    this.state = "running";
    return Promise.resolve();
  }

  createGain() {
    const node = new FakeNode(this, "gain");
    node.gain = new FakeParam(1);
    return node;
  }

  createDelay() {
    const node = new FakeNode(this, "delay");
    node.delayTime = new FakeParam(0);
    return node;
  }

  createBiquadFilter() {
    const node = new FakeNode(this, "filter");
    node.type = "lowpass";
    node.frequency = new FakeParam(350);
    node.Q = new FakeParam(1);
    return node;
  }

  createOscillator() {
    const node = new FakeSource(this, "oscillator");
    node.type = "sine";
    node.frequency = new FakeParam(440);
    node.detune = new FakeParam(0);
    node.setPeriodicWave = (wave) => {
      node.type = "custom";
      node.periodicWave = wave;
    };
    return node;
  }

  createPeriodicWave(real, imag) {
    return { real, imag };
  }

  createBuffer(channels, length, sampleRate) {
    const data = new Float32Array(length);
    return { length, sampleRate, numberOfChannels: channels, getChannelData: () => data };
  }

  createBufferSource() {
    const node = new FakeSource(this, "buffer-source");
    node.buffer = null;
    node.loop = false;
    return node;
  }
}
