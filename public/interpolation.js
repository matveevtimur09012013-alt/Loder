function interpolateAngle(from, to, amount) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * Math.max(0, Math.min(1, amount));
}

class SnapshotBuffer {
  constructor({ capacity = 6, teleportDistance = 8 } = {}) {
    this.capacity = capacity;
    this.teleportDistance = teleportDistance;
    this.samples = [];
    this.segment = null;
    this.revision = 0;
  }

  push(snapshot, timestamp, segment = '') {
    const previous = this.samples[this.samples.length - 1];
    const distance = previous && Number.isFinite(snapshot.x) && Number.isFinite(snapshot.z)
      ? Math.hypot(snapshot.x - previous.x, snapshot.z - previous.z)
      : 0;
    const reset = !previous || segment !== this.segment || distance > this.teleportDistance;
    if (reset) {
      this.samples = [];
      this.segment = segment;
      this.revision++;
    }
    this.samples.push({ ...snapshot, timestamp });
    if (this.samples.length > this.capacity) this.samples.shift();
    return reset;
  }

  sample(timestamp) {
    if (!this.samples.length) return null;
    if (timestamp <= this.samples[0].timestamp) return { ...this.samples[0] };
    const last = this.samples[this.samples.length - 1];
    if (timestamp >= last.timestamp) return { ...last };
    let right = 1;
    while (right < this.samples.length && this.samples[right].timestamp < timestamp) right++;
    const from = this.samples[right - 1];
    const to = this.samples[right];
    const amount = (timestamp - from.timestamp) / Math.max(1, to.timestamp - from.timestamp);
    const result = { ...to };
    for (const key of ['x', 'y', 'z', 'stairsZ']) {
      if (Number.isFinite(from[key]) && Number.isFinite(to[key])) result[key] = from[key] + (to[key] - from[key]) * amount;
    }
    if (Number.isFinite(from.yaw) && Number.isFinite(to.yaw)) result.yaw = interpolateAngle(from.yaw, to.yaw, amount);
    if (Number.isFinite(from.pitch) && Number.isFinite(to.pitch)) result.pitch = from.pitch + (to.pitch - from.pitch) * amount;
    if (Number.isFinite(from.stairsProgress) && Number.isFinite(to.stairsProgress)) {
      result.stairsProgress = from.stairsProgress + (to.stairsProgress - from.stairsProgress) * amount;
    }
    return result;
  }
}

module.exports = { interpolateAngle, SnapshotBuffer };
