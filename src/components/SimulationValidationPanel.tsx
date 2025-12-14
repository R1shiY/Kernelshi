// Simulation Validation Panel
import { useState, useEffect } from 'react'
import { useStore } from '../store'
import { validateSimulation, ValidationResult } from '../utils/simulationValidation'
import './SimulationValidationPanel.css'

export function SimulationValidationPanel() {
  const components = useStore((state) => state.components)
  const [results, setResults] = useState<ValidationResult[]>([])
  const [autoValidate, setAutoValidate] = useState(true)

  useEffect(() => {
    if (autoValidate && components.length > 0) {
      const validationResults = validateSimulation(components)
      setResults(validationResults)
    }
  }, [components, autoValidate])

  const handleManualValidate = () => {
    const validationResults = validateSimulation(components)
    setResults(validationResults)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return 'Pass'
      case 'warning':
        return 'Warning'
      case 'fail':
        return 'Fail'
      default:
        return '?'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return '#51cf66'
      case 'warning':
        return '#ffd93d'
      case 'fail':
        return '#F87171'
      default:
        return '#FECACA'
    }
  }

  if (components.length === 0) {
    return (
      <div className="simulation-validation-panel">
        <div className="validation-header">
          <h3>Simulation Validation</h3>
          <p className="validation-subtitle">No components to validate</p>
        </div>
      </div>
    )
  }

  return (
    <div className="simulation-validation-panel">
      <div className="validation-header">
        <h3>Simulation Validation</h3>
        <p className="validation-subtitle">Stability, torque, and reachability analysis</p>
      </div>

      <div className="validation-controls">
        <label className="validation-checkbox">
          <input
            type="checkbox"
            checked={autoValidate}
            onChange={(e) => setAutoValidate(e.target.checked)}
          />
          <span>Auto-validate</span>
        </label>
        <button className="validate-button" onClick={handleManualValidate}>
          Validate Now
        </button>
      </div>

      {results.length > 0 && (
        <div className="validation-results">
          {results.map((result, i) => (
            <div key={i} className={`validation-result ${result.status}`}>
              <div className="result-header">
                <span className="result-icon" style={{ color: getStatusColor(result.status) }}>
                  {getStatusIcon(result.status)}
                </span>
                <span className="result-type">{result.type.toUpperCase()}</span>
                <span className={`result-status ${result.status}`}>{result.status}</span>
              </div>
              <p className="result-message">{result.message}</p>
              {result.recommendations.length > 0 && (
                <ul className="result-recommendations">
                  {result.recommendations.map((rec, j) => (
                    <li key={j}>{rec}</li>
                  ))}
                </ul>
              )}
              <div className="result-severity">
                <div className="severity-bar">
                  <div
                    className="severity-fill"
                    style={{
                      width: `${result.severity * 100}%`,
                      backgroundColor: getStatusColor(result.status)
                    }}
                  />
                </div>
                <span className="severity-text">Severity: {(result.severity * 100).toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {results.length === 0 && (
        <div className="validation-empty">
          Run validation to see results
        </div>
      )}
    </div>
  )
}

