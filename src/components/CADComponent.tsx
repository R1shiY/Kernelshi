// CAD Component - Render CAD spec components in 3D
import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { Color } from 'three'
import { CADSpec } from '../utils/cadGenerator'

interface CADComponentProps {
  component: CADSpec['components'][0]
  index: number
  scale: number // Scale factor (e.g., 0.001 to convert mm to meters)
}

export function CADComponent({ component, index, scale = 0.001 }: CADComponentProps) {
  const { gl } = useThree()
  
  // Convert dimensions from mm to meters for display
  const displayScale = scale
  
  const materialProps = useMemo(() => {
    const baseColor = new Color(component.color || '#808080')
    return {
      color: baseColor,
      metalness: 0.8,
      roughness: 0.2,
      emissive: new Color(0x000000),
      emissiveIntensity: 0,
    }
  }, [component.color])
  
  const getGeometryArgs = () => {
    const scl = component.scale || { x: 1, y: 1, z: 1 }
    
    switch (component.type) {
      case 'box':
        if (!component.dimensions) return null
        return [
          component.dimensions.width * scl.x * displayScale,
          component.dimensions.height * scl.y * displayScale,
          component.dimensions.depth * scl.z * displayScale
        ]
      case 'cylinder':
        if (!component.radius) return null
        const height = component.dimensions?.height || component.radius * 2
        return [
          component.radius * scl.x * displayScale,
          component.radius * scl.x * displayScale,
          height * scl.y * displayScale,
          32
        ]
      case 'sphere':
        if (!component.radius) return null
        return [
          component.radius * scl.x * displayScale,
          32,
          32
        ]
      default:
        return null
    }
  }
  
  const geometryArgs = getGeometryArgs()
  if (!geometryArgs) return null
  
  const pos = component.position
  const rot = component.rotation || { x: 0, y: 0, z: 0 }
  
  return (
    <mesh
      position={[
        pos.x * displayScale,
        pos.y * displayScale,
        pos.z * displayScale
      ]}
      rotation={[rot.x, rot.y, rot.z]}
      castShadow
      receiveShadow
    >
      {component.type === 'box' && (
        <boxGeometry args={geometryArgs as [number, number, number]} />
      )}
      {component.type === 'cylinder' && (
        <cylinderGeometry args={geometryArgs as [number, number, number, number]} />
      )}
      {component.type === 'sphere' && (
        <sphereGeometry args={geometryArgs as [number, number, number]} />
      )}
      <meshStandardMaterial
        {...materialProps}
        envMapIntensity={1.0}
      />
    </mesh>
  )
}

