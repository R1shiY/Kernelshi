import { useState } from 'react'
import { useStore } from '../store'
import { solveIK, findJointChain } from '../utils/inverseKinematics'
import { Vector3 } from 'three'
import './IKControls.css'

export function IKControls() {
  const [targetPosition, setTargetPosition] = useState({ x: 0, y: 2, z: 0 })
  const ikMode = useStore((state) => state.ikMode)
  const setIKMode = useStore((state) => state.setIKMode)
  const components = useStore((state) => state.components)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const updateComponent = useStore((state) => state.updateComponent)

  const handleIKSolve = () => {
    if (!selectedComponentId) {
      alert('Please select an end effector component')
      return
    }

    const endEffector = components.find(c => c.id === selectedComponentId)
    if (!endEffector) return

    const jointChain = findJointChain(components, endEffector)
    if (jointChain.length === 0) {
      alert('No joint chain found. Select a component connected to rotational joints.')
      return
    }

    const target = new Vector3(targetPosition.x, targetPosition.y, targetPosition.z)
    const solution = solveIK(jointChain, target)

    if (solution.success) {
      // Apply angles to joints
      for (let i = 0; i < jointChain.length && i < solution.angles.length; i++) {
        const joint = jointChain[i].component
        const angle = solution.angles[i]
        const currentRotation = joint.rotation.clone()
        currentRotation.y = angle // Assuming Y-axis rotation
        updateComponent(joint.id, { rotation: currentRotation })
      }
      alert(`IK solved in ${solution.iterations} iterations`)
    } else {
      alert('IK solution not found. Try a different target position.')
    }
  }

  const handleDragTarget = (axis: 'x' | 'y' | 'z', value: number) => {
    setTargetPosition(prev => ({ ...prev, [axis]: value }))
  }

  return (
    <div className="ik-controls">
      <div className="ik-header">
        <h3>Inverse Kinematics</h3>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={ikMode}
            onChange={(e) => setIKMode(e.target.checked)}
          />
          <span className="toggle-slider"></span>
        </label>
      </div>

      {ikMode && (
        <div className="ik-content">
          <p className="ik-hint">
            Select an end effector, then set target position and solve IK
          </p>
          
          <div className="ik-target">
            <h4>Target Position</h4>
            <div className="ik-input-row">
              <label>X</label>
              <input
                type="number"
                value={targetPosition.x.toFixed(2)}
                onChange={(e) => handleDragTarget('x', parseFloat(e.target.value) || 0)}
                step="0.1"
              />
            </div>
            <div className="ik-input-row">
              <label>Y</label>
              <input
                type="number"
                value={targetPosition.y.toFixed(2)}
                onChange={(e) => handleDragTarget('y', parseFloat(e.target.value) || 0)}
                step="0.1"
              />
            </div>
            <div className="ik-input-row">
              <label>Z</label>
              <input
                type="number"
                value={targetPosition.z.toFixed(2)}
                onChange={(e) => handleDragTarget('z', parseFloat(e.target.value) || 0)}
                step="0.1"
              />
            </div>
          </div>

          <button className="ik-solve-btn" onClick={handleIKSolve}>
            Solve IK
          </button>
        </div>
      )}
    </div>
  )
}
