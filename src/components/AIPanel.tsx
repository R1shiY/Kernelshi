import { useState } from 'react'
import { useStore } from '../store'
import { processAICommand, generateAutonomousBehavior } from '../services/aiService'
import { Vector3 } from 'three'
import { createBlock, createBeam, createFixedJoint, createRotationalJoint, createMotor } from '../store'
import './AIPanel.css'

export function AIPanel() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [behaviorGoal, setBehaviorGoal] = useState('')
  const components = useStore((state) => state.components)
  const selectedComponentId = useStore((state) => state.selectedComponentId)
  const addComponent = useStore((state) => state.addComponent)
  const updateComponent = useStore((state) => state.updateComponent)
  const setAutonomousBehavior = useStore((state) => state.setAutonomousBehavior)

  const handleAICommand = async () => {
    if (!prompt.trim()) return
    
    setLoading(true)
    try {
      const response = await processAICommand(prompt, components, selectedComponentId || undefined)
      
      // Execute commands
      for (const command of response.commands) {
        if (command.type === 'add') {
          const position = command.position 
            ? new Vector3(command.position.x, command.position.y, command.position.z)
            : new Vector3((Math.random() - 0.5) * 5, 2, (Math.random() - 0.5) * 5)
          
          let newComponent
          switch (command.componentType) {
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
              continue
          }
          
          addComponent(newComponent)
        } else if (command.type === 'modify' && selectedComponentId) {
          updateComponent(selectedComponentId, command.modifications || {})
        }
      }
      
      alert(`✅ ${response.explanation}`)
      setPrompt('')
    } catch (error) {
      console.error('AI Command Error:', error)
      alert('Failed to process AI command. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateBehavior = async () => {
    if (!behaviorGoal.trim()) return
    
    setLoading(true)
    try {
      const result = await generateAutonomousBehavior(components, behaviorGoal)
      setAutonomousBehavior({ active: true, sequence: result.sequence })
      alert(`✅ Generated behavior sequence with ${result.sequence.length} steps`)
      setBehaviorGoal('')
    } catch (error) {
      console.error('Behavior Generation Error:', error)
      alert('Failed to generate behavior. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const quickCommands = [
    { label: 'Add Arm', prompt: 'add an arm with 3 joints' },
    { label: 'Extend Selected', prompt: 'extend this piece by 50%' },
    { label: 'Add Motor', prompt: 'add a motor at the selected position' },
    { label: 'Fix Overlaps', prompt: 'fix overlapping parts' },
  ]

  return (
    <div className="ai-panel">
      <div className="ai-panel-header">
        <h3>AI Assistant</h3>
      </div>
      
      <div className="ai-section">
        <h4>Natural Language Commands</h4>
        <div className="quick-commands">
          {quickCommands.map((cmd, i) => (
            <button
              key={i}
              className="quick-command-btn"
              onClick={() => setPrompt(cmd.prompt)}
            >
              {cmd.label}
            </button>
          ))}
        </div>
        <div className="ai-input-group">
          <input
            type="text"
            className="ai-input"
            placeholder="e.g., 'add an arm', 'extend this piece', 'add motor here'"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAICommand()}
          />
          <button
            className="ai-button"
            onClick={handleAICommand}
            disabled={loading || !prompt.trim()}
          >
            {loading ? 'Processing...' : 'Execute'}
          </button>
        </div>
      </div>

      <div className="ai-section">
        <h4>Autonomous Behavior</h4>
        <div className="ai-input-group">
          <input
            type="text"
            className="ai-input"
            placeholder="e.g., 'wave arm', 'pick and place', 'walk forward'"
            value={behaviorGoal}
            onChange={(e) => setBehaviorGoal(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleGenerateBehavior()}
          />
          <button
            className="ai-button"
            onClick={handleGenerateBehavior}
            disabled={loading || !behaviorGoal.trim()}
          >
            {loading ? 'Processing...' : 'Generate'}
          </button>
        </div>
      </div>
    </div>
  )
}
