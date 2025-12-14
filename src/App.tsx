import { useEffect } from 'react'
import { Canvas } from './components/Canvas'
import { Sidebar } from './components/Sidebar'
import { RightPanel } from './components/RightPanel'
import { Toolbar } from './components/Toolbar'
import { useStore } from './store'
import './App.css'

// Import tests for browser console access
import './test-features'
import './test-phase2'

function App() {
  const { project, createNewProject } = useStore()

  useEffect(() => {
    try {
      if (!project) {
        createNewProject('Untitled Project')
      }
    } catch (error) {
      console.error('Error initializing project:', error)
    }
  }, [project, createNewProject])

  try {
    return (
      <div className="app">
        <Toolbar />
        <div className="app-content">
          <Sidebar />
          <Canvas />
          <RightPanel />
        </div>
      </div>
    )
  } catch (error) {
    console.error('App render error:', error)
    return (
      <div style={{ 
        padding: '20px', 
        color: '#FFFFFF', 
        background: '#000000',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <h1 style={{ color: '#F87171', marginBottom: '16px' }}>Error Loading Application</h1>
        <p style={{ color: '#FECACA', marginBottom: '12px' }}>Please check the browser console for details.</p>
        <pre style={{ 
          color: '#FFFFFF', 
          background: 'rgba(0, 0, 0, 0.8)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          borderRadius: '8px',
          padding: '12px',
          fontSize: '12px'
        }}>{String(error)}</pre>
      </div>
    )
  }
}

export default App
