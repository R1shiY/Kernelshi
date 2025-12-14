// Path Follower - Animates components along paths
import { useFrame } from '@react-three/fiber'
import { useStore } from '../store'
import { getPathPosition, Path } from '../utils/pathPlanning'
import { useRef } from 'react'
import { Vector3 } from 'three'

export function PathFollower() {
  const pathPlanning = useStore((state) => state.pathPlanning)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const updateComponent = useStore((state) => state.updateComponent)
  const components = useStore((state) => state.components)
  const startTimeRef = useRef<number | null>(null)

  useFrame((state) => {
    if (!pathPlanning.active || !pathPlanning.path || !selectedComponentId) {
      startTimeRef.current = null
      return
    }

    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime
    }

    const elapsed = state.clock.elapsedTime - startTimeRef.current
    const component = components.find(c => c.id === selectedComponentId)
    
    if (!component) return

    // Find current position on path
    const pathPoints = pathPlanning.path.map((p: any) => {
      // Handle both Vector3 and {x, y, z} formats
      const pos = p.position
      const position = pos instanceof Vector3 
        ? pos.clone()
        : new Vector3(pos?.x || 0, pos?.y || 0, pos?.z || 0)
      
      return {
        position,
        time: typeof p.time === 'number' ? p.time : 0
      }
    })
    
    if (pathPoints.length === 0) return
    
    const path: Path = {
      points: pathPoints,
      duration: pathPoints[pathPoints.length - 1]?.time || 2
    }

    const targetPosition = getPathPosition(path, elapsed)
    
    if (targetPosition) {
      updateComponent(component.id, { position: targetPosition })
    } else if (elapsed > path.duration) {
      // Path complete
      useStore.getState().setPathPlanning({ active: false, path: null })
      startTimeRef.current = null
    }
  })

  return null
}
