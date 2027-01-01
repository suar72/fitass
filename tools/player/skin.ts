import { Matrix4 } from 'three/src/math/Matrix4.js'
import { Quaternion } from 'three/src/math/Quaternion.js'
import { Vector3 } from 'three/src/math/Vector3.js'
import type { Asset, ClipHeader, RigHeader } from './asset'

/** Share of each form ("good" or a mistake) in the pose. They add up to 1. */
export type Weights = Record<string, number>

interface Joint {
  name: string
  /** Turning point for blends. Null for joints that blend as plain matrices. */
  pivot: Vector3 | null
  rest: Quaternion
  origin: Vector3
}

/** How far the rounding of a shoulder reaches, in rings of points, and how smooth the shape below it is. */
const STEPS = 16
/** slices of a forearm that lies on the floor */
const BINS = 30
const RINGS = 6
const PASSES = 10

interface Shoulder {
  upper: number
  chest: number
  at: Uint16Array
  from: Uint32Array
  near: Uint16Array
  first: Uint16Array
  index: Int32Array
  amount: Float32Array
  detail: Float32Array
  work: Float32Array
  other: Float32Array
  down: number
  /** how far each point stands out from its neighbours in the rest pose */
  calm: Float32Array
  fans?: number[][]
}

interface Path {
  samples: Float32Array
  keys: number
  bar: Float32Array | null
  parts: Float32Array | null
  rigid: Float32Array | null
}

const matrix = new Matrix4()
const qa = new Quaternion()
const qb = new Quaternion()
const va = new Vector3()
const vb = new Vector3()

function rotation(m: ArrayLike<number>, k: number, out: Quaternion) {
  matrix.set(m[k], m[k + 1], m[k + 2], 0, m[k + 4], m[k + 5], m[k + 6], 0, m[k + 8], m[k + 9], m[k + 10], 0, 0, 0, 0, 1)
  return out.setFromRotationMatrix(matrix).normalize()
}

function apply(m: ArrayLike<number>, k: number, p: Vector3, out: Vector3) {
  return out.set(
    m[k] * p.x + m[k + 1] * p.y + m[k + 2] * p.z + m[k + 3],
    m[k + 4] * p.x + m[k + 5] * p.y + m[k + 6] * p.z + m[k + 7],
    m[k + 8] * p.x + m[k + 9] * p.y + m[k + 10] * p.z + m[k + 11],
  )
}

/** Blend around the joint centre. A plain lerp of two rotations would shrink the limb. */
function blend(a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, t: number, pivot: Vector3, out: Float64Array, k: number) {
  if (t <= 0 || t >= 1) {
    const [from, at] = t <= 0 ? [a, i] : [b, j]
    for (let c = 0; c < 12; c++) out[k + c] = from[at + c]
    return
  }
  rotation(a, i, qa)
  rotation(b, j, qb)
  apply(a, i, pivot, va)
  apply(b, j, pivot, vb)
  qa.slerp(qb, t)
  va.lerp(vb, t).sub(vb.copy(pivot).applyQuaternion(qa))
  const e = matrix.makeRotationFromQuaternion(qa).elements
  for (let r = 0; r < 3; r++) {
    out[k + 4 * r] = e[r]
    out[k + 4 * r + 1] = e[4 + r]
    out[k + 4 * r + 2] = e[8 + r]
    out[k + 4 * r + 3] = va.getComponent(r)
  }
}

function makeJoint(name: string, rig: string, torso: boolean): Joint {
  const female = rig.endsWith('-female')
  const open = rig.includes('-palm-')
  const height = female ? 1.71 : 1.82
  const s = name.endsWith('L') ? -1 : 1
  const at = (x: number, y: number, z: number) => new Vector3(s * x, y, z).multiplyScalar(height)
  const joint: Joint = { name, pivot: null, rest: new Quaternion(), origin: new Vector3() }
  if (name.startsWith('upper')) joint.pivot = female ? at(0.081, 0.795, -0.039) : at(0.106, 0.782, -0.029)
  if (name.startsWith('fore')) joint.pivot = female ? at(0.132, 0.646, -0.035) : at(0.162, 0.641, -0.032)
  if (name.startsWith('grip')) {
    // Hands are sculpted in their own axes, so they turn about their own origin.
    const along = new Vector3(s * (open ? 0.38 : female ? 0.43 : 0.35), -1, open ? 0.12 : 0.1).normalize()
    const side = new Vector3().crossVectors(along, new Vector3(0, 0, open ? -1 : 1)).normalize()
    joint.rest.setFromRotationMatrix(new Matrix4().makeBasis(side, along, new Vector3().crossVectors(side, along)))
    joint.origin
      .copy(female ? at(0.184, 0.541, 0) : at(0.212, 0.52, -0.004))
      .add(new Vector3(0, 0.09, open ? 0 : 0.015).applyQuaternion(joint.rest))
    joint.pivot = new Vector3()
  }
  if (torso && (name === 'spine' || name === 'pelvis')) joint.origin.y = 0.6 * height
  return joint
}

/**
 * The body of one clip. `pose` moves the skin and the equipment to a frame.
 * It knows nothing about the scene, so it also runs in tests and workers.
 */
export class Skin {
  readonly frames: number
  /** Vertices of the seamless skin, three numbers each. */
  readonly points: Float32Array
  readonly normals: Float32Array
  /** For every drawn vertex, the vertex of the seamless skin below it. */
  readonly weld: Uint16Array
  /** Drawn triangles, with those of each muscle group together. */
  readonly indices: Uint16Array
  /** The same triangles on the seamless skin. */
  readonly triangles: Uint16Array
  /** Position of the bar, for clips with one bar. */
  readonly bar = new Vector3()
  /** Both ends of every moving part, six numbers each. */
  readonly ends: Float32Array
  /** Position and turn of every moving machine part, seven numbers each. */
  readonly places: Float32Array
  readonly propJoints: number[]

  private readonly depth: Float32Array
  private readonly timings = new Map<string, Float32Array>()
  private readonly paths = new Map<string, Path>()
  private readonly ramps = new Map<string, Float32Array>()
  private readonly joints: Joint[]
  private readonly now: Float64Array
  private readonly spans: Uint8Array
  private readonly bones: Uint8Array
  private readonly bind: Float32Array
  private readonly arm: Uint8Array
  private readonly rest: Float32Array
  private readonly real: Float64Array
  private readonly dual: Float64Array
  private readonly shoulders: Shoulder[] = []

  constructor(
    readonly clip: Asset<ClipHeader>,
    rig: Asset<RigHeader>,
  ) {
    const h = clip.header
    const names = rig.header.joints
    const n = names.length
    this.joints = names.map((name) => makeJoint(name, h.rig, names.includes('spine')))
    this.propJoints = (h.propJoints ?? []).map((name) => {
      const index = names.indexOf(name)
      if (index < 0) throw new Error(`Unknown joint "${name}"`)
      this.joints[index].pivot ??= new Vector3()
      return index
    })
    this.now = new Float64Array(n * 12)
    this.real = new Float64Array(n * 4)
    this.dual = new Float64Array(n * 4)

    this.depth = clip.floats('depth')
    this.frames = this.depth.length
    for (const [mode, key] of Object.entries(h.timings ?? {})) this.timings.set(mode, clip.floats(key))
    const moving = (h.parts ?? []).filter((p) => p.length === 4).length
    this.ends = new Float32Array(moving * 6)
    this.places = new Float32Array((h.rigid ?? []).length * 7)
    for (const [mode, key] of Object.entries(h.paths)) {
      const samples = clip.floats(key)
      const keys = samples.length / (12 * n)
      if (!Number.isInteger(keys) || keys < 2) throw new Error(`Damaged path "${key}"`)
      this.paths.set(mode, {
        samples,
        keys,
        bar: h.prop && !h.propJoints ? clip.floats(key + 'Bar') : null,
        parts: moving ? clip.floats(key + 'Parts') : null,
        rigid: h.rigid ? clip.floats(key + 'Rigid') : null,
      })
    }
    for (const mode of h.offsets ?? []) {
      // From no offset, over the steps in between, to the whole offset.
      const middle = clip.has(mode + 'Ramp') ? clip.floats(mode + 'Ramp') : new Float32Array()
      const end = clip.floats(mode)
      const ramp = new Float32Array(end.length + middle.length + end.length)
      ramp.set(middle, end.length)
      ramp.set(end, end.length + middle.length)
      this.ramps.set(mode, ramp)
    }

    this.spans = rig.array('spans', Uint8Array)
    this.bones = rig.array('bones', Uint8Array)
    this.bind = rig.floats('bind')
    this.weld = rig.array('weld', Uint16Array)
    this.points = new Float32Array(this.spans.length * 3)
    this.normals = new Float32Array(this.spans.length * 3)
    this.arm = new Uint8Array(this.spans.length)
    this.rest = new Float32Array(this.spans.length * 3)
    for (let i = 0, c = 0; i < this.spans.length; i++) {
      va.set(0, 0, 0)
      for (let j = 0; j < this.spans[i]; j++, c++) {
        const joint = this.joints[this.bones[c]]
        const w = this.bind[4 * c + 3]
        va.add(vb.fromArray(this.bind, 4 * c).applyQuaternion(joint.rest)).addScaledVector(joint.origin, w)
        if (this.spans[i] > 1 && w > 0 && /^(upper|fore)/.test(joint.name)) this.arm[i] = 1
      }
      if (this.arm[i]) { let a = 0, b = 0; for (let j = c - this.spans[i]; j < c; j++) if (this.bind[4 * j + 3] > 0) { const n = this.joints[this.bones[j]].name; if (/^upper/.test(n)) a = 1; else if (/^(chest|pelvis|head)/.test(n)) b = 1 } if (a && b) this.arm[i] = 2 }
      va.toArray(this.rest, 3 * i)
    }

    const source = rig.array('indices', Uint16Array)
    const faces = clip.array('faces', Uint16Array)
    const used = new Set(faces)
    const order: number[] = []
    for (let f = 0; f < source.length / 3; f++) if (!used.has(f)) order.push(f)
    order.push(...faces)
    this.indices = new Uint16Array(source.length)
    order.forEach((f, i) => this.indices.set(source.subarray(3 * f, 3 * f + 3), 3 * i))
    this.triangles = this.indices.map((i) => this.weld[i])
    for (const s of ['L', 'R']) this.shoulders.push(this.shoulder(names, s))
  }

  /** Forms this clip can show besides "good". */
  get modes() {
    const { paths, offsets, timings } = this.clip.header
    return [...new Set([...Object.keys(paths), ...(offsets ?? []), ...Object.keys(timings ?? {})])].filter((m) => m !== 'good')
  }

  /** A "tempo" mistake without its own timing is the good form at double speed. */
  get rushes() {
    return this.paths.has('tempo') && !this.timings.has('tempo')
  }

  pose(frame: number, weights: Weights = { good: 1 }) {
    const { joints, now, ends, places } = this
    const n = joints.length
    now.fill(0)
    ends.fill(0)
    places.fill(0)
    this.bar.set(0, 0, 0)
    let total = 0
    for (const [mode, weight] of Object.entries(weights)) {
      if (!(weight > 0)) continue
      const path = this.paths.get(mode) ?? this.paths.get('good')!
      const x = this.depthAt(mode, frame, weights) * (path.keys - 1)
      const key = Math.min(Math.floor(x), path.keys - 2)
      const t = x - key
      for (let i = 0; i < n; i++) {
        const a = 12 * (n * key + i)
        const b = a + 12 * n
        const k = 12 * i
        const pivot = joints[i].pivot
        if (pivot && total === 0) {
          blend(path.samples, a, path.samples, b, t, pivot, now, k)
        } else if (pivot) {
          blend(path.samples, a, path.samples, b, t, pivot, scratch, 0)
          blend(now, k, scratch, 0, weight / (total + weight), pivot, now, k)
        } else {
          for (let c = 0; c < 12; c++) {
            now[k + c] += weight * (path.samples[a + c] + t * (path.samples[b + c] - path.samples[a + c]))
          }
        }
      }
      total += weight
      if (path.bar) {
        va.fromArray(path.bar, 3 * key).lerp(vb.fromArray(path.bar, 3 * key + 3), t)
        this.bar.addScaledVector(va, weight)
      }
      if (path.parts) {
        const start = ends.length * key
        for (let c = 0; c < ends.length; c++) {
          const a = path.parts[start + c]
          ends[c] += weight * (a + t * (path.parts[start + ends.length + c] - a))
        }
      }
      if (path.rigid) {
        const start = places.length * key
        for (let c = 0; c < places.length; c++) {
          const a = path.rigid[start + c]
          places[c] += weight * (a + t * (path.rigid[start + places.length + c] - a))
        }
      }
      const ramp = this.ramps.get(mode)
      if (ramp) {
        const size = 12 * n
        const progress = weight * (ramp.length / size - 1)
        const step = Math.min(Math.floor(progress), ramp.length / size - 2)
        for (let c = 0; c < size; c++) {
          const a = ramp[step * size + c]
          now[c] += a + (progress - step) * (ramp[(step + 1) * size + c] - a)
        }
      }
    }
    this.turn()
    this.bend()
    for (const s of this.shoulders) this.round(s)
    this.shade()
  }

  /** Where a hand holds its dumbbell. */
  hold(joint: number, position: Vector3, turn: Quaternion) {
    const k = 12 * joint
    position.set(this.now[k + 3], this.now[k + 7], this.now[k + 11])
    rotation(this.now, k, turn)
  }

  private depthAt(mode: string, frame: number, weights: Weights) {
    const value = (this.timings.get(mode) ?? this.depth)[frame]
    // Lift the bar clear of the head before it changes sides.
    const amount = weights[this.clip.header.overheadSwitch ?? ''] ?? 0
    if (amount <= 0 || amount >= 1) return value
    const t = Math.min(1, Math.min(amount, 1 - amount) / 0.29)
    return value * (1 - t * t * (3 - 2 * t))
  }

  /**
   * Shares the turn of the hand out along the forearm. The clips leave the elbow end still and turn the middle by half, which wrings the muscle.
   * Here the forearm turns by a third at the elbow, half in the middle and fully at the wrist, as the two bones of a real one do.
   */
  private turn() {
    const { joints, now } = this
    for (const s of ['L', 'R']) {
      const at = [0, 1, 2].map((k) => joints.findIndex((j) => j.name === `fore${k}${s}`))
      if (at[0] < 0) continue
      const axis = va.set(s === 'L' ? -0.091 : 0.091, -0.221, 0.051).normalize().clone()
      const base = rotation(now, 12 * at[0], qa).clone()
      const turned = at.map((i) => {
        const q = qb.copy(base).conjugate().multiply(rotation(now, 12 * i, qa))
        const a = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w)
        return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a
      })
      const elbow = joints[at[0]].pivot!
      for (const k of [0, 1]) {
        const i = 12 * at[k]
        // about the length of the forearm, in the rest pose, with the elbow as the fixed point
        const spin = qa.setFromAxisAngle(axis, turned[2] * (k ? 0.5 : 0.35) - turned[k])
        const e = matrix.makeRotationFromQuaternion(spin).elements
        const p = vb.copy(elbow).applyQuaternion(spin)
        for (let r = 0; r < 3; r++) {
          const a = now[i + 4 * r], b = now[i + 4 * r + 1], c = now[i + 4 * r + 2]
          now[i + 4 * r + 3] += a * (elbow.x - p.x) + b * (elbow.y - p.y) + c * (elbow.z - p.z)
          for (let q = 0; q < 3; q++) now[i + 4 * r + q] = a * e[4 * q] + b * e[4 * q + 1] + c * e[4 * q + 2]
        }
      }
    }
  }

  /** An arm that turns about its own length takes the skin of the shoulder with it, but hardly the chest. `calm` holds the upper arm with 0 to all of that turn,
      in STEPS steps, and the skin between chest and arm uses more of it the more it belongs to the arm. Overhead the turn has no clear meaning, so it is left alone there. */
  private readonly calm: Record<number, Float32Array> = {}
  private unroll() {
    const { joints, real, dual } = this, chest = joints.findIndex((j) => j.name === 'chest')
    for (const s of ['L', 'R']) {
      const u = joints.findIndex((j) => j.name === `upper${s}`); if (u < 0 || chest < 0) continue
      const g = s === 'L' ? -1 : 1, axis = new Vector3(g * 0.102, -0.256, -0.005).normalize(), S = new Vector3(g * 0.193, 1.423, -0.053), T = (this.calm[u] ||= new Float32Array(8 * (STEPS + 1)))
      const R = new Quaternion().fromArray(real, 4 * u), D = new Quaternion().fromArray(dual, 4 * u), q = new Quaternion().fromArray(real, 4 * chest).conjugate().multiply(R)
      let a = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w); a = a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a
      const swing = Math.acos(Math.max(-1, Math.min(1, new Vector3().copy(axis).applyQuaternion(q).dot(axis)))), h = Math.min(1, Math.max(0, (1.9 - swing) / 0.8)), fade = h * h * (3 - 2 * h)
      for (let k = 0; k <= STEPS; k++) {
        const r = new Quaternion().setFromAxisAngle(axis, -a * fade * (1 - k / STEPS)), t = S.clone().sub(S.clone().applyQuaternion(r)), d = new Quaternion(t.x / 2, t.y / 2, t.z / 2, 0).multiply(r)
        const N = R.clone().multiply(r), A = R.clone().multiply(d), B = D.clone().multiply(r)
        N.toArray(T, 8 * k); T[8 * k + 4] = A.x + B.x; T[8 * k + 5] = A.y + B.y; T[8 * k + 6] = A.z + B.z; T[8 * k + 7] = A.w + B.w
      }
    }
  }

  private bend() {
    const { joints, now, real, dual, spans, bones, bind, arm, rest, points } = this
    for (let i = 0; i < joints.length; i++) {
      const k = 12 * i
      rotation(now, k, qa).multiply(qb.copy(joints[i].rest).conjugate())
      va.set(now[k + 3], now[k + 7], now[k + 11]).sub(vb.copy(joints[i].origin).applyQuaternion(qa))
      qa.toArray(real, 4 * i)
      qb.set(va.x / 2, va.y / 2, va.z / 2, 0).multiply(qa).toArray(dual, 4 * i)
    }
    this.unroll()
    const turn = [0, 0, 0, 0, 0, 0, 0, 0]
    for (let i = 0, c = 0; i < spans.length; i++) {
      const end = c + spans[i]
      let x = 0
      let y = 0
      let z = 0
      if (arm[i]) {
        // Dual quaternions keep the shoulder and elbow round.
        let rx = 0, ry = 0, rz = 0, rw = 0, dx = 0, dy = 0, dz = 0, dw = 0
        for (; c < end; c++) {
          let w = bind[4 * c + 3], real = this.real, dual = this.dual, b = 4 * bones[c], e = b
          const T = arm[i] === 2 ? this.calm[bones[c]] : undefined
          if (T) { const at = Math.min(0.9999, w) * STEPS, k = 8 * Math.floor(at), m = at - Math.floor(at); for (let j = 0; j < 8; j++) turn[j] = T[k + j] + m * (T[k + 8 + j] - T[k + j]); real = dual = turn as any; b = 0; e = 4 }
          if (rx * real[b] + ry * real[b + 1] + rz * real[b + 2] + rw * real[b + 3] < 0) w = -w
          rx += w * real[b]
          ry += w * real[b + 1]
          rz += w * real[b + 2]
          rw += w * real[b + 3]
          dx += w * dual[e]
          dy += w * dual[e + 1]
          dz += w * dual[e + 2]
          dw += w * dual[e + 3]
        }
        const length = Math.hypot(rx, ry, rz, rw) || 1
        qa.set(rx / length, ry / length, rz / length, rw / length)
        va.fromArray(rest, 3 * i).applyQuaternion(qa)
        qb.set(dx / length, dy / length, dz / length, dw / length).multiply(qa.conjugate())
        x = va.x + 2 * qb.x
        y = va.y + 2 * qb.y
        z = va.z + 2 * qb.z
      } else {
        for (; c < end; c++) {
          const k = 12 * bones[c]
          const bx = bind[4 * c]
          const by = bind[4 * c + 1]
          const bz = bind[4 * c + 2]
          const w = bind[4 * c + 3]
          x += now[k] * bx + now[k + 1] * by + now[k + 2] * bz + now[k + 3] * w
          y += now[k + 4] * bx + now[k + 5] * by + now[k + 6] * bz + now[k + 7] * w
          z += now[k + 8] * bx + now[k + 9] * by + now[k + 10] * bz + now[k + 11] * w
        }
      }
      points[3 * i] = x
      points[3 * i + 1] = y
      points[3 * i + 2] = z
    }
    this.lie()
  }

  /** A forearm that stands on its hand keeps its width down to the crease of the wrist in front, and runs straight into the heel of the hand behind. A plain bend pinches it in and pushes the heel out. */
  private nearby?: Map<number, number[]>
  private stand(at: number[], E: Vector3, W: Vector3, grip: number) {
    const { now, points: p, triangles } = this, k = 12 * grip, axis = (c: number) => new Vector3(now[k + c], now[k + 4 + c], now[k + 8 + c])
    const side = axis(0), front = axis(1), up = axis(2), d = E.clone().sub(W).normalize(), rise = d.dot(up), much = Math.max(0, Math.min(1, (rise - 0.6) / 0.25))
    if (much <= 0 || up.y < 0.9) return
    const la = d.dot(front) / rise, ls = d.dot(side) / rise, N = 9, R = 0.045, F = new Float32Array(N).fill(-1), K = new Float32Array(N).fill(1)
    // seen along the forearm: a to the front, s to the side, b up from the wrist
    const see = (i: number) => { va.fromArray(p, 3 * i).sub(W); const b = va.dot(up); return [va.dot(front) - b * la, va.dot(side) - b * ls, b] }
    for (const i of at) { const [a, s, b] = see(i); if (b < 0.05 || b > 0.085) continue; const x = Math.round(((s / R + 1) / 2) * (N - 1)); if (x < 0 || x >= N) continue; F[x] = Math.max(F[x], a); K[x] = Math.min(K[x], a) }
    const value = (T: Float32Array, s: number) => { const x = ((s / R + 1) / 2) * (N - 1), j = Math.floor(x); if (j < 0 || j >= N - 1 || Math.abs(T[j]) === 1 || Math.abs(T[j + 1]) === 1) return null; return T[j] + (x - j) * (T[j + 1] - T[j]) }
    const moved: number[] = [], to = (i: number, da: number) => { p[3 * i] += front.x * da; p[3 * i + 1] += front.y * da; p[3 * i + 2] += front.z * da }
    for (const i of at) {
      const [a, s, b] = see(i)
      if (b > 0.085 || b < -0.06 || a > 0.06) continue
      const f = value(F, s), g = value(K, s)
      if (b < 0.07 && a < 0.05) moved.push(i)
      if (f === null || g === null) continue
      const low = Math.max(0, Math.min(1, (0.07 - b) / 0.02)), mid = (f + g) / 2
      if (a < g) to(i, 0.9 * much * low * (g - a))
      else if (a > mid && a < f && b > -0.004) to(i, 0.9 * much * low * Math.min(1, (b + 0.004) / 0.01) * (f - a))
    }
    if (!this.nearby) this.nearby = new Map()
    const near = this.nearby
    if (moved.some((i) => !near.has(i))) { const sets = new Map<number, Set<number>>(); for (const i of moved) sets.set(i, new Set()); for (let t = 0; t < triangles.length; t += 3) for (let c = 0; c < 3; c++) { const s = sets.get(triangles[t + c]); if (s) { s.add(triangles[t + ((c + 1) % 3)]); s.add(triangles[t + ((c + 2) % 3)]) } } for (const [i, s] of sets) { s.delete(i); near.set(i, [...s]) } }
    for (let pass = 0; pass < 5; pass++) {
      const next = moved.map((i) => { const n = near.get(i)!; let x = 0, y = 0, z = 0; for (const j of n) { x += p[3 * j]; y += p[3 * j + 1]; z += p[3 * j + 2] } return n.length ? [x / n.length, y / n.length, z / n.length] : [p[3 * i], p[3 * i + 1], p[3 * i + 2]] })
      moved.forEach((i, m) => { for (let c = 0; c < 3; c++) p[3 * i + c] += 0.45 * much * (next[m][c] - p[3 * i + c]) })
    }
  }

  /** A forearm that lies on the floor, as in a plank: its underside rests along the floor from elbow to wrist. Without this the thin part before the wrist hung in the air and the elbow sank in. */
  private readonly lying: { at: number[]; fore: number; grip: number; elbow: Vector3; low: Float32Array; other: Float32Array }[] = []
  private lie() {
    const { now, points: p, joints } = this
    if (!this.clip.header.rig.includes('palm-flat')) return
    if (!this.lying.length) for (const s of ['L', 'R']) {
      const at: number[] = [], mine = joints.map((j) => j.name.endsWith(s) && /^(upper|fore|grip)/.test(j.name))
      for (let i = 0, c = 0; i < this.spans.length; i++) { let w = 0; for (let j = 0; j < this.spans[i]; j++, c++) if (mine[this.bones[c]]) w += this.bind[4 * c + 3]; if (w > 0.6) at.push(i) }
      this.lying.push({ at, fore: joints.findIndex((j) => j.name === 'fore0' + s), grip: joints.findIndex((j) => j.name === 'grip' + s), elbow: new Vector3(s === 'L' ? -0.295 : 0.295, 1.167, -0.058), low: new Float32Array(BINS), other: new Float32Array(BINS) })
    }
    const E = new Vector3(), W = new Vector3(), ss = (a: number, b: number, x: number) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
    for (const { at, fore, grip, elbow, low, other } of this.lying) {
      apply(now, 12 * fore, elbow, E)
      apply(now, 12 * grip, va.set(0, -0.055, -0.010), W)
      const much = 1 - ss(0.03, 0.06, Math.abs(E.y - W.y - 0.004)), floor = W.y - 0.047
      this.stand(at, E, W, grip)
      // a hand that stands on the floor is pressed flat where it would sink in
      if (now[12 * grip + 6] > 0.95) for (const i of at) { const h = p[3 * i + 1] - floor; if (h < 0.002 && h > -0.05) p[3 * i + 1] = floor + 0.002 + 0.1 * (h - 0.002) }
      if (much <= 0) continue
      const dx = W.x - E.x, dz = W.z - E.z, l = dx * dx + dz * dz, along = (i: number) => ((p[3 * i] - E.x) * dx + (p[3 * i + 2] - E.z) * dz) / l
      // how high the underside is, slice by slice
      low.fill(1)
      for (const i of at) { const k = Math.round(((along(i) + 0.15) / 1.45) * (BINS - 1)); if (k >= 0 && k < BINS) low[k] = Math.min(low[k], p[3 * i + 1] - floor) }
      for (let k = 0; k < BINS; k++) low[k] = low[k] > 0.2 ? 0 : Math.max(0, low[k])
      for (let pass = 0; pass < 3; pass++) { other.set(low); for (let k = 1; k < BINS - 1; k++) low[k] = (other[k - 1] + 2 * other[k] + other[k + 1]) / 4 }
      for (const i of at) {
        const t = along(i), x = Math.max(0, Math.min(BINS - 1.001, ((t + 0.15) / 1.45) * (BINS - 1))), k = Math.floor(x), h = p[3 * i + 1] - floor
        let y = h - (low[k] + (x - k) * (low[k + 1] - low[k])) * 0.8 * ss(0.1, 0.4, t) * (1 - ss(1.1, 1.25, t))
        if (y < 0.004) y = 0.004 + 0.1 * (y - 0.004)
        p[3 * i + 1] += much * (y - h)
      }
    }
  }

  /** The skin around one shoulder: its points, their neighbours, and the detail that lies on the smooth shape below. */
  private shoulder(names: string[], side: string): Shoulder {
    const { spans, bones, bind, rest, triangles } = this
    const upper = names.indexOf('upper' + side), n = spans.length
    const share = new Float32Array(n), near: Set<number>[] = Array.from({ length: n }, () => new Set())
    for (let i = 0, c = 0; i < n; i++) for (let j = 0; j < spans[i]; j++, c++) if (bones[c] === upper) share[i] += bind[4 * c + 3]
    for (let i = 0; i < triangles.length; i += 3) for (let k = 0; k < 3; k++) {
      const a = triangles[i + k], b = triangles[i + ((k + 1) % 3)]
      if (a !== b) { near[a].add(b); near[b].add(a) }
    }
    // from the edge of the arm's pull, some rings further into the chest and into the arm
    const mine = names.map((x) => x === 'upper' + side || !/^(upper|fore|grip|head)/.test(x))
    const pure = new Uint8Array(n).fill(1)
    for (let i = 0, c = 0; i < n; i++) for (let j = 0; j < spans[i]; j++, c++) if (!mine[bones[c]] && bind[4 * c + 3] > 0.3) pure[i] = 0
    let full = new Float32Array(n)
    for (let i = 0; i < n; i++) full[i] = share[i] > 0.02 && share[i] < 0.98 ? 1 : 0
    for (let ring = 0; ring < RINGS; ring++) {
      const next = full.slice()
      for (let i = 0; i < n; i++) if (pure[i]) for (const j of near[i]) next[i] = Math.max(next[i], full[j] - 1 / RINGS)
      full = next
    }
    const at: number[] = [], index = new Int32Array(n).fill(-1)
    for (let i = 0; i < n; i++) if (full[i] > 0 && near[i].size > 2) { index[i] = at.length; at.push(i) }
    const list: number[] = [], from = [0], first: number[] = []
    for (const i of at) { for (const j of near[i]) list.push(j); from.push(list.length); first.push([...near[i]][0]) }
    const out: Shoulder = {
      upper, chest: names.indexOf('chest'), at: Uint16Array.from(at), from: Uint32Array.from(from), near: Uint16Array.from(list), first: Uint16Array.from(first), index,
      amount: Float32Array.from(at, (i) => { const t = full[i]; return t * t * (3 - 2 * t) }), detail: new Float32Array(at.length * 3), work: new Float32Array(n * 3), other: new Float32Array(at.length * 3), down: side === 'L' ? -1 : 1,
      calm: Float32Array.from(at, (i) => { va.set(0, 0, 0); for (const j of near[i]) va.add(vb.fromArray(rest, 3 * j)); return va.multiplyScalar(1 / near[i].size).sub(vb.fromArray(rest, 3 * i)).length() }),
    }
    this.smooth(out, rest)
    for (let v = 0; v < at.length; v++) {
      this.frame(out, v)
      const i = 3 * at[v]
      vb.set(rest[i] - out.work[i], rest[i + 1] - out.work[i + 1], rest[i + 2] - out.work[i + 2])
      out.detail[3 * v] = vb.dot(fx); out.detail[3 * v + 1] = vb.dot(fy); out.detail[3 * v + 2] = vb.dot(fz)
    }
    return out
  }

  private smooth(s: Shoulder, p: Float32Array) {
    const { at, from, near, work, other } = s
    work.set(p)
    for (let pass = 0; pass < PASSES; pass++) {
      for (let v = 0; v < at.length; v++) {
        let x = 0, y = 0, z = 0
        const a = from[v], b = from[v + 1]
        for (let k = a; k < b; k++) { const j = 3 * near[k]; x += work[j]; y += work[j + 1]; z += work[j + 2] }
        const w = 1 / (b - a)
        other[3 * v] = x * w; other[3 * v + 1] = y * w; other[3 * v + 2] = z * w
      }
      for (let v = 0; v < at.length; v++) { const i = 3 * at[v]; work[i] = other[3 * v]; work[i + 1] = other[3 * v + 1]; work[i + 2] = other[3 * v + 2] }
    }
  }

  /** Which way the smooth skin faces at a point. */
  private frame(s: Shoulder, v: number) {
    const { work, from, near, at } = s, i = 3 * at[v]
    fz.set(0, 0, 0)
    fx.set(work[3 * s.first[v]] - work[i], work[3 * s.first[v] + 1] - work[i + 1], work[3 * s.first[v] + 2] - work[i + 2])
    // the ring of neighbours is not in order, so the triangles around the point are used
    const f = this.around(s, v)
    for (let k = 0; k < f.length; k += 2) {
      const b = 3 * f[k], c = 3 * f[k + 1]
      const ux = work[b] - work[i], uy = work[b + 1] - work[i + 1], uz = work[b + 2] - work[i + 2]
      const wx = work[c] - work[i], wy = work[c + 1] - work[i + 1], wz = work[c + 2] - work[i + 2]
      fz.x += uy * wz - uz * wy; fz.y += uz * wx - ux * wz; fz.z += ux * wy - uy * wx
    }
    fz.normalize()
    fx.addScaledVector(fz, -fx.dot(fz)).normalize()
    fy.crossVectors(fz, fx)
  }

  private around(s: Shoulder, v: number): number[] {
    if (!s.fans) {
      const fans: number[][] = Array.from({ length: s.at.length }, () => [])
      const t = this.triangles
      for (let i = 0; i < t.length; i += 3) for (let k = 0; k < 3; k++) { const u = s.index[t[i + k]]; if (u >= 0) fans[u].push(t[i + ((k + 1) % 3)], t[i + ((k + 2) % 3)]) }
      s.fans = fans
    }
    return s.fans[v]
  }

  /** With the arm overhead the skin of the shoulder folds in on itself. Here it is laid over a smooth shape again, more so the higher the arm. */
  private round(s: Shoulder) {
    const { now, points } = this
    // how far the arm is raised from hanging, seen from the chest
    va.set(s.down * 0.37, -0.93, 0).applyQuaternion(rotation(now, 12 * s.upper, qa)).applyQuaternion(rotation(now, 12 * s.chest, qb).conjugate())
    const t = Math.max(0, Math.min(1, (va.y + 0.1) / 0.6)), much = t * t * (3 - 2 * t)
    if (much <= 0) return
    this.smooth(s, points)
    for (let v = 0; v < s.at.length; v++) {
      this.frame(s, v)
      const i = 3 * s.at[v], d = 3 * v, w = much * s.amount[v]
      for (let c = 0; c < 3; c++) {
        const whole = s.work[i + c] + s.detail[d] * fx.getComponent(c) + s.detail[d + 1] * fy.getComponent(c) + s.detail[d + 2] * fz.getComponent(c)
        s.other[d + c] = points[i + c] + w * (whole - points[i + c])
      }
    }
    for (let v = 0; v < s.at.length; v++) for (let c = 0; c < 3; c++) points[3 * s.at[v] + c] = s.other[3 * v + c]
    // where the fold was deepest the detail stands up in small points: those are laid flat
    for (let pass = 0; pass < 3; pass++) for (let v = 0; v < s.at.length; v++) {
      const i = 3 * s.at[v], a = s.from[v], b = s.from[v + 1]
      let x = 0, y = 0, z = 0, long = 0
      for (let k = a; k < b; k++) { const j = 3 * s.near[k]; x += points[j]; y += points[j + 1]; z += points[j + 2] }
      x = x / (b - a) - points[i]; y = y / (b - a) - points[i + 1]; z = z / (b - a) - points[i + 2]
      long = Math.hypot(x, y, z)
      const w = much * s.amount[v] * Math.max(0, Math.min(1, (long - s.calm[v] * 1.3) / (long + 1e-9)))
      points[i] += w * x; points[i + 1] += w * y; points[i + 2] += w * z
    }
  }

  private shade() {
    const { points: p, normals: n, triangles } = this
    n.fill(0)
    for (let i = 0; i < triangles.length; i += 3) {
      const a = 3 * triangles[i]
      const b = 3 * triangles[i + 1]
      const c = 3 * triangles[i + 2]
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2]
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]
      const x = uy * vz - uz * vy
      const y = uz * vx - ux * vz
      const z = ux * vy - uy * vx
      for (const k of [a, b, c]) {
        n[k] += x
        n[k + 1] += y
        n[k + 2] += z
      }
    }
    for (let i = 0; i < n.length; i += 3) {
      const length = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1
      n[i] /= length
      n[i + 1] /= length
      n[i + 2] /= length
    }
  }
}

const scratch = new Float64Array(12)
const fx = new Vector3()
const fy = new Vector3()
const fz = new Vector3()
