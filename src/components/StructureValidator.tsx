import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { validateStructure, autoFixStructure } from '../utils/structureValidator'
import './StructureValidator.css'

// Access store directly for getState
const getStoreState = () => useStore.getState()

export function StructureValidator() {
  const components = useStore((state) => state.components)
  const validationIssues = useStore((state) => state.validationIssues)
  const setValidationIssues = useStore((state) => state.setValidationIssues)
  const updateComponent = useStore((state) => state.updateComponent)
  const [isFixing, setIsFixing] = useState(false)

  useEffect(() => {
    // Validate structure when components change
    const issues = validateStructure(components)
    setValidationIssues(issues)
  }, [components, setValidationIssues])

  const handleAutoFix = () => {
    setIsFixing(true)
    const fixed = autoFixStructure(validationIssues, updateComponent)
    if (fixed > 0) {
      // Wait for state updates, then re-validate with fresh component state
      // Use multiple timeouts to ensure store updates are complete
      setTimeout(() => {
        // Get fresh components from store
        const freshComponents = getStoreState().components
        const issues = validateStructure(freshComponents)
        setValidationIssues(issues)
        setIsFixing(false)
      }, 300)
    } else {
      setIsFixing(false)
      alert('No auto-fixable issues found')
    }
  }

  const errorCount = validationIssues.filter(i => i.severity === 'error').length
  const warningCount = validationIssues.filter(i => i.severity === 'warning').length

  if (validationIssues.length === 0) {
    return (
      <div className="structure-validator">
        <div className="validator-header">
          <h3>Structure Validator</h3>
          <span className="validator-status ok">OK</span>
        </div>
      </div>
    )
  }

  return (
    <div className="structure-validator">
      <div className="validator-header">
        <h3>Structure Validator</h3>
        <span className={`validator-status ${errorCount > 0 ? 'error' : 'warning'}`}>
          {errorCount > 0 && `${errorCount} error${errorCount !== 1 ? 's' : ''}`}
          {errorCount === 0 && warningCount > 0 && `${warningCount} warning${warningCount !== 1 ? 's' : ''}`}
        </span>
      </div>
      
      <div className="validator-issues">
        {validationIssues.slice(0, 5).map((issue, i) => (
          <div key={i} className={`validator-issue ${issue.severity}`}>
            <div className="issue-icon">
              {issue.severity === 'error' ? 'E' : 'W'}
            </div>
            <div className="issue-content">
              <div className="issue-type">{issue.type}</div>
              <div className="issue-message">{issue.message}</div>
            </div>
          </div>
        ))}
        {validationIssues.length > 5 && (
          <div className="validator-more">
            +{validationIssues.length - 5} more issues
          </div>
        )}
      </div>

      {errorCount > 0 && (
        <button 
          className="validator-fix-btn" 
          onClick={handleAutoFix}
          disabled={isFixing}
        >
          {isFixing ? 'Fixing...' : 'Auto-Fix'}
        </button>
      )}
    </div>
  )
}
