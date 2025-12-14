// AI Design Corrections Panel
import { useState } from 'react'
import { useStore } from '../store'
import { analyzeAndCorrectDesign, applyCorrection, DesignCorrection } from '../services/designCorrections'
import './DesignCorrections.css'

export function DesignCorrections() {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [corrections, setCorrections] = useState<DesignCorrection[]>([])
  const components = useStore((state) => state.components)
  const updateComponent = useStore((state) => state.updateComponent)

  const handleAnalyze = async () => {
    if (!prompt.trim()) return
    
    setLoading(true)
    try {
      const results = await analyzeAndCorrectDesign(prompt, components)
      setCorrections(results)
    } catch (error) {
      console.error('Analysis error:', error)
      alert('Failed to analyze design. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleApplyCorrection = (correction: DesignCorrection) => {
    applyCorrection(correction, components, updateComponent)
    setCorrections(corrections.filter(c => c !== correction))
    alert(`Applied correction: ${correction.explanation}`)
  }

  const quickPrompts = [
    'strengthen the base',
    'reduce weight',
    'improve stability',
    'optimize joints',
    'fix structure'
  ]

  return (
    <div className="design-corrections">
      <div className="corrections-header">
        <h3>Design Corrections</h3>
        <p className="corrections-subtitle">AI-powered design improvements</p>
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

      <div className="corrections-input-group">
        <input
          type="text"
          className="corrections-input"
          placeholder="e.g., 'strengthen the base', 'reduce weight'"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleAnalyze()}
          disabled={loading}
        />
        <button
          className="corrections-button"
          onClick={handleAnalyze}
          disabled={loading || !prompt.trim()}
        >
          {loading ? 'Analyzing...' : 'Analyze'}
        </button>
      </div>

      {corrections.length > 0 && (
        <div className="corrections-list">
          <h4>Suggested Corrections</h4>
          {corrections.map((correction, i) => (
            <div key={i} className={`correction-item ${correction.priority}`}>
              <div className="correction-header-item">
                <span className="correction-type">{correction.type}</span>
                <span className={`correction-priority ${correction.priority}`}>
                  {correction.priority}
                </span>
              </div>
              <p className="correction-explanation">{correction.explanation}</p>
              {correction.recommendations.length > 0 && (
                <ul className="correction-recommendations">
              {correction.recommendations.map((rec: string, j: number) => (
                <li key={j}>{rec}</li>
              ))}
                </ul>
              )}
              <button
                className="correction-apply-btn"
                onClick={() => handleApplyCorrection(correction)}
              >
                Apply
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

