import { Vector3, Euler } from 'three'

export type ComponentType = 'block' | 'beam' | 'fixedJoint' | 'rotationalJoint' | 'motor'

export interface Component {
  id: string
  type: ComponentType
  position: Vector3
  rotation: Euler
  scale: Vector3
  parentId?: string
  childrenIds: string[]
  color?: string
  dimensions?: { width: number; height: number; depth: number }
  motorSpeed?: number
  jointAxis?: Vector3
  jointAngle?: number
}

export interface Project {
  name: string
  components: Component[]
  createdAt: number
  updatedAt: number
}

export interface SimulationState {
  isRunning: boolean
  isPaused: boolean
  time: number
}
