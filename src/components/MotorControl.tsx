import { useStore } from '../store'
import './MotorControl.css'

export function MotorControl() {
  const components = useStore((state) => state.components)
  const updateComponent = useStore((state) => state.updateComponent)
  const simulation = useStore((state) => state.simulation)

  const motors = components.filter((c) => c.type === 'motor')

  if (motors.length === 0) {
    return (
      <div className="motor-control">
        <div className="motor-control-header">
          <h3>Motor Control</h3>
        </div>
        <div className="motor-control-empty">No motors in scene</div>
      </div>
    )
  }

  return (
    <div className="motor-control">
      <div className="motor-control-header">
        <h3>Motor Control</h3>
        {simulation.isRunning && (
          <span className="simulation-badge">Running</span>
        )}
      </div>
      <div className="motor-list">
        {motors.map((motor, index) => (
          <div key={motor.id} className="motor-item">
            <div className="motor-label">
              Motor {index + 1} <span className="motor-id">({motor.id.slice(0, 6)})</span>
            </div>
            <div className="motor-slider-container">
              <input
                type="range"
                min="-5"
                max="5"
                step="0.1"
                value={motor.motorSpeed || 0}
                onChange={(e) =>
                  updateComponent(motor.id, {
                    motorSpeed: parseFloat(e.target.value),
                  })
                }
                className="motor-slider"
                disabled={!simulation.isRunning}
              />
              <input
                type="number"
                value={(motor.motorSpeed || 0).toFixed(1)}
                onChange={(e) =>
                  updateComponent(motor.id, {
                    motorSpeed: parseFloat(e.target.value) || 0,
                  })
                }
                className="motor-input"
                step="0.1"
                disabled={!simulation.isRunning}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
