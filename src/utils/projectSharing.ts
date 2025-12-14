// Project Sharing - Generate shareable links
import { Project } from '../types'

// const SHARE_API_BASE = 'https://api.jsonbin.io/v3/b' // Using JSONBin.io as example
// const SHARE_API_KEY = 'your-api-key-here' // Would be set in environment

export interface ShareableProject {
  id: string
  url: string
  expiresAt?: number
  viewCount: number
}

/**
 * Generate a shareable link for a project
 */
export async function shareProject(project: Project): Promise<ShareableProject> {
  try {
    // In a real implementation, this would upload to a service like JSONBin, Firebase, etc.
    // For now, we'll use localStorage and generate a local shareable format
    
    const shareId = generateShareId()
    const shareData = {
      project,
      createdAt: Date.now(),
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days
    }
    
    // Store in localStorage (in production, this would be on a server)
    localStorage.setItem(`share_${shareId}`, JSON.stringify(shareData))
    
    // Generate shareable URL
    const url = `${window.location.origin}${window.location.pathname}?share=${shareId}`
    
    return {
      id: shareId,
      url,
      expiresAt: shareData.expiresAt,
      viewCount: 0
    }
  } catch (error) {
    console.error('Project sharing error:', error)
    throw error
  }
}

/**
 * Load a project from a shareable link
 */
export function loadSharedProject(shareId: string): Project | null {
  try {
    const shareDataStr = localStorage.getItem(`share_${shareId}`)
    if (!shareDataStr) return null
    
    const shareData = JSON.parse(shareDataStr)
    
    // Check expiration
    if (shareData.expiresAt && Date.now() > shareData.expiresAt) {
      localStorage.removeItem(`share_${shareId}`)
      return null
    }
    
    return shareData.project
  } catch (error) {
    console.error('Error loading shared project:', error)
    return null
  }
}

/**
 * Generate a unique share ID
 */
function generateShareId(): string {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15)
}

/**
 * Copy shareable link to clipboard
 */
export async function copyShareLink(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url)
    return true
  } catch (error) {
    console.error('Failed to copy link:', error)
    // Fallback for older browsers
    const textArea = document.createElement('textarea')
    textArea.value = url
    textArea.style.position = 'fixed'
    textArea.style.opacity = '0'
    document.body.appendChild(textArea)
    textArea.select()
    try {
      document.execCommand('copy')
      document.body.removeChild(textArea)
      return true
    } catch (err) {
      document.body.removeChild(textArea)
      return false
    }
  }
}

/**
 * Generate preview data for sharing
 */
export function generateProjectPreview(project: Project): {
  name: string
  componentCount: number
  motorCount: number
  jointCount: number
  createdAt: string
  thumbnail?: string
} {
  const motors = project.components.filter(c => c.type === 'motor')
  const joints = project.components.filter(c => 
    c.type === 'rotationalJoint' || c.type === 'fixedJoint'
  )
  
  return {
    name: project.name,
    componentCount: project.components.length,
    motorCount: motors.length,
    jointCount: joints.length,
    createdAt: new Date(project.createdAt).toISOString(),
    thumbnail: undefined // Could generate a canvas thumbnail
  }
}

/**
 * Check if current URL has a share parameter
 */
export function getShareIdFromURL(): string | null {
  const params = new URLSearchParams(window.location.search)
  return params.get('share')
}

