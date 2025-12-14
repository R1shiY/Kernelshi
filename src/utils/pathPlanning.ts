// Path Planning Utilities
import { Vector3 } from 'three'

export interface PathPoint {
  position: Vector3
  time: number
}

export interface Path {
  points: PathPoint[]
  duration: number
}

/**
 * Generate a straight-line path from point A to B
 */
export function generateStraightPath(
  start: Vector3,
  end: Vector3,
  duration: number = 2,
  steps: number = 20
): Path {
  const points: PathPoint[] = []
  
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const position = start.clone().lerp(end, t)
    points.push({
      position,
      time: t * duration
    })
  }
  
  return { points, duration }
}

/**
 * Generate a smooth bezier curve path
 */
export function generateBezierPath(
  start: Vector3,
  control1: Vector3,
  control2: Vector3,
  end: Vector3,
  duration: number = 2,
  steps: number = 20
): Path {
  const points: PathPoint[] = []
  
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const position = bezierPoint(start, control1, control2, end, t)
    points.push({
      position,
      time: t * duration
    })
  }
  
  return { points, duration }
}

function bezierPoint(
  p0: Vector3,
  p1: Vector3,
  p2: Vector3,
  p3: Vector3,
  t: number
): Vector3 {
  const u = 1 - t
  const tt = t * t
  const uu = u * u
  const uuu = uu * u
  const ttt = tt * t
  
  return p0.clone()
    .multiplyScalar(uuu)
    .add(p1.clone().multiplyScalar(3 * uu * t))
    .add(p2.clone().multiplyScalar(3 * u * tt))
    .add(p3.clone().multiplyScalar(ttt))
}

/**
 * Generate a circular path
 */
export function generateCircularPath(
  center: Vector3,
  radius: number,
  duration: number = 2,
  steps: number = 20
): Path {
  const points: PathPoint[] = []
  
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * Math.PI * 2
    const position = new Vector3(
      center.x + radius * Math.cos(angle),
      center.y,
      center.z + radius * Math.sin(angle)
    )
    points.push({
      position,
      time: (i / steps) * duration
    })
  }
  
  return { points, duration }
}

/**
 * Interpolate position along a path at a given time
 */
export function getPathPosition(path: Path, time: number): Vector3 | null {
  if (time < 0 || time > path.duration) {
    return null
  }
  
  // Find the two points to interpolate between
  for (let i = 0; i < path.points.length - 1; i++) {
    const p1 = path.points[i]
    const p2 = path.points[i + 1]
    
    if (time >= p1.time && time <= p2.time) {
      const t = (time - p1.time) / (p2.time - p1.time)
      return p1.position.clone().lerp(p2.position, t)
    }
  }
  
  return path.points[path.points.length - 1].position.clone()
}
