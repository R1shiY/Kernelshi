// Professional Robot Generation from Text Prompt
import { useState, useEffect } from 'react'
import { useStore } from '../store'
import { generateRobotFromPrompt, convertSpecToComponents, autoFixValidationIssues } from '../services/robotGenerator'
import { validateSimulation, ValidationResult } from '../utils/simulationValidation'
import { validateStructure, ValidationIssue } from '../utils/structureValidator'
import './RobotGenerator.css'

// Access store directly for getState
const getStoreState = () => useStore.getState()

export function RobotGenerator() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [fixing, setFixing] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [generationInfo, setGenerationInfo] = useState<{
    explanation: string
    structure: string
    specifications?: any
    validationResults?: ValidationResult[]
    structureIssues?: ValidationIssue[]
  } | null>(null)
  const components = useStore((state) => state.components)
  const addComponent = useStore((state) => state.addComponent)
  const updateComponent = useStore((state) => state.updateComponent)
  const clearProject = useStore((state) => state.clearProject)
  const createNewProject = useStore((state) => state.createNewProject)
  const setValidationIssues = useStore((state) => state.setValidationIssues)
  
  // Re-validate when fixes are applied (triggered by refreshKey) or when components change
  useEffect(() => {
    if (generated && components.length > 0 && !fixing && generationInfo) {
      try {
        // Get fresh components from store to ensure we have latest state
        const freshComponents = getStoreState().components
        const structureIssues = validateStructure(freshComponents)
        const validationResults = validateSimulation(freshComponents)
        setValidationIssues([...structureIssues, ...validationResults])
        
        setGenerationInfo({
          ...generationInfo,
          validationResults,
          structureIssues
        })
      } catch (error) {
        console.error('Validation error:', error)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, components, generated, generationInfo]) // Re-validate when components change or refreshKey updates
  

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    
    setLoading(true)
    setGenerated(false)
    setGenerationInfo(null)
    
    try {
      // Clear existing project
      clearProject()
      createNewProject('Generated Robot')
      
      // Generate robot
      const spec = await generateRobotFromPrompt(prompt)
      
      // Convert to components and add to store
      const components = convertSpecToComponents(spec)
      components.forEach(comp => addComponent(comp))
      
      // Validate the generated robot
      const structureIssues = validateStructure(components)
      const simulationResults = validateSimulation(components)
      
      // Set validation issues in store
      setValidationIssues([...structureIssues, ...simulationResults])
      
      // Store generation info for display
      setGenerationInfo({
        explanation: spec.explanation,
        structure: spec.structure,
        specifications: spec.specifications,
        validationResults: simulationResults,
        structureIssues: structureIssues
      })
      
      setGenerated(true)
      setPrompt('')
    } catch (error) {
      console.error('Generation error:', error)
      alert('Failed to generate robot. Please try again or check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleFixIssues = async () => {
    if (!generationInfo || !components.length) return
    
    setFixing(true)
    try {
      // Get current validation state with fresh components
      const freshComponents = useStore.getState().components
      const structureIssues = validateStructure(freshComponents)
      const validationResults = validateSimulation(freshComponents)
      
      // Apply automatic fixes using AI
      const { correctionsApplied } = await autoFixValidationIssues(
        freshComponents,
        validationResults,
        structureIssues,
        updateComponent
      )
      
      if (correctionsApplied > 0) {
        console.log(`Successfully applied ${correctionsApplied} fixes`)
        // Wait for state to update, then trigger re-validation
        setTimeout(() => {
          // Get updated components after fixes
          const updatedComponents = getStoreState().components
          const newStructureIssues = validateStructure(updatedComponents)
          const newValidationResults = validateSimulation(updatedComponents)
          
          // Update validation issues in store
          setValidationIssues([...newStructureIssues, ...newValidationResults])
          
          // Update generation info with new validation results
          setGenerationInfo({
            ...generationInfo,
            validationResults: newValidationResults,
            structureIssues: newStructureIssues
          })
          
          setFixing(false)
          setRefreshKey(prev => prev + 1) // Trigger useEffect to ensure UI updates
        }, 500) // Increased delay to ensure state updates are complete
      } else {
        console.warn('No fixes were applied')
        // Check if there were actually issues to fix
        const hasIssues = validationResults.some(r => r.status === 'fail') || 
                         structureIssues.some(i => i.severity === 'error')
        if (hasIssues) {
          alert('Could not automatically fix all issues. Some may require manual adjustment. Check the console for details.')
        } else {
          alert('No critical issues found to fix. The robot design looks good!')
        }
        setFixing(false)
      }
    } catch (error) {
      console.error('Fix error:', error)
      alert('Failed to apply fixes. Please try again.')
      setFixing(false)
    }
  }

  const hasIssues = () => {
    if (!generationInfo) return false
    const hasFailures = generationInfo.validationResults?.some(r => r.status === 'fail') || false
    const hasStructureErrors = generationInfo.structureIssues?.some(i => i.severity === 'error') || false
    return hasFailures || hasStructureErrors
  }

  const quickPrompts = [
    '3-joint arm robot',
    '4-wheel rover',
    '2-finger gripper',
    'quadruped walker',
    '6-DOF manipulator'
  ]

  return (
    <div className="robot-generator">
      <div className="generator-header">
        <h3>Robot Generator</h3>
        <p className="generator-subtitle">Describe your robot in natural language - AI will generate a production-ready, deployable design</p>
      </div>

      <div className="quick-prompts">
        {quickPrompts.map((quickPrompt, i) => (
          <button
            key={i}
            className="quick-prompt-btn"
            onClick={() => setPrompt(quickPrompt)}
            disabled={loading}
          >
            {quickPrompt}
          </button>
        ))}
      </div>

      <div className="generator-input-group">
        <textarea
          className="generator-input"
          placeholder="e.g., 'build a 3-joint arm robot with a gripper at the end'"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={loading}
          rows={3}
        />
        <button
          className="generator-button"
          onClick={handleGenerate}
          disabled={loading || !prompt.trim()}
        >
          {loading ? 'Generating...' : 'Generate Robot'}
        </button>
      </div>

      {generated && generationInfo && (
        <div className="generator-success">
          <div className="generation-header">
            <h4>Robot Generated Successfully</h4>
          </div>
          <div className="generation-details">
            <div className="generation-section">
              <strong>Description:</strong>
              <p>{generationInfo.explanation}</p>
            </div>
            <div className="generation-section">
              <strong>Structure:</strong>
              <p>{generationInfo.structure}</p>
            </div>
            {generationInfo.specifications && (
              <div className="generation-section">
                <strong>Specifications:</strong>
                <ul className="spec-list">
                  {generationInfo.specifications.degreesOfFreedom !== undefined && (
                    <li>Degrees of Freedom: {generationInfo.specifications.degreesOfFreedom}</li>
                  )}
                  {generationInfo.specifications.maxReach !== undefined && (
                    <li>Max Reach: {generationInfo.specifications.maxReach.toFixed(2)}m</li>
                  )}
                  {generationInfo.specifications.totalMass !== undefined && (
                    <li>Total Mass: {generationInfo.specifications.totalMass.toFixed(1)}kg</li>
                  )}
                  {generationInfo.specifications.payloadCapacity !== undefined && (
                    <li>Payload Capacity: {generationInfo.specifications.payloadCapacity.toFixed(1)}kg</li>
                  )}
                </ul>
              </div>
            )}
            {generationInfo.validationResults && generationInfo.validationResults.length > 0 && (
              <div className="generation-section">
                <strong>Validation Status:</strong>
                <div className="validation-summary">
                  {generationInfo.validationResults.filter(r => r.status === 'pass').length > 0 && (
                    <span className="validation-pass">
                      Pass: {generationInfo.validationResults.filter(r => r.status === 'pass').length} checks passed
                    </span>
                  )}
                  {generationInfo.validationResults.filter(r => r.status === 'warning').length > 0 && (
                    <span className="validation-warning">
                      Warning: {generationInfo.validationResults.filter(r => r.status === 'warning').length} warnings
                    </span>
                  )}
                  {generationInfo.validationResults.filter(r => r.status === 'fail').length > 0 && (
                    <span className="validation-fail">
                      Fail: {generationInfo.validationResults.filter(r => r.status === 'fail').length} issues found
                    </span>
                  )}
                  {(generationInfo.structureIssues?.some(i => i.severity === 'error') || false) && (
                    <span className="validation-fail">
                      Fail: {generationInfo.structureIssues?.filter(i => i.severity === 'error').length} structural errors
                    </span>
                  )}
                </div>
                {hasIssues() && (
                  <button
                    className="fix-issues-button"
                    onClick={handleFixIssues}
                    disabled={fixing}
                  >
                    {fixing ? 'AI Analyzing & Fixing...' : 'Fix Issues with AI'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

