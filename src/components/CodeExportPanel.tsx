// Multi-Format Code Export Panel
import { useState } from 'react'
import { useStore } from '../store'
import { exportCodeMultiFormat, ExportFormat, getFileExtension, ExportOptions } from '../utils/multiCodeExport'
import { mapComponentsToHardware, generateHardwareAbstractionCode, SUPPORTED_PLATFORMS } from '../utils/hardwareCompatibility'
import './CodeExportPanel.css'

export function CodeExportPanel() {
  const components = useStore((state) => state.components)
  const [format, setFormat] = useState<ExportFormat>('arduino')
  const [platform, setPlatform] = useState(SUPPORTED_PLATFORMS[0])
  const [includeComments, setIncludeComments] = useState(true)
  const [includeStructure, setIncludeStructure] = useState(true)
  const [includeHardwareLayer, setIncludeHardwareLayer] = useState(false)

  const handleExport = () => {
    if (components.length === 0) {
      alert('No components to export')
      return
    }

    const options: ExportOptions = {
      format,
      includeComments,
      includeStructure,
      hardwarePlatform: platform.name
    }

    let code = exportCodeMultiFormat(components, options)

    // Add hardware abstraction layer if requested
    if (includeHardwareLayer) {
      const { motors, sensors } = mapComponentsToHardware(components, platform)
      const hardwareCode = generateHardwareAbstractionCode(motors, sensors, platform)
      code = hardwareCode + '\n\n// Application Code\n' + code
    }

    // Download
    const extension = getFileExtension(format)
    const blob = new Blob([code], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `robot_control.${extension}`
    link.click()
    URL.revokeObjectURL(url)

    alert(`Code exported as ${format.toUpperCase()} format`)
  }

  return (
    <div className="code-export-panel">
      <div className="export-header">
        <h3>Code Export</h3>
        <p className="export-subtitle">Export code for real hardware</p>
      </div>

      <div className="export-format-selector">
        <label className="export-label">Format</label>
        <div className="format-buttons">
          {(['arduino', 'ros', 'cpp', 'python'] as ExportFormat[]).map(fmt => (
            <button
              key={fmt}
              className={`format-btn ${format === fmt ? 'active' : ''}`}
              onClick={() => setFormat(fmt)}
            >
              {fmt.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="export-platform-selector">
        <label className="export-label">Hardware Platform</label>
        <select
          className="platform-select"
          value={platform.name}
          onChange={(e) => {
            const selected = SUPPORTED_PLATFORMS.find(p => p.name === e.target.value)
            if (selected) setPlatform(selected)
          }}
        >
          {SUPPORTED_PLATFORMS.map(p => (
            <option key={p.name} value={p.name}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="export-options">
        <label className="export-checkbox">
          <input
            type="checkbox"
            checked={includeComments}
            onChange={(e) => setIncludeComments(e.target.checked)}
          />
          <span>Include Comments</span>
        </label>
        <label className="export-checkbox">
          <input
            type="checkbox"
            checked={includeStructure}
            onChange={(e) => setIncludeStructure(e.target.checked)}
          />
          <span>Include Structure Info</span>
        </label>
        <label className="export-checkbox">
          <input
            type="checkbox"
            checked={includeHardwareLayer}
            onChange={(e) => setIncludeHardwareLayer(e.target.checked)}
          />
          <span>Include Hardware Abstraction Layer</span>
        </label>
      </div>

      <button className="export-button" onClick={handleExport}>
        Export Code
      </button>

      <div className="export-info">
        <p className="info-text">
          Format: <strong>{format.toUpperCase()}</strong>
        </p>
        <p className="info-text">
          Platform: <strong>{platform.name}</strong>
        </p>
        <p className="info-text">
          Motors: <strong>{components.filter(c => c.type === 'motor').length}</strong>
        </p>
      </div>
    </div>
  )
}

