// Project Sharing Panel
import { useState, useEffect } from 'react'
import { useStore } from '../store'
import { shareProject, copyShareLink, getShareIdFromURL, loadSharedProject, generateProjectPreview } from '../utils/projectSharing'
import './ProjectSharingPanel.css'

export function ProjectSharingPanel() {
  const project = useStore((state) => state.project)
  const loadProject = useStore((state) => state.loadProject)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    // Check if URL has share parameter
    const shareId = getShareIdFromURL()
    if (shareId) {
      const sharedProject = loadSharedProject(shareId)
      if (sharedProject) {
        loadProject(sharedProject)
        alert('Shared project loaded!')
      }
    }
  }, [loadProject])

  const handleShare = async () => {
    if (!project) {
      alert('No project to share')
      return
    }

    setLoading(true)
    try {
      const shareable = await shareProject(project)
      setShareUrl(shareable.url)
    } catch (error) {
      console.error('Sharing error:', error)
      alert('Failed to generate share link')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = async () => {
    if (!shareUrl) return

    const success = await copyShareLink(shareUrl)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      alert('Failed to copy link')
    }
  }

  if (!project) {
    return (
      <div className="project-sharing-panel">
        <div className="sharing-header">
          <h3>Project Sharing</h3>
          <p className="sharing-subtitle">No project to share</p>
        </div>
      </div>
    )
  }

  const preview = generateProjectPreview(project)

  return (
    <div className="project-sharing-panel">
      <div className="sharing-header">
        <h3>Project Sharing</h3>
        <p className="sharing-subtitle">Share your robot project with others</p>
      </div>

      <div className="project-preview">
        <h4 className="preview-title">Project Preview</h4>
        <div className="preview-info">
          <div className="preview-row">
            <span className="preview-label">Name:</span>
            <span className="preview-value">{preview.name}</span>
          </div>
          <div className="preview-row">
            <span className="preview-label">Components:</span>
            <span className="preview-value">{preview.componentCount}</span>
          </div>
          <div className="preview-row">
            <span className="preview-label">Motors:</span>
            <span className="preview-value">{preview.motorCount}</span>
          </div>
          <div className="preview-row">
            <span className="preview-label">Joints:</span>
            <span className="preview-value">{preview.jointCount}</span>
          </div>
        </div>
      </div>

      {!shareUrl ? (
        <button
          className="share-button"
          onClick={handleShare}
          disabled={loading}
        >
          {loading ? 'Generating Link...' : 'Generate Share Link'}
        </button>
      ) : (
        <div className="share-link-section">
          <div className="share-link-container">
            <input
              type="text"
              className="share-link-input"
              value={shareUrl}
              readOnly
            />
            <button
              className="copy-button"
              onClick={handleCopy}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="share-info">
            Share this link with others. They can load your project by opening the link.
          </p>
        </div>
      )}
    </div>
  )
}

