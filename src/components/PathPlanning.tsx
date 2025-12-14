import { useState } from 'react'
import { useStore } from '../store'
import { generateStraightPath, generateBezierPath, generateCircularPath, Path } from '../utils/pathPlanning'
import { Vector3 } from 'three'
import './PathPlanning.css'

export function PathPlanning() {
  const [pathType, setPathType] = useState<'straight' | 'bezier' | 'circular'>('straight')
  const [startPos, setStartPos] = useState({ x: 0, y: 1, z: 0 })
  const [endPos, setEndPos] = useState({ x: 3, y: 1, z: 3 })
  const [duration, setDuration] = useState(2)
  const [path, setPath] = useState<Path | null>(null)
  
  const setPathPlanning = useStore((state) => state.setPathPlanning)
  const selectedComponentId = useStore((state) => state.selectedComponentId)

  const handleGeneratePath = () => {
    const start = new Vector3(startPos.x, startPos.y, startPos.z)
    const end = new Vector3(endPos.x, endPos.y, endPos.z)
    
    let newPath: Path
    
    switch (pathType) {
      case 'straight':
        newPath = generateStraightPath(start, end, duration)
        break
      case 'bezier':
        const control1 = new Vector3(start.x + 1, start.y + 2, start.z)
        const control2 = new Vector3(end.x - 1, end.y + 2, end.z)
        newPath = generateBezierPath(start, control1, control2, end, duration)
        break
      case 'circular':
        const center = start.clone().lerp(end, 0.5)
        const radius = Math.max(0.1, start.distanceTo(end) / 2)
        newPath = generateCircularPath(center, radius, duration)
        break
      default:
        return
    }
    
    setPath(newPath)
    // Convert Vector3 to plain objects for storage
    const pathPoints = newPath.points.map(p => ({
      position: { x: p.position.x, y: p.position.y, z: p.position.z },
      time: p.time
    }))
    setPathPlanning({ active: false, path: pathPoints })
  }

  const handleStartPath = () => {
    if (!path || !selectedComponentId) {
      alert('Please generate a path and select a component to follow it')
      return
    }
    
    // Start path following animation
    setPathPlanning({ active: true, path: path.points })
    alert('Path following started! Component will follow the path.')
  }

  const handleStopPath = () => {
    setPathPlanning({ active: false, path: null })
  }

  return (
    <div className="path-planning">
      <div className="path-header">
        <h3>Path Planning</h3>
      </div>
      
      <div className="path-content">
        <div className="path-type-selector">
          <label>
            <input
              type="radio"
              value="straight"
              checked={pathType === 'straight'}
              onChange={(e) => setPathType(e.target.value as any)}
            />
            Straight
          </label>
          <label>
            <input
              type="radio"
              value="bezier"
              checked={pathType === 'bezier'}
              onChange={(e) => setPathType(e.target.value as any)}
            />
            Bezier
          </label>
          <label>
            <input
              type="radio"
              value="circular"
              checked={pathType === 'circular'}
              onChange={(e) => setPathType(e.target.value as any)}
            />
            Circular
          </label>
        </div>

        <div className="path-inputs">
          <div className="path-point">
            <h4>Start Point</h4>
            <input
              type="number"
              placeholder="X"
              value={startPos.x}
              onChange={(e) => setStartPos({ ...startPos, x: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
            <input
              type="number"
              placeholder="Y"
              value={startPos.y}
              onChange={(e) => setStartPos({ ...startPos, y: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
            <input
              type="number"
              placeholder="Z"
              value={startPos.z}
              onChange={(e) => setStartPos({ ...startPos, z: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
          </div>

          <div className="path-point">
            <h4>End Point</h4>
            <input
              type="number"
              placeholder="X"
              value={endPos.x}
              onChange={(e) => setEndPos({ ...endPos, x: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
            <input
              type="number"
              placeholder="Y"
              value={endPos.y}
              onChange={(e) => setEndPos({ ...endPos, y: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
            <input
              type="number"
              placeholder="Z"
              value={endPos.z}
              onChange={(e) => setEndPos({ ...endPos, z: parseFloat(e.target.value) || 0 })}
              step="0.1"
            />
          </div>

          <div className="path-duration">
            <label>Duration (s)</label>
            <input
              type="number"
              value={duration}
              onChange={(e) => setDuration(parseFloat(e.target.value) || 1)}
              min="0.1"
              step="0.1"
            />
          </div>
        </div>

        <div className="path-buttons">
          <button className="path-btn generate" onClick={handleGeneratePath}>
            📐 Generate Path
          </button>
          {path && (
            <>
              <button className="path-btn start" onClick={handleStartPath}>
                ▶ Start
              </button>
              <button className="path-btn stop" onClick={handleStopPath}>
                ⏹ Stop
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
