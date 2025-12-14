// AI CAD Generator - Generate CAD files from text descriptions
import { useState } from 'react'
import { generateCADFromPrompt, exportToSTL, exportToSTEP, exportToF3D, CADFormat, CADSpec } from '../utils/cadGenerator'
import { useStore } from '../store'
import './AICADGenerator.css'

export function AICADGenerator() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [cadSpec, setCadSpec] = useState<CADSpec | null>(null)
  const [exportFormat, setExportFormat] = useState<CADFormat>('stl')
  const setCADSpecInStore = useStore((state) => state.setCADSpec)

  const handleGenerate = async () => {
    if (!prompt.trim()) return
    
    setLoading(true)
    setGenerated(false)
    
    try {
      const spec = await generateCADFromPrompt(prompt)
      setCadSpec(spec)
      setCADSpecInStore(spec) // Store in global state for 3D preview
      setGenerated(true)
      setPrompt('')
    } catch (error) {
      console.error('Generation error:', error)
      alert('Failed to generate CAD model. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!cadSpec) return
    
    let content: string
    let filename: string
    let mimeType: string
    
    switch (exportFormat) {
      case 'stl':
        content = exportToSTL(cadSpec)
        filename = `${cadSpec.metadata?.name || 'model'}.stl`
        mimeType = 'text/plain'
        break
      case 'step':
        content = exportToSTEP(cadSpec)
        filename = `${cadSpec.metadata?.name || 'model'}.step`
        mimeType = 'text/plain'
        break
      case 'f3d':
        content = exportToF3D(cadSpec)
        filename = `${cadSpec.metadata?.name || 'model'}.f3d`
        mimeType = 'application/json'
        break
      default:
        return
    }
    
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
    
    alert(`CAD file exported as ${exportFormat.toUpperCase()}!\n\nYou can now import this into:\n- Fusion 360 (F3D)\n- SolidWorks (STEP/STL)\n- Blender (STL)\n- AutoCAD (STEP)\n- 3D Printers (STL)`)
  }

  const quickPrompts = [
    'mounting bracket 50x50mm',
    'gear wheel 30mm radius',
    'housing box 100x80x60mm',
    'cylinder shaft 20mm diameter',
    'custom mechanical part'
  ]

  return (
    <div className="ai-cad-generator">
      <div className="generator-header">
        <h3>AI CAD Generator</h3>
        <p className="generator-subtitle">Generate CAD files (F3D, STL, STEP) from text descriptions</p>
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
          placeholder="e.g., 'create a mounting bracket 50mm wide, 30mm tall, with 4 mounting holes'"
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
          {loading ? 'Generating CAD...' : 'Generate CAD Model'}
        </button>
      </div>

      {generated && cadSpec && (
        <div className="generator-success">
          <div className="generation-header">
            <h4>CAD Model Generated Successfully</h4>
          </div>
          <div className="generation-details">
            <div className="generation-section">
              <strong>Model Name:</strong>
              <p>{cadSpec.metadata?.name || 'Unnamed'}</p>
            </div>
            <div className="generation-section">
              <strong>Description:</strong>
              <p>{cadSpec.metadata?.description || 'AI-generated CAD model'}</p>
            </div>
            <div className="generation-section">
              <strong>Components:</strong>
              <p>{cadSpec.components.length} parts</p>
            </div>
            <div className="generation-section">
              <strong>Units:</strong>
              <p>{cadSpec.metadata?.units || 'mm'}</p>
            </div>
          </div>

          <div className="export-section">
            <div className="preview-note">
              <p>Model is now visible in the 3D preview on the left.</p>
            </div>
            <label className="export-label">Export Format</label>
            <div className="format-buttons">
              {(['stl', 'step', 'f3d'] as CADFormat[]).map(fmt => (
                <button
                  key={fmt}
                  className={`format-btn ${exportFormat === fmt ? 'active' : ''}`}
                  onClick={() => setExportFormat(fmt)}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
            <button className="export-button" onClick={handleExport}>
              Export {exportFormat.toUpperCase()} File
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

