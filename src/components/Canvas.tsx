import { Canvas as R3FCanvas } from '@react-three/fiber'
import { OrbitControls, Grid, PerspectiveCamera } from '@react-three/drei'
import { PhysicsWorld } from './PhysicsWorld'
import { RobotComponent } from './RobotComponent'
import { CADComponent } from './CADComponent'
import { IKDragHandler } from './IKDragHandler'
import { PathFollower } from './PathFollower'
import { useStore, createBlock, createBeam, createFixedJoint, createRotationalJoint, createMotor } from '../store'
import { Vector3 } from 'three'
import { useEffect } from 'react'

export function Canvas() {
  const components = useStore((state) => state.components)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const addComponent = useStore((state) => state.addComponent)
  const selectedComponents = useStore((state) => state.components)
  const simulation = useStore((state) => state.simulation)
  const isDragging = useStore((state) => state.isDragging)
  const cadSpec = useStore((state) => state.cadSpec)
  
  // Calculate CAD model bounds for better camera positioning
  const cadBounds = cadSpec && cadSpec.components ? (() => {
    let minX = Infinity, maxX = -Infinity
    let minY = Infinity, maxY = -Infinity
    let minZ = Infinity, maxZ = -Infinity
    
    cadSpec.components.forEach((comp: any) => {
      const scale = 0.01 // Use the same scale we'll use for rendering
      const pos = comp.position
      
      if (comp.type === 'box' && comp.dimensions) {
        const halfW = (comp.dimensions.width * scale) / 2
        const halfH = (comp.dimensions.height * scale) / 2
        const halfD = (comp.dimensions.depth * scale) / 2
        minX = Math.min(minX, pos.x * scale - halfW)
        maxX = Math.max(maxX, pos.x * scale + halfW)
        minY = Math.min(minY, pos.y * scale - halfH)
        maxY = Math.max(maxY, pos.y * scale + halfH)
        minZ = Math.min(minZ, pos.z * scale - halfD)
        maxZ = Math.max(maxZ, pos.z * scale + halfD)
      } else if ((comp.type === 'cylinder' || comp.type === 'sphere') && comp.radius) {
        const r = comp.radius * scale
        const h = comp.type === 'cylinder' ? (comp.dimensions?.height || comp.radius * 2) * scale : r * 2
        minX = Math.min(minX, pos.x * scale - r)
        maxX = Math.max(maxX, pos.x * scale + r)
        minY = Math.min(minY, pos.y * scale - h / 2)
        maxY = Math.max(maxY, pos.y * scale + h / 2)
        minZ = Math.min(minZ, pos.z * scale - r)
        maxZ = Math.max(maxZ, pos.z * scale + r)
      }
    })
    
    if (minX !== Infinity) {
      return {
        center: new Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2),
        size: Math.max(maxX - minX, maxY - minY, maxZ - minZ)
      }
    }
    return null
  })() : null

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    const componentType = e.dataTransfer.getData('componentType')
    if (!componentType) return

    // Place component at a visible position
    const position = new Vector3(
      (Math.random() - 0.5) * 5,
      2,
      (Math.random() - 0.5) * 5
    )

    let newComponent
    switch (componentType) {
      case 'block':
        newComponent = createBlock(position, selectedComponentId || undefined)
        break
      case 'beam':
        newComponent = createBeam(position, selectedComponentId || undefined)
        break
      case 'fixedJoint':
        newComponent = createFixedJoint(position, selectedComponentId || undefined)
        break
      case 'rotationalJoint':
        newComponent = createRotationalJoint(position, selectedComponentId || undefined)
        break
      case 'motor':
        newComponent = createMotor(position, selectedComponentId || undefined)
        break
      default:
        return
    }

    // If parent exists, add this component to parent's children
    if (selectedComponentId) {
      const parent = selectedComponents.find((c) => c.id === selectedComponentId)
      if (parent) {
        useStore.getState().updateComponent(parent.id, {
          childrenIds: [...parent.childrenIds, newComponent.id],
        })
      }
    }

    addComponent(newComponent)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
  }

  return (
    <div 
      style={{ flex: 1, position: 'relative' }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <R3FCanvas
        shadows
        camera={{ position: [10, 10, 10], fov: 50 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#0a0a0a']} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[10, 15, 8]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={4096}
          shadow-mapSize-height={4096}
          shadow-camera-far={50}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
        />
        <directionalLight
          position={[-5, 8, -5]}
          intensity={0.4}
          castShadow={false}
        />
        <pointLight position={[0, 10, 0]} intensity={0.3} distance={20} />
        <PerspectiveCamera 
          makeDefault 
          position={cadBounds ? [
            cadBounds.center.x + cadBounds.size * 1.5,
            cadBounds.center.y + cadBounds.size * 1.5,
            cadBounds.center.z + cadBounds.size * 1.5
          ] : [10, 10, 10]} 
        />
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          minDistance={cadBounds ? cadBounds.size * 0.5 : 5}
          maxDistance={cadBounds ? cadBounds.size * 5 : 50}
          target={cadBounds ? [cadBounds.center.x, cadBounds.center.y, cadBounds.center.z] : [0, 0, 0]}
          enabled={!simulation.isRunning && !isDragging}
        />
        <Grid
          renderOrder={-1}
          position={[0, -0.01, 0]}
          infiniteGrid
          cellSize={1}
          cellThickness={0.5}
          sectionSize={5}
          sectionThickness={1}
          sectionColor="#808080"
          fadeDistance={30}
          fadeStrength={1}
        />
        <PhysicsWorld>
          <IKDragHandler />
          <PathFollower />
          {components.map((component) => (
            <RobotComponent
              key={component.id}
              component={component}
              isSelected={component.id === selectedComponentId}
            />
          ))}
          {/* Render CAD components if CAD spec exists */}
          {cadSpec && cadSpec.components && cadSpec.components.map((cadComp: any, index: number) => {
            // Calculate appropriate scale based on model size for better visibility
            // Use 0.01 scale (treat mm as cm) for better visibility, or auto-scale based on largest dimension
            let scale = 0.01 // Default: treat mm as cm (10x larger than meters)
            
            if (cadSpec.metadata?.units === 'mm') {
              // Find the largest dimension to auto-scale
              let maxDim = 0
              cadSpec.components.forEach((c: any) => {
                if (c.dimensions) {
                  maxDim = Math.max(maxDim, c.dimensions.width, c.dimensions.height, c.dimensions.depth)
                }
                if (c.radius) {
                  maxDim = Math.max(maxDim, c.radius * 2)
                }
              })
              
              // Auto-scale: if model is small (<100mm), scale up more; if large, scale less
              if (maxDim > 0) {
                if (maxDim < 50) {
                  scale = 0.02 // 2cm per mm for very small parts
                } else if (maxDim < 200) {
                  scale = 0.01 // 1cm per mm for medium parts
                } else {
                  scale = 0.005 // 0.5cm per mm for large parts
                }
              }
            } else if (cadSpec.metadata?.units === 'cm') {
              scale = 0.1
            } else {
              scale = 1
            }
            
            return (
              <CADComponent
                key={`cad-${index}`}
                component={cadComp}
                index={index}
                scale={scale}
              />
            )
          })}
        </PhysicsWorld>
      </R3FCanvas>
    </div>
  )
}
