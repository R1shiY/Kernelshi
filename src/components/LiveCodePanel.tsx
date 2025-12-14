// Live Code Panel - Shows real-time generated code
import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { generateLiveCode } from '../utils/liveCodeGenerator'
import './LiveCodePanel.css'

export function LiveCodePanel() {
  const components = useStore((state) => state.components)
  const simulation = useStore((state) => state.simulation)
  const liveCode = useStore((state) => state.liveCode)
  const setLiveCode = useStore((state) => state.setLiveCode)
  const [autoUpdate, setAutoUpdate] = useState(true)

  useEffect(() => {
    if (autoUpdate) {
      const code = generateLiveCode(components, simulation.time)
      setLiveCode(code)
    }
  }, [components, simulation.time, autoUpdate, setLiveCode])

  const handleCopy = () => {
    navigator.clipboard.writeText(liveCode)
    alert('Code copied to clipboard!')
  }

  const handleDownload = () => {
    const blob = new Blob([liveCode], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'robot_live_code.ino'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="live-code-panel">
      <div className="live-code-header">
        <h3>Live Code</h3>
        <label className="toggle-switch">
          <input
            type="checkbox"
            checked={autoUpdate}
            onChange={(e) => setAutoUpdate(e.target.checked)}
          />
          <span className="toggle-slider"></span>
        </label>
      </div>
      
      <div className="live-code-controls">
        <button className="code-btn" onClick={handleCopy}>
          Copy
        </button>
        <button className="code-btn" onClick={handleDownload}>
          Download
        </button>
      </div>

      <div className="live-code-content">
        <pre className="code-preview">
          <code>{liveCode || '// Code will appear here...'}</code>
        </pre>
      </div>
    </div>
  )
}
