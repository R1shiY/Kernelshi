// IK Drag Handler - Allows dragging end effector to solve IK
import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Raycaster, Vector3, Vector2 } from 'three'
import { useStore } from '../store'
import { solveIK, findJointChain } from '../utils/inverseKinematics'

export function IKDragHandler() {
  const { camera, gl } = useThree()
  const ikMode = useStore((state) => state.ikMode)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const components = useStore((state) => state.components)
  const updateComponent = useStore((state) => state.updateComponent)
  const isDraggingRef = useRef(false)
  const targetPositionRef = useRef<Vector3 | null>(null)

  useFrame(() => {
    if (!ikMode || !selectedComponentId || !isDraggingRef.current) return

    const endEffector = components.find(c => c.id === selectedComponentId)
    if (!endEffector) return

    const jointChain = findJointChain(components, endEffector)
    if (jointChain.length === 0) return

    if (targetPositionRef.current) {
      const solution = solveIK(jointChain, targetPositionRef.current)

      if (solution.success) {
        // Apply angles to joints
        for (let i = 0; i < jointChain.length && i < solution.angles.length; i++) {
          const joint = jointChain[i].component
          const angle = solution.angles[i]
          const currentRotation = joint.rotation.clone()
          currentRotation.y = angle
          updateComponent(joint.id, { rotation: currentRotation })
        }
      }
    }
  })

  useEffect(() => {
    if (!ikMode) {
      isDraggingRef.current = false
      targetPositionRef.current = null
      return
    }

    const handleMouseDown = () => {
      if (!selectedComponentId) return
      isDraggingRef.current = true
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (!selectedComponentId || !isDraggingRef.current) return

      const rect = gl.domElement.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      const mouse = new Vector2(x, y)
      const raycaster = new Raycaster()
      raycaster.setFromCamera(mouse, camera)

      // Intersect with horizontal plane at end effector height
      const endEffector = components.find(c => c.id === selectedComponentId)
      if (endEffector) {
        const planeY = endEffector.position.y
        const planeNormal = new Vector3(0, 1, 0)
        const planePoint = new Vector3(0, planeY, 0)
        
        // Calculate intersection with plane
        const denom = planeNormal.dot(raycaster.ray.direction)
        if (Math.abs(denom) > 0.0001) {
          const t = planeNormal.dot(planePoint.clone().sub(raycaster.ray.origin)) / denom
          if (t > 0) {
            const intersection = raycaster.ray.origin.clone().add(
              raycaster.ray.direction.clone().multiplyScalar(t)
            )
            targetPositionRef.current = intersection
          }
        }
      }
    }

    const handleMouseUp = () => {
      isDraggingRef.current = false
      targetPositionRef.current = null
    }

    gl.domElement.addEventListener('mousedown', handleMouseDown)
    gl.domElement.addEventListener('mousemove', handleMouseMove)
    gl.domElement.addEventListener('mouseup', handleMouseUp)

    return () => {
      gl.domElement.removeEventListener('mousedown', handleMouseDown)
      gl.domElement.removeEventListener('mousemove', handleMouseMove)
      gl.domElement.removeEventListener('mouseup', handleMouseUp)
    }
  }, [ikMode, selectedComponentId, components, camera, gl])

  return null
}
