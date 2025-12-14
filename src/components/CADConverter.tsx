// CAD File Converter - Convert between CAD formats
import { useState } from 'react'
import { convertCADFile, CADFormat } from '../utils/cadGenerator'
import './CADConverter.css'

export function CADConverter() {
  const [file, setFile] = useState<File | null>(null)
  const [fromFormat, setFromFormat] = useState<CADFormat>('stl')
  const [toFormat, setToFormat] = useState<CADFormat>('step')
  const [loading, setLoading] = useState(false)
  const [fileContent, setFileContent] = useState<string>('')

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return
    
    setFile(selectedFile)
    
    // Detect format from extension
    const ext = selectedFile.name.split('.').pop()?.toLowerCase()
    if (ext === 'stl') setFromFormat('stl')
    else if (ext === 'step') setFromFormat('step')
    else if (ext === 'f3d') setFromFormat('f3d')
    
    // Read file content
    const text = await selectedFile.text()
    setFileContent(text)
  }

  const handleConvert = async () => {
    if (!file || !fileContent) {
      alert('Please select a file first')
      return
    }
    
    if (fromFormat === toFormat) {
      alert('Source and target formats are the same')
      return
    }
    
    setLoading(true)
    try {
      const converted = await convertCADFile(fileContent, fromFormat, toFormat)
      
      // Download converted file
      const blob = new Blob([converted], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${file.name.split('.')[0]}.${toFormat}`
      link.click()
      URL.revokeObjectURL(url)
      
      alert(`File converted successfully!\n\n${fromFormat.toUpperCase()} → ${toFormat.toUpperCase()}`)
    } catch (error) {
      console.error('Conversion error:', error)
      alert(`Failed to convert file: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="cad-converter">
      <div className="converter-header">
        <h3>CAD File Converter</h3>
        <p className="converter-subtitle">Convert between F3D, STL, and STEP formats</p>
      </div>

      <div className="file-upload-section">
        <label className="file-upload-label">
          <input
            type="file"
            accept=".stl,.step,.f3d"
            onChange={handleFileSelect}
            className="file-input"
          />
          <span className="file-upload-button">
            {file ? file.name : 'Select CAD File'}
          </span>
        </label>
        {file && (
          <div className="file-info">
            <p>Size: {(file.size / 1024).toFixed(2)} KB</p>
          </div>
        )}
      </div>

      <div className="conversion-section">
        <div className="format-selector">
          <label className="export-label">From Format</label>
          <select
            className="format-select"
            value={fromFormat}
            onChange={(e) => setFromFormat(e.target.value as CADFormat)}
          >
            <option value="stl">STL</option>
            <option value="step">STEP</option>
            <option value="f3d">F3D</option>
          </select>
        </div>

        <div className="conversion-arrow">→</div>

        <div className="format-selector">
          <label className="export-label">To Format</label>
          <select
            className="format-select"
            value={toFormat}
            onChange={(e) => setToFormat(e.target.value as CADFormat)}
          >
            <option value="stl">STL</option>
            <option value="step">STEP</option>
            <option value="f3d">F3D</option>
          </select>
        </div>
      </div>

      <button
        className="convert-button"
        onClick={handleConvert}
        disabled={!file || loading || fromFormat === toFormat}
      >
        {loading ? 'Converting...' : 'Convert File'}
      </button>

      <div className="converter-info">
        <h4>Supported Conversions:</h4>
        <ul>
          <li>STL ↔ STEP</li>
          <li>STL ↔ F3D</li>
          <li>STEP ↔ F3D</li>
        </ul>
        <p className="info-note">
          Note: Complex geometries may require manual adjustment after conversion.
        </p>
      </div>
    </div>
  )
}

