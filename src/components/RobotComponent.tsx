import { useRef, useState, useMemo } from 'react'
import { useFrame, ThreeEvent, useThree } from '@react-three/fiber'
import { Mesh, Raycaster, Vector3, Plane, Vector2, Color } from 'three'
import { useBox, useSphere, useCylinder } from '@react-three/cannon'
import { Component } from '../types'
import { useStore } from '../store'

interface RobotComponentProps {
  component: Component
  isSelected: boolean
}

export function RobotComponent({ component, isSelected }: RobotComponentProps) {
  const [hovered, setHovered] = useState(false)
  const { selectComponent, simulation, updateComponent, setDragging, components } = useStore()
  const meshRef = useRef<Mesh | null>(null)
  const { camera, gl } = useThree()
  const dragPlaneRef = useRef<Plane | null>(null)
  const dragOffsetRef = useRef<Vector3>(new Vector3())
  const isDraggingRef = useRef(false)

  const baseProps = {
    mass: component.parentId ? 0 : (component.type === 'block' ? 1 : component.type === 'beam' ? 0.5 : 0),
    position: [component.position.x, component.position.y, component.position.z] as [number, number, number],
  }

  const [boxRef] = useBox(() => ({
    ...baseProps,
    args: [
      component.dimensions?.width || 1,
      component.dimensions?.height || 1,
      component.dimensions?.depth || 1,
    ],
  }))

  const [cylinderRef] = useCylinder(() => ({
    ...baseProps,
    args: [
      component.dimensions?.width || 0.1,
      component.dimensions?.width || 0.1,
      component.dimensions?.depth || 2,
      16,
    ],
  }))

  const [sphereRef] = useSphere(() => ({
    ...baseProps,
    args: component.scale.x * 0.5,
  }))

  const getPhysicsRef = () => {
    switch (component.type) {
      case 'block':
        return boxRef
      case 'beam':
        return cylinderRef
      case 'fixedJoint':
      case 'rotationalJoint':
      case 'motor':
        return sphereRef
      default:
        return boxRef
    }
  }

  const physicsRef = getPhysicsRef()

  // Enhanced motor rotation and joint animation
  useFrame((_state, delta) => {
    if (simulation.isRunning && !simulation.isPaused) {
      const mesh = meshRef.current
      if (!mesh) return
      
      // Motor rotation with smooth animation
      if (component.type === 'motor' && component.motorSpeed !== undefined && component.motorSpeed !== 0) {
        const speed = component.motorSpeed * delta
        // Rotate around appropriate axis based on motor orientation
        if (component.jointAxis) {
          mesh.rotateOnAxis(component.jointAxis.normalize(), speed)
        } else {
          mesh.rotation.y += speed
        }
      }
      
      // Rotational joint animation - find motor attached to this joint
      if (component.type === 'rotationalJoint' && component.jointAxis) {
        const parentMotor = components.find(
          c => c.parentId === component.id && c.type === 'motor'
        )
        if (parentMotor && parentMotor.motorSpeed) {
          const speed = parentMotor.motorSpeed * delta
          mesh.rotateOnAxis(component.jointAxis.normalize(), speed)
        }
      }
    }
  })

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    selectComponent(component.id)
  }

  const getNormalizedCoordinates = (event: PointerEvent) => {
    const rect = gl.domElement.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    return new Vector2(x, y)
  }

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isSelected || simulation.isRunning) return
    
    e.stopPropagation()
    
    // Check if IK mode is enabled
    const ikMode = useStore.getState().ikMode
    if (ikMode) {
      // IK drag mode - will be handled by IK system
      return
    }
    
    isDraggingRef.current = true
    setDragging(true)
    
    // Calculate drag plane (horizontal plane at component's Y level)
    dragPlaneRef.current = new Plane(new Vector3(0, 1, 0), -component.position.y)
    
    // Get normalized device coordinates from DOM event
    const pointer = getNormalizedCoordinates(e.nativeEvent)
    const raycaster = new Raycaster()
    raycaster.setFromCamera(pointer, camera)
    
    // Calculate offset from click point to component center
    const intersection = new Vector3()
    if (dragPlaneRef.current && raycaster.ray.intersectPlane(dragPlaneRef.current, intersection)) {
      dragOffsetRef.current.copy(component.position).sub(intersection)
    }
    
    // Prevent camera movement while dragging
    gl.domElement.style.cursor = 'grabbing'
  }

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingRef.current || !isSelected || simulation.isRunning || !dragPlaneRef.current) return
    
    e.stopPropagation()
    
    // Raycast to find new position
    const pointer = getNormalizedCoordinates(e.nativeEvent)
    const raycaster = new Raycaster()
    raycaster.setFromCamera(pointer, camera)
    
    const intersection = new Vector3()
    if (raycaster.ray.intersectPlane(dragPlaneRef.current, intersection)) {
      const newPosition = intersection.add(dragOffsetRef.current)
      updateComponent(component.id, { position: newPosition })
    }
  }

  const handlePointerUp = () => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false
      setDragging(false)
      gl.domElement.style.cursor = 'default'
    }
  }

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    setHovered(true)
    if (isSelected && !simulation.isRunning) {
      gl.domElement.style.cursor = 'grab'
    }
  }

  const handlePointerOut = () => {
    setHovered(false)
    if (!isDraggingRef.current) {
      gl.domElement.style.cursor = 'default'
    }
  }

  const getGeometry = () => {
    switch (component.type) {
      case 'block':
        return (
          <boxGeometry
            args={[
              component.dimensions?.width || 1,
              component.dimensions?.height || 1,
              component.dimensions?.depth || 1,
            ]}
          />
        )
      case 'beam':
        return (
          <cylinderGeometry
            args={[
              component.dimensions?.width || 0.1,
              component.dimensions?.width || 0.1,
              component.dimensions?.depth || 2,
              16,
            ]}
          />
        )
      case 'fixedJoint':
      case 'rotationalJoint':
      case 'motor':
        return <sphereGeometry args={[component.scale.x * 0.5, 16, 16]} />
      default:
        return <boxGeometry args={[1, 1, 1]} />
    }
  }

  // Enhanced material properties based on component type
  const materialProps = useMemo(() => {
    const baseColor = new Color(component.color || '#888888')
    const isHighlighted = hovered || isSelected
    
    switch (component.type) {
      case 'block':
        return {
          color: isHighlighted ? baseColor.clone().multiplyScalar(1.3) : baseColor,
          metalness: 0.8,
          roughness: 0.2,
          emissive: isHighlighted ? baseColor.clone().multiplyScalar(0.3) : new Color(0x000000),
          emissiveIntensity: isHighlighted ? 0.4 : 0,
        }
      case 'beam':
        return {
          color: isHighlighted ? baseColor.clone().multiplyScalar(1.2) : baseColor,
          metalness: 0.7,
          roughness: 0.3,
          emissive: isHighlighted ? baseColor.clone().multiplyScalar(0.2) : new Color(0x000000),
          emissiveIntensity: isHighlighted ? 0.3 : 0,
        }
      case 'motor':
        return {
          color: isHighlighted ? '#ffd93d' : '#ffb800',
          metalness: 0.9,
          roughness: 0.1,
          emissive: new Color(0xffd93d),
          emissiveIntensity: simulation.isRunning && component.motorSpeed ? 0.5 : (isHighlighted ? 0.3 : 0),
        }
      case 'rotationalJoint':
        return {
          color: isHighlighted ? '#51cf66' : '#40c057',
          metalness: 0.85,
          roughness: 0.15,
          emissive: isHighlighted ? new Color(0x51cf66).multiplyScalar(0.3) : new Color(0x000000),
          emissiveIntensity: isHighlighted ? 0.4 : 0,
        }
      case 'fixedJoint':
        return {
          color: isHighlighted ? '#ff6b6b' : '#ff5252',
          metalness: 0.75,
          roughness: 0.25,
          emissive: isHighlighted ? new Color(0xff6b6b).multiplyScalar(0.2) : new Color(0x000000),
          emissiveIntensity: isHighlighted ? 0.3 : 0,
        }
      default:
        return {
          color: baseColor,
          metalness: 0.5,
          roughness: 0.5,
          emissive: new Color(0x000000),
          emissiveIntensity: 0,
        }
    }
  }, [component.type, component.color, hovered, isSelected, simulation.isRunning, component.motorSpeed])
  
  // Update cursor style
  if (isSelected && !simulation.isRunning) {
    gl.domElement.style.cursor = isDraggingRef.current ? 'grabbing' : 'grab'
  }

  return (
    <mesh
      ref={(node) => {
        if (node) {
          meshRef.current = node
          // Apply physics ref - @react-three/cannon refs are callback refs
          if (physicsRef && typeof physicsRef === 'function') {
            // @ts-ignore - physics ref callback
            physicsRef(node)
          }
        }
      }}
      position={[component.position.x, component.position.y, component.position.z]}
      rotation={[component.rotation.x, component.rotation.y, component.rotation.z]}
      scale={[component.scale.x, component.scale.y, component.scale.z]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      castShadow
      receiveShadow
    >
      {getGeometry()}
      <meshStandardMaterial
        {...materialProps}
        envMapIntensity={1.0}
      />
      {isSelected && (
        <>
          <mesh>
            {getGeometry()}
            <meshBasicMaterial
              color={materialProps.color}
              transparent
              opacity={0.15}
              wireframe
            />
          </mesh>
          {/* Glow effect for selected components */}
          <mesh scale={[1.05, 1.05, 1.05]}>
            {getGeometry()}
            <meshBasicMaterial
              color={materialProps.color}
              transparent
              opacity={0.1}
              side={2} // DoubleSide
            />
          </mesh>
        </>
      )}
      {/* Animated glow for motors when running */}
      {component.type === 'motor' && simulation.isRunning && component.motorSpeed && (
        <mesh scale={[1.2, 1.2, 1.2]}>
          {getGeometry()}
          <meshBasicMaterial
            color={materialProps.color}
            transparent
            opacity={0.2}
            side={2}
          />
        </mesh>
      )}
    </mesh>
  )
}