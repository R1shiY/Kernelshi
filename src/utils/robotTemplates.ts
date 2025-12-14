// Robot Templates - Prebuilt robot configurations
import { Component } from '../types'
import { Vector3, Euler } from 'three'
import { createBlock, createBeam, createRotationalJoint, createMotor } from '../store'

export interface RobotTemplate {
  id: string
  name: string
  description: string
  category: 'arm' | 'rover' | 'gripper' | 'walker' | 'custom'
  components: Component[]
  thumbnail?: string
}

export const ROBOT_TEMPLATES: RobotTemplate[] = [
  {
    id: 'arm_3dof',
    name: '3-DOF Robotic Arm',
    description: 'A 3-degree-of-freedom robotic arm with base, shoulder, elbow, and wrist joints',
    category: 'arm',
    components: generateArm3DOF()
  },
  {
    id: 'arm_6dof',
    name: '6-DOF Robotic Arm',
    description: 'A 6-degree-of-freedom robotic arm for complex manipulation tasks',
    category: 'arm',
    components: generateArm6DOF()
  },
  {
    id: 'rover_4wd',
    name: '4-Wheel Drive Rover',
    description: 'A 4-wheel drive rover with independent motor control for each wheel',
    category: 'rover',
    components: generateRover4WD()
  },
  {
    id: 'gripper_2finger',
    name: '2-Finger Gripper',
    description: 'A simple 2-finger gripper for picking and placing objects',
    category: 'gripper',
    components: generateGripper2Finger()
  },
  {
    id: 'walker_quadruped',
    name: 'Quadruped Walker',
    description: 'A 4-legged walking robot with 2 joints per leg',
    category: 'walker',
    components: generateWalkerQuadruped()
  }
]

function generateArm3DOF(): Component[] {
  const components: Component[] = []
  
  // Base
  const base = createBlock(new Vector3(0, 0.5, 0))
  base.dimensions = { width: 1, height: 1, depth: 1 }
  components.push(base)
  
  // Shoulder joint
  const shoulder = createRotationalJoint(new Vector3(0, 1.5, 0))
  shoulder.parentId = base.id
  base.childrenIds.push(shoulder.id)
  components.push(shoulder)
  
  // Shoulder motor
  const shoulderMotor = createMotor(new Vector3(0, 1.5, 0))
  shoulderMotor.parentId = shoulder.id
  shoulderMotor.motorSpeed = 1.0
  shoulder.childrenIds.push(shoulderMotor.id)
  components.push(shoulderMotor)
  
  // Upper arm
  const upperArm = createBeam(new Vector3(0, 2.5, 0.75))
  upperArm.parentId = shoulder.id
  upperArm.dimensions = { width: 0.2, height: 0.2, depth: 1.5 }
  shoulder.childrenIds.push(upperArm.id)
  components.push(upperArm)
  
  // Elbow joint
  const elbow = createRotationalJoint(new Vector3(0, 3, 0))
  elbow.parentId = upperArm.id
  upperArm.childrenIds.push(elbow.id)
  components.push(elbow)
  
  // Elbow motor
  const elbowMotor = createMotor(new Vector3(0, 3, 0))
  elbowMotor.parentId = elbow.id
  elbowMotor.motorSpeed = 1.0
  elbow.childrenIds.push(elbowMotor.id)
  components.push(elbowMotor)
  
  // Forearm
  const forearm = createBeam(new Vector3(0, 3.5, 0.75))
  forearm.parentId = elbow.id
  forearm.dimensions = { width: 0.2, height: 0.2, depth: 1.5 }
  elbow.childrenIds.push(forearm.id)
  components.push(forearm)
  
  // Wrist joint
  const wrist = createRotationalJoint(new Vector3(0, 4, 0))
  wrist.parentId = forearm.id
  forearm.childrenIds.push(wrist.id)
  components.push(wrist)
  
  // Wrist motor
  const wristMotor = createMotor(new Vector3(0, 4, 0))
  wristMotor.parentId = wrist.id
  wristMotor.motorSpeed = 1.0
  wrist.childrenIds.push(wristMotor.id)
  components.push(wristMotor)
  
  return components
}

function generateArm6DOF(): Component[] {
  const components = generateArm3DOF()
  
  // Add 3 more DOF (wrist pitch, roll, yaw)
  const wrist = components.find(c => c.type === 'rotationalJoint' && c.position.y === 4)
  if (wrist) {
    // Wrist pitch
    const wristPitch = createRotationalJoint(new Vector3(0, 4.5, 0))
    wristPitch.parentId = wrist.id
    wrist.childrenIds.push(wristPitch.id)
    components.push(wristPitch)
    
    const wristPitchMotor = createMotor(new Vector3(0, 4.5, 0))
    wristPitchMotor.parentId = wristPitch.id
    wristPitchMotor.motorSpeed = 1.0
    wristPitch.childrenIds.push(wristPitchMotor.id)
    components.push(wristPitchMotor)
    
    // Wrist roll
    const wristRoll = createRotationalJoint(new Vector3(0, 5, 0))
    wristRoll.parentId = wristPitch.id
    wristRoll.rotation = new Euler(0, 0, Math.PI / 2)
    wristPitch.childrenIds.push(wristRoll.id)
    components.push(wristRoll)
    
    const wristRollMotor = createMotor(new Vector3(0, 5, 0))
    wristRollMotor.parentId = wristRoll.id
    wristRollMotor.motorSpeed = 1.0
    wristRoll.childrenIds.push(wristRollMotor.id)
    components.push(wristRollMotor)
    
    // End effector
    const endEffector = createBlock(new Vector3(0, 5.5, 0))
    endEffector.parentId = wristRoll.id
    endEffector.dimensions = { width: 0.3, height: 0.3, depth: 0.3 }
    wristRoll.childrenIds.push(endEffector.id)
    components.push(endEffector)
  }
  
  return components
}

function generateRover4WD(): Component[] {
  const components: Component[] = []
  
  // Base platform
  const base = createBlock(new Vector3(0, 0.3, 0))
  base.dimensions = { width: 1.5, height: 0.6, depth: 1 }
  components.push(base)
  
  // 4 wheels
  const wheelPositions = [
    { x: -0.75, y: 0, z: -0.5 },
    { x: 0.75, y: 0, z: -0.5 },
    { x: -0.75, y: 0, z: 0.5 },
    { x: 0.75, y: 0, z: 0.5 }
  ]
  
  wheelPositions.forEach((pos) => {
    // Wheel joint
    const wheelJoint = createRotationalJoint(new Vector3(pos.x, pos.y + 0.3, pos.z))
    wheelJoint.parentId = base.id
    base.childrenIds.push(wheelJoint.id)
    components.push(wheelJoint)
    
    // Wheel
    const wheel = createBlock(new Vector3(pos.x, pos.y - 0.1, pos.z))
    wheel.parentId = wheelJoint.id
    wheel.dimensions = { width: 0.4, height: 0.4, depth: 0.4 }
    wheel.scale = new Vector3(0.4, 0.4, 0.4)
    wheelJoint.childrenIds.push(wheel.id)
    components.push(wheel)
    
    // Motor
    const motor = createMotor(new Vector3(pos.x, pos.y + 0.3, pos.z))
    motor.parentId = wheelJoint.id
    motor.motorSpeed = 2.0
    wheelJoint.childrenIds.push(motor.id)
    components.push(motor)
  })
  
  return components
}

function generateGripper2Finger(): Component[] {
  const components: Component[] = []
  
  // Base
  const base = createBlock(new Vector3(0, 0.5, 0))
  base.dimensions = { width: 0.5, height: 1, depth: 0.5 }
  components.push(base)
  
  // Arm
  const arm = createBeam(new Vector3(0, 1.5, 0))
  arm.parentId = base.id
  arm.dimensions = { width: 0.2, height: 0.2, depth: 1 }
  base.childrenIds.push(arm.id)
  components.push(arm)
  
  // Wrist joint
  const wrist = createRotationalJoint(new Vector3(0, 2, 0))
  wrist.parentId = arm.id
  arm.childrenIds.push(wrist.id)
  components.push(wrist)
  
  // Wrist motor
  const wristMotor = createMotor(new Vector3(0, 2, 0))
  wristMotor.parentId = wrist.id
  wristMotor.motorSpeed = 1.5
  wrist.childrenIds.push(wristMotor.id)
  components.push(wristMotor)
  
  // Gripper base
  const gripperBase = createBlock(new Vector3(0, 2.2, 0))
  gripperBase.parentId = wrist.id
  gripperBase.dimensions = { width: 0.3, height: 0.3, depth: 0.3 }
  wrist.childrenIds.push(gripperBase.id)
  components.push(gripperBase)
  
  // Fingers
  const finger1 = createBlock(new Vector3(-0.2, 2.2, 0.2))
  finger1.parentId = gripperBase.id
  finger1.dimensions = { width: 0.1, height: 0.3, depth: 0.1 }
  gripperBase.childrenIds.push(finger1.id)
  components.push(finger1)
  
  const finger2 = createBlock(new Vector3(0.2, 2.2, 0.2))
  finger2.parentId = gripperBase.id
  finger2.dimensions = { width: 0.1, height: 0.3, depth: 0.1 }
  gripperBase.childrenIds.push(finger2.id)
  components.push(finger2)
  
  return components
}

function generateWalkerQuadruped(): Component[] {
  const components: Component[] = []
  
  // Body
  const body = createBlock(new Vector3(0, 1, 0))
  body.dimensions = { width: 1, height: 0.5, depth: 0.8 }
  components.push(body)
  
  // 4 legs
  const legPositions = [
    { x: -0.4, y: 0.5, z: -0.3 },
    { x: 0.4, y: 0.5, z: -0.3 },
    { x: -0.4, y: 0.5, z: 0.3 },
    { x: 0.4, y: 0.5, z: 0.3 }
  ]
  
  legPositions.forEach((pos) => {
    // Hip joint
    const hip = createRotationalJoint(new Vector3(pos.x, pos.y + 0.5, pos.z))
    hip.parentId = body.id
    body.childrenIds.push(hip.id)
    components.push(hip)
    
    // Hip motor
    const hipMotor = createMotor(new Vector3(pos.x, pos.y + 0.5, pos.z))
    hipMotor.parentId = hip.id
    hipMotor.motorSpeed = 1.0
    hip.childrenIds.push(hipMotor.id)
    components.push(hipMotor)
    
    // Thigh
    const thigh = createBeam(new Vector3(pos.x, pos.y + 0.2, pos.z))
    thigh.parentId = hip.id
    thigh.dimensions = { width: 0.15, height: 0.15, depth: 0.6 }
    hip.childrenIds.push(thigh.id)
    components.push(thigh)
    
    // Knee joint
    const knee = createRotationalJoint(new Vector3(pos.x, pos.y - 0.2, pos.z))
    knee.parentId = thigh.id
    thigh.childrenIds.push(knee.id)
    components.push(knee)
    
    // Knee motor
    const kneeMotor = createMotor(new Vector3(pos.x, pos.y - 0.2, pos.z))
    kneeMotor.parentId = knee.id
    kneeMotor.motorSpeed = 1.0
    knee.childrenIds.push(kneeMotor.id)
    components.push(kneeMotor)
    
    // Shank
    const shank = createBeam(new Vector3(pos.x, pos.y - 0.5, pos.z))
    shank.parentId = knee.id
    shank.dimensions = { width: 0.15, height: 0.15, depth: 0.5 }
    knee.childrenIds.push(shank.id)
    components.push(shank)
    
    // Foot
    const foot = createBlock(new Vector3(pos.x, pos.y - 0.8, pos.z))
    foot.parentId = shank.id
    foot.dimensions = { width: 0.2, height: 0.1, depth: 0.2 }
    shank.childrenIds.push(foot.id)
    components.push(foot)
  })
  
  return components
}

/**
 * Load a template by ID
 */
export function loadTemplate(templateId: string): Component[] | null {
  const template = ROBOT_TEMPLATES.find(t => t.id === templateId)
  return template ? template.components : null
}

/**
 * Get templates by category
 */
export function getTemplatesByCategory(category: RobotTemplate['category']): RobotTemplate[] {
  return ROBOT_TEMPLATES.filter(t => t.category === category)
}

