import { useRef } from 'react'
import { useStore } from '../store'
import { exportCode } from '../utils/codeExport'
import './Toolbar.css'

export function Toolbar() {
  const { project, createNewProject, loadProject } = useStore()
  const simulation = useStore((state) => state.simulation)
  const setSimulationState = useStore((state) => state.setSimulationState)
  const components = useStore((state) => state.components)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleNewProject = () => {
    const name = prompt('Enter project name:', 'Untitled Project')
    if (name) {
      createNewProject(name)
    }
  }

  const handleSaveProject = () => {
    if (!project) return

    const dataStr = JSON.stringify(project, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${project.name.replace(/\s+/g, '_')}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleLoadProject = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const projectData = JSON.parse(event.target?.result as string)
        // Validate project structure
        if (!projectData.name || !Array.isArray(projectData.components)) {
          throw new Error('Invalid project format')
        }
        loadProject(projectData)
      } catch (error) {
        alert('Failed to load project file. Please ensure it is a valid Kernel IDE project file.')
        console.error(error)
      }
    }
    reader.onerror = () => {
      alert('Error reading project file')
    }
    reader.readAsText(file)
    e.target.value = '' // Reset input
  }

  const handleExportCode = () => {
    if (components.length === 0) {
      alert('No components to export')
      return
    }
    exportCode(components)
  }

  const handleStartSimulation = () => {
    setSimulationState({ isRunning: true, isPaused: false })
  }

  const handlePauseSimulation = () => {
    setSimulationState({ isPaused: !simulation.isPaused })
  }

  const handleResetSimulation = () => {
    setSimulationState({ isRunning: false, isPaused: false, time: 0 })
    // Reload project to reset positions
    if (project) {
      loadProject(project)
    }
  }

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <button className="toolbar-button" onClick={handleNewProject}>
          New
        </button>
        <button className="toolbar-button" onClick={handleSaveProject} disabled={!project}>
          Save
        </button>
        <button className="toolbar-button" onClick={handleLoadProject}>
          Load
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>

      <div className="toolbar-section">
        <button
          className="toolbar-button primary"
          onClick={handleStartSimulation}
          disabled={simulation.isRunning && !simulation.isPaused}
        >
          ▶ Start
        </button>
        <button
          className="toolbar-button"
          onClick={handlePauseSimulation}
          disabled={!simulation.isRunning}
        >
          {simulation.isPaused ? '▶ Resume' : '⏸ Pause'}
        </button>
        <button className="toolbar-button" onClick={handleResetSimulation}>
          ⏹ Reset
        </button>
      </div>

      <div className="toolbar-section">
        <button className="toolbar-button" onClick={handleExportCode} disabled={components.length === 0}>
          Export Code
        </button>
      </div>

      <div className="toolbar-section toolbar-title">
        <h1>Kernel IDE</h1>
        {project && <span className="project-name">{project.name}</span>}
      </div>
    </div>
  )
}
