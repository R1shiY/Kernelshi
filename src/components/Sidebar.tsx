import { useStore, createBlock, createBeam, createFixedJoint, createRotationalJoint, createMotor } from '../store'
import { Vector3 } from 'three'
import './Sidebar.css'

export function Sidebar() {
  const addComponent = useStore((state) => state.addComponent)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const components = useStore((state) => state.components)

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('componentType', type)
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDragEnd = () => {
    // Drag ended
  }

  const componentTypes = [
    { type: 'block', label: 'Block', icon: 'B', color: '#4a90e2' },
    { type: 'beam', label: 'Beam', icon: 'I', color: '#7b68ee' },
    { type: 'fixedJoint', label: 'Fixed Joint', icon: 'F', color: '#ff6b6b' },
    { type: 'rotationalJoint', label: 'Rotational Joint', icon: 'R', color: '#51cf66' },
    { type: 'motor', label: 'Motor', icon: 'M', color: '#ffd93d' },
  ]

  return (
    <div className="sidebar" onDragOver={(e) => e.preventDefault()}>
      <div className="sidebar-header">
        <h2>Components</h2>
      </div>
      <div className="component-list">
        {componentTypes.map((comp) => (
          <div
            key={comp.type}
            className="component-item"
            draggable
            onDragStart={(e) => handleDragStart(e, comp.type)}
            onDragEnd={handleDragEnd}
            onClick={() => {
              // Click to add as alternative to drag-and-drop
              const position = new Vector3(
                (Math.random() - 0.5) * 5,
                2,
                (Math.random() - 0.5) * 5
              )
              let newComponent
              switch (comp.type) {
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
              if (selectedComponentId) {
                const parent = components.find((c) => c.id === selectedComponentId)
                if (parent) {
                  useStore.getState().updateComponent(parent.id, {
                    childrenIds: [...parent.childrenIds, newComponent.id],
                  })
                }
              }
              addComponent(newComponent)
            }}
            style={{ borderLeftColor: comp.color }}
          >
            <span className="component-icon" style={{ color: comp.color }}>
              {comp.icon}
            </span>
            <span className="component-label">{comp.label}</span>
          </div>
        ))}
      </div>
      <div className="sidebar-section">
        <h3>Hierarchy</h3>
        <ComponentTree />
      </div>
    </div>
  )
}

function ComponentTree() {
  const components = useStore((state) => state.components)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const selectComponent = useStore((state) => state.selectComponent)
  const deleteComponent = useStore((state) => state.deleteComponent)

  const rootComponents = components.filter((c) => !c.parentId)

  const renderComponent = (component: typeof components[0], depth = 0) => {
    const children = components.filter((c) => c.parentId === component.id)
    const isSelected = component.id === selectedComponentId

    return (
      <div key={component.id}>
        <div
          className={`tree-item ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: `${depth * 20 + 10}px` }}
          onClick={() => selectComponent(component.id)}
        >
          <span className="tree-icon">
            {component.type === 'block' && 'B'}
            {component.type === 'beam' && 'I'}
            {component.type === 'fixedJoint' && 'F'}
            {component.type === 'rotationalJoint' && 'R'}
            {component.type === 'motor' && 'M'}
          </span>
          <span className="tree-label">{component.type}</span>
          <button
            className="tree-delete"
            onClick={(e) => {
              e.stopPropagation()
              deleteComponent(component.id)
            }}
          >
            ×
          </button>
        </div>
        {children.map((child) => renderComponent(child, depth + 1))}
      </div>
    )
  }

  return (
    <div className="component-tree">
      {rootComponents.length === 0 ? (
        <div className="tree-empty">No components</div>
      ) : (
        rootComponents.map((comp) => renderComponent(comp))
      )}
    </div>
  )
}
