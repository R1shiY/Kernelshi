import { useStore } from '../store'
import './Inspector.css'

export function Inspector() {
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const components = useStore((state) => state.components)
  const updateComponent = useStore((state) => state.updateComponent)

  const component = components.find((c) => c.id === selectedComponentId)

  if (!component) {
    return (
      <div className="inspector">
        <div className="inspector-header">
          <h2>Inspector</h2>
        </div>
        <div className="inspector-empty">No component selected</div>
      </div>
    )
  }

  const handlePositionChange = (axis: 'x' | 'y' | 'z', value: number) => {
    const newPosition = component.position.clone()
    newPosition[axis] = value
    updateComponent(component.id, { position: newPosition })
  }

  const handleRotationChange = (axis: 'x' | 'y' | 'z', value: number) => {
    const newRotation = component.rotation.clone()
    newRotation[axis] = (value * Math.PI) / 180 // Convert to radians
    updateComponent(component.id, { rotation: newRotation })
  }

  const handleMotorSpeedChange = (value: number) => {
    updateComponent(component.id, { motorSpeed: value })
  }

  return (
    <div className="inspector">
      <div className="inspector-header">
        <h2>Inspector</h2>
        <div className="component-type-badge">{component.type}</div>
      </div>
      <div className="inspector-content">
        <div className="property-group">
          <h3>Transform</h3>
          <div className="property-row">
            <label>Position X</label>
            <input
              type="number"
              value={component.position.x.toFixed(2)}
              onChange={(e) => handlePositionChange('x', parseFloat(e.target.value) || 0)}
              step="0.1"
            />
          </div>
          <div className="property-row">
            <label>Position Y</label>
            <input
              type="number"
              value={component.position.y.toFixed(2)}
              onChange={(e) => handlePositionChange('y', parseFloat(e.target.value) || 0)}
              step="0.1"
            />
          </div>
          <div className="property-row">
            <label>Position Z</label>
            <input
              type="number"
              value={component.position.z.toFixed(2)}
              onChange={(e) => handlePositionChange('z', parseFloat(e.target.value) || 0)}
              step="0.1"
            />
          </div>
          <div className="property-row">
            <label>Rotation X (°)</label>
            <input
              type="number"
              value={((component.rotation.x * 180) / Math.PI).toFixed(1)}
              onChange={(e) => handleRotationChange('x', parseFloat(e.target.value) || 0)}
              step="1"
            />
          </div>
          <div className="property-row">
            <label>Rotation Y (°)</label>
            <input
              type="number"
              value={((component.rotation.y * 180) / Math.PI).toFixed(1)}
              onChange={(e) => handleRotationChange('y', parseFloat(e.target.value) || 0)}
              step="1"
            />
          </div>
          <div className="property-row">
            <label>Rotation Z (°)</label>
            <input
              type="number"
              value={((component.rotation.z * 180) / Math.PI).toFixed(1)}
              onChange={(e) => handleRotationChange('z', parseFloat(e.target.value) || 0)}
              step="1"
            />
          </div>
        </div>

        {component.type === 'motor' && (
          <div className="property-group">
            <h3>Motor</h3>
            <div className="property-row">
              <label>Speed</label>
              <div className="slider-container">
                <input
                  type="range"
                  min="-5"
                  max="5"
                  step="0.1"
                  value={component.motorSpeed || 0}
                  onChange={(e) => handleMotorSpeedChange(parseFloat(e.target.value))}
                  className="slider"
                />
                <input
                  type="number"
                  value={(component.motorSpeed || 0).toFixed(1)}
                  onChange={(e) => handleMotorSpeedChange(parseFloat(e.target.value) || 0)}
                  className="number-input"
                  step="0.1"
                />
              </div>
            </div>
          </div>
        )}

        {component.dimensions && (
          <div className="property-group">
            <h3>Dimensions</h3>
            <div className="property-row">
              <label>Width</label>
              <input
                type="number"
                value={component.dimensions.width.toFixed(2)}
                onChange={(e) =>
                  updateComponent(component.id, {
                    dimensions: {
                      ...component.dimensions!,
                      width: parseFloat(e.target.value) || 0.1,
                    },
                  })
                }
                step="0.1"
                min="0.1"
              />
            </div>
            <div className="property-row">
              <label>Height</label>
              <input
                type="number"
                value={component.dimensions.height.toFixed(2)}
                onChange={(e) =>
                  updateComponent(component.id, {
                    dimensions: {
                      ...component.dimensions!,
                      height: parseFloat(e.target.value) || 0.1,
                    },
                  })
                }
                step="0.1"
                min="0.1"
              />
            </div>
            <div className="property-row">
              <label>Depth</label>
              <input
                type="number"
                value={component.dimensions.depth.toFixed(2)}
                onChange={(e) =>
                  updateComponent(component.id, {
                    dimensions: {
                      ...component.dimensions!,
                      depth: parseFloat(e.target.value) || 0.1,
                    },
                  })
                }
                step="0.1"
                min="0.1"
              />
            </div>
          </div>
        )}

        <div className="property-group">
          <h3>Hierarchy</h3>
          <div className="property-row">
            <label>Parent</label>
            <span className="property-value">
              {component.parentId ? `Component ${component.parentId.slice(0, 6)}` : 'None'}
            </span>
          </div>
          <div className="property-row">
            <label>Children</label>
            <span className="property-value">{component.childrenIds.length}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
