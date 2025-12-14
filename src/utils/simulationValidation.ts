// Simulation Validation - Stability, Torque, Reachability
import { Component } from '../types'
import { Vector3 } from 'three'

export interface ValidationResult {
  type: 'stability' | 'torque' | 'reachability' | 'balance'
  status: 'pass' | 'warning' | 'fail'
  message: string
  severity: number // 0-1, where 1 is critical
  recommendations: string[]
}

export interface StabilityAnalysis {
  centerOfMass: Vector3
  supportPolygon: Vector3[]
  isStable: boolean
  stabilityMargin: number
  tippingRisk: 'low' | 'medium' | 'high'
}

export interface TorqueAnalysis {
  jointId: string
  requiredTorque: number // N⋅m
  maxTorque: number // N⋅m
  utilization: number // 0-1
  isOverloaded: boolean
}

export interface ReachabilityAnalysis {
  endEffectorId: string
  reachableVolume: {
    min: Vector3
    max: Vector3
    center: Vector3
    radius: number
  }
  workspaceCoverage: number // 0-1
}

/**
 * Analyze robot stability
 */
export function analyzeStability(components: Component[]): StabilityAnalysis {
  // Calculate center of mass
  let totalMass = 0
  const weightedPosition = new Vector3(0, 0, 0)
  
  components.forEach(comp => {
    const mass = estimateComponentMass(comp)
    totalMass += mass
    weightedPosition.add(comp.position.clone().multiplyScalar(mass))
  })
  
  const centerOfMass = totalMass > 0 
    ? weightedPosition.divideScalar(totalMass)
    : new Vector3(0, 0, 0)
  
  // Find base components (components without parents or at ground level)
  const baseComponents = components.filter(c => 
    !c.parentId && c.position.y < 0.5
  )
  
  // Calculate support polygon (convex hull of base components)
  const supportPolygon = calculateSupportPolygon(baseComponents)
  
  // Check if center of mass projects into support polygon
  const comProjection = new Vector3(centerOfMass.x, 0, centerOfMass.z)
  const isStable = isPointInPolygon(comProjection, supportPolygon)
  
  // Calculate stability margin (distance from COM projection to polygon edge)
  const stabilityMargin = isStable 
    ? calculateDistanceToPolygonEdge(comProjection, supportPolygon)
    : 0
  
  // Determine tipping risk
  let tippingRisk: 'low' | 'medium' | 'high' = 'low'
  if (stabilityMargin < 0.1) {
    tippingRisk = 'high'
  } else if (stabilityMargin < 0.3) {
    tippingRisk = 'medium'
  }
  
  return {
    centerOfMass,
    supportPolygon,
    isStable,
    stabilityMargin,
    tippingRisk
  }
}

/**
 * Analyze torque requirements
 */
export function analyzeTorque(components: Component[]): TorqueAnalysis[] {
  const analyses: TorqueAnalysis[] = []
  const joints = components.filter(c => c.type === 'rotationalJoint')
  
  joints.forEach(joint => {
    // Find children connected to this joint
    const children = components.filter(c => c.parentId === joint.id)
    
    // Calculate total mass of children
    let childMass = 0
    let maxDistance = 0
    
    children.forEach(child => {
      const mass = estimateComponentMass(child)
      childMass += mass
      const distance = joint.position.distanceTo(child.position)
      maxDistance = Math.max(maxDistance, distance)
    })
    
    // Estimate required torque (simplified: mass * distance * gravity)
    const gravity = 9.81
    const requiredTorque = childMass * maxDistance * gravity * 0.1 // Simplified model
    
    // Assume motor torque (typical servo: 1-5 N⋅m)
    const maxTorque = 3.0 // N⋅m (typical servo motor)
    
    const utilization = requiredTorque / maxTorque
    const isOverloaded = utilization > 1.0
    
    analyses.push({
      jointId: joint.id,
      requiredTorque,
      maxTorque,
      utilization: Math.min(utilization, 1.0),
      isOverloaded
    })
  })
  
  return analyses
}

/**
 * Analyze reachability/workspace
 */
export function analyzeReachability(
  components: Component[],
  endEffectorId: string
): ReachabilityAnalysis | null {
  const endEffector = components.find(c => c.id === endEffectorId)
  if (!endEffector) return null
  
  // Find joint chain from base to end effector
  const jointChain: Component[] = []
  let current: Component | undefined = endEffector
  
  while (current) {
    if (current.type === 'rotationalJoint' || current.type === 'fixedJoint') {
      jointChain.unshift(current)
    }
    const parentId: string | undefined = current.parentId
    current = parentId ? components.find(c => c.id === parentId) : undefined
  }
  
  if (jointChain.length === 0) return null
  
  // Calculate link lengths
  const linkLengths: number[] = []
  for (let i = 0; i < jointChain.length; i++) {
    const start = jointChain[i].position
    const end = i < jointChain.length - 1 
      ? jointChain[i + 1].position
      : endEffector.position
    linkLengths.push(start.distanceTo(end))
  }
  
  // Calculate reachable volume (sphere approximation)
  const totalReach = linkLengths.reduce((sum, len) => sum + len, 0)
  const basePosition = jointChain[0].position
  
  const min = new Vector3(
    basePosition.x - totalReach,
    basePosition.y - totalReach,
    basePosition.z - totalReach
  )
  const max = new Vector3(
    basePosition.x + totalReach,
    basePosition.y + totalReach,
    basePosition.z + totalReach
  )
  const center = basePosition.clone()
  
  // Estimate workspace coverage (simplified)
  const workspaceCoverage = Math.min(1.0, totalReach / 5.0) // Normalize to reasonable range
  
  return {
    endEffectorId,
    reachableVolume: {
      min,
      max,
      center,
      radius: totalReach
    },
    workspaceCoverage
  }
}

/**
 * Comprehensive validation
 */
export function validateSimulation(components: Component[]): ValidationResult[] {
  const results: ValidationResult[] = []
  
  // Stability check
  const stability = analyzeStability(components)
  if (!stability.isStable) {
    results.push({
      type: 'stability',
      status: 'fail',
      message: `Robot is unstable. Center of mass projects outside support polygon.`,
      severity: 1.0,
      recommendations: [
        'Widen the base',
        'Lower the center of mass',
        'Add counterweights',
        'Reduce height of upper components'
      ]
    })
  } else if (stability.tippingRisk === 'high') {
    results.push({
      type: 'stability',
      status: 'warning',
      message: `Low stability margin (${stability.stabilityMargin.toFixed(2)}m). High tipping risk.`,
      severity: 0.7,
      recommendations: [
        'Increase base width',
        'Lower center of mass',
        'Add stabilizing components'
      ]
    })
  } else {
    results.push({
      type: 'stability',
      status: 'pass',
      message: `Robot is stable. Stability margin: ${stability.stabilityMargin.toFixed(2)}m`,
      severity: 0.0,
      recommendations: []
    })
  }
  
  // Torque check
  const torqueAnalyses = analyzeTorque(components)
  torqueAnalyses.forEach(analysis => {
    if (analysis.isOverloaded) {
      results.push({
        type: 'torque',
        status: 'fail',
        message: `Joint ${analysis.jointId.slice(0, 6)} is overloaded. Required: ${analysis.requiredTorque.toFixed(2)} N⋅m, Max: ${analysis.maxTorque.toFixed(2)} N⋅m`,
        severity: 0.9,
        recommendations: [
          'Use stronger motor',
          'Reduce load on joint',
          'Add gear reduction',
          'Redesign joint placement'
        ]
      })
    } else if (analysis.utilization > 0.8) {
      results.push({
        type: 'torque',
        status: 'warning',
        message: `Joint ${analysis.jointId.slice(0, 6)} torque utilization: ${(analysis.utilization * 100).toFixed(0)}%`,
        severity: 0.5,
        recommendations: [
          'Consider stronger motor',
          'Optimize joint placement'
        ]
      })
    }
  })
  
  // Balance check
  const balance = analyzeBalance(components)
  if (balance.imbalance > 0.3) {
    results.push({
      type: 'balance',
      status: 'warning',
      message: `Robot is imbalanced. Weight distribution: ${(balance.imbalance * 100).toFixed(0)}% offset`,
      severity: 0.6,
      recommendations: [
        'Add counterweights',
        'Redistribute components',
        'Widen base on heavy side'
      ]
    })
  }
  
  return results
}

function analyzeBalance(components: Component[]): { imbalance: number; centerOfMass: Vector3 } {
  const stability = analyzeStability(components)
  const baseCenter = calculateBaseCenter(components)
  
  const offset = stability.centerOfMass.clone().sub(baseCenter)
  const imbalance = Math.sqrt(offset.x * offset.x + offset.z * offset.z) / 2.0 // Normalize
  
  return {
    imbalance: Math.min(imbalance, 1.0),
    centerOfMass: stability.centerOfMass
  }
}

function estimateComponentMass(component: Component): number {
  // Simplified mass estimation based on volume
  const volume = component.dimensions
    ? component.dimensions.width * component.dimensions.height * component.dimensions.depth
    : component.scale.x * component.scale.y * component.scale.z
  
  // Density estimates (kg/m³)
  const densities: { [key: string]: number } = {
    block: 2700, // Aluminum
    beam: 2700,
    fixedJoint: 7800, // Steel
    rotationalJoint: 7800,
    motor: 5000 // Motor assembly
  }
  
  const density = densities[component.type] || 2700
  return volume * density * 0.001 // Convert to kg (assuming units are in meters)
}

function calculateSupportPolygon(components: Component[]): Vector3[] {
  if (components.length === 0) {
    return [
      new Vector3(-0.5, 0, -0.5),
      new Vector3(0.5, 0, -0.5),
      new Vector3(0.5, 0, 0.5),
      new Vector3(-0.5, 0, 0.5)
    ]
  }
  
  // Simple bounding box approach
  let minX = Infinity, maxX = -Infinity
  let minZ = Infinity, maxZ = -Infinity
  
  components.forEach(comp => {
    const size = comp.dimensions 
      ? Math.max(comp.dimensions.width, comp.dimensions.depth) / 2
      : Math.max(comp.scale.x, comp.scale.z) / 2
    
    minX = Math.min(minX, comp.position.x - size)
    maxX = Math.max(maxX, comp.position.x + size)
    minZ = Math.min(minZ, comp.position.z - size)
    maxZ = Math.max(maxZ, comp.position.z + size)
  })
  
  return [
    new Vector3(minX, 0, minZ),
    new Vector3(maxX, 0, minZ),
    new Vector3(maxX, 0, maxZ),
    new Vector3(minX, 0, maxZ)
  ]
}

function isPointInPolygon(point: Vector3, polygon: Vector3[]): boolean {
  // Ray casting algorithm
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, zi = polygon[i].z
    const xj = polygon[j].x, zj = polygon[j].z
    
    const intersect = ((zi > point.z) !== (zj > point.z)) &&
      (point.x < (xj - xi) * (point.z - zi) / (zj - zi) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

function calculateDistanceToPolygonEdge(point: Vector3, polygon: Vector3[]): number {
  let minDistance = Infinity
  
  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i]
    const p2 = polygon[(i + 1) % polygon.length]
    
    // Distance from point to line segment
    const A = point.x - p1.x
    const B = point.z - p1.z
    const C = p2.x - p1.x
    const D = p2.z - p1.z
    
    const dot = A * C + B * D
    const lenSq = C * C + D * D
    let param = -1
    
    if (lenSq !== 0) param = dot / lenSq
    
    let xx, zz
    
    if (param < 0) {
      xx = p1.x
      zz = p1.z
    } else if (param > 1) {
      xx = p2.x
      zz = p2.z
    } else {
      xx = p1.x + param * C
      zz = p1.z + param * D
    }
    
    const dx = point.x - xx
    const dz = point.z - zz
    const distance = Math.sqrt(dx * dx + dz * dz)
    minDistance = Math.min(minDistance, distance)
  }
  
  return minDistance
}

function calculateBaseCenter(components: Component[]): Vector3 {
  const baseComponents = components.filter(c => !c.parentId && c.position.y < 0.5)
  if (baseComponents.length === 0) return new Vector3(0, 0, 0)
  
  const center = new Vector3(0, 0, 0)
  baseComponents.forEach(c => center.add(c.position))
  return center.divideScalar(baseComponents.length)
}

