// Inverse Kinematics Solver for Robot Arms
import { Vector3 } from 'three'
import { Component } from '../types'

export interface IKJoint {
  component: Component
  axis: Vector3
  minAngle: number
  maxAngle: number
  linkLength: number
}

export interface IKSolution {
  angles: number[]
  success: boolean
  iterations: number
}

/**
 * Solve inverse kinematics for a chain of joints
 * Uses CCD (Cyclic Coordinate Descent) algorithm
 */
export function solveIK(
  joints: IKJoint[],
  targetPosition: Vector3,
  maxIterations: number = 50,
  tolerance: number = 0.01
): IKSolution {
  if (joints.length === 0) {
    return { angles: [], success: false, iterations: 0 }
  }

  const angles = new Array(joints.length).fill(0)
  let iterations = 0

  // Calculate base position (first joint position)
  const basePosition = joints[0].component.position.clone()
  
  for (let iter = 0; iter < maxIterations; iter++) {
    iterations = iter + 1
    
    // Forward kinematics to get current end effector position
    let currentPos = basePosition.clone()
    let currentRotation = 0
    
    for (let i = 0; i < joints.length; i++) {
      const joint = joints[i]
      currentRotation += angles[i]
      
      // Apply rotation and translation
      const direction = new Vector3(
        Math.cos(currentRotation),
        Math.sin(currentRotation),
        0
      ).multiplyScalar(joint.linkLength)
      
      currentPos.add(direction)
    }
    
    // Check if we're close enough
    const error = currentPos.distanceTo(targetPosition)
    if (error < tolerance) {
      return { angles: [...angles], success: true, iterations }
    }
    
    // CCD: Update each joint from end to base
    for (let i = joints.length - 1; i >= 0; i--) {
      const joint = joints[i]
      
      // Calculate current end effector position relative to this joint
      let jointPos = basePosition.clone()
      let jointRotation = 0
      
      for (let j = 0; j < i; j++) {
        jointRotation += angles[j]
        const dir = new Vector3(
          Math.cos(jointRotation),
          Math.sin(jointRotation),
          0
        ).multiplyScalar(joints[j].linkLength)
        jointPos.add(dir)
      }
      
      // Vector from joint to end effector
      const toEndEffector = currentPos.clone().sub(jointPos).normalize()
      
      // Vector from joint to target
      const toTarget = targetPosition.clone().sub(jointPos).normalize()
      
      // Calculate angle to rotate
      const dot = toEndEffector.dot(toTarget)
      const cross = toEndEffector.cross(toTarget)
      let deltaAngle = Math.acos(Math.max(-1, Math.min(1, dot)))
      
      if (cross.z < 0) deltaAngle = -deltaAngle
      
      // Update angle
      angles[i] += deltaAngle * 0.5 // Damping factor
      
      // Clamp to joint limits
      angles[i] = Math.max(joint.minAngle, Math.min(joint.maxAngle, angles[i]))
      
      // Recalculate end effector position
      currentPos = basePosition.clone()
      currentRotation = 0
      for (let j = 0; j <= i; j++) {
        currentRotation += angles[j]
        const dir = new Vector3(
          Math.cos(currentRotation),
          Math.sin(currentRotation),
          0
        ).multiplyScalar(joints[j].linkLength)
        currentPos.add(dir)
      }
      
      // Continue with remaining joints
      for (let j = i + 1; j < joints.length; j++) {
        currentRotation += angles[j]
        const dir = new Vector3(
          Math.cos(currentRotation),
          Math.sin(currentRotation),
          0
        ).multiplyScalar(joints[j].linkLength)
        currentPos.add(dir)
      }
    }
  }
  
  return { angles: [...angles], success: false, iterations }
}

/**
 * Find joint chain ending at a component
 */
export function findJointChain(
  components: Component[],
  endComponent: Component
): IKJoint[] {
  const chain: IKJoint[] = []
  let comp: Component | undefined = endComponent
  
  // Traverse up the hierarchy
  while (comp !== undefined) {
    // Type guard - comp is guaranteed to be defined here
    const currentComp: Component = comp
    if (currentComp.type === 'rotationalJoint' || currentComp.type === 'fixedJoint') {
      const parent = currentComp.parentId 
        ? components.find(c => c.id === currentComp.parentId)
        : null
      
      const linkLength = parent 
        ? comp.position.distanceTo(parent.position)
        : 1
      
      chain.unshift({
        component: comp,
        axis: comp.jointAxis || new Vector3(0, 1, 0),
        minAngle: -Math.PI,
        maxAngle: Math.PI,
        linkLength
      })
    }
    
    const nextParentId: string | undefined = comp.parentId
    comp = nextParentId ? components.find((c: Component) => c.id === nextParentId) : undefined
  }
  
  return chain
}