import { AIPanel } from './AIPanel'
import { IKControls } from './IKControls'
import { PathPlanning } from './PathPlanning'
import { StructureValidator } from './StructureValidator'
import { Inspector } from './Inspector'
import { LiveCodePanel } from './LiveCodePanel'
import { MotorControl } from './MotorControl'
import { RobotGenerator } from './RobotGenerator'
import { DesignCorrections } from './DesignCorrections'
import { RobotTemplates } from './RobotTemplates'
import { CodeExportPanel } from './CodeExportPanel'
import { SimulationValidationPanel } from './SimulationValidationPanel'
import { ProjectSharingPanel } from './ProjectSharingPanel'
import { AICADGenerator } from './AICADGenerator'
import { CADConverter } from './CADConverter'
import { useState } from 'react'
import './RightPanel.css'

export function RightPanel() {
  const [activeTab, setActiveTab] = useState<'cad' | 'convert' | 'generate' | 'ai' | 'inspector' | 'code' | 'export' | 'validate' | 'share' | 'templates'>('cad')

  return (
    <div className="right-panel">
      <div className="right-panel-tabs">
        <button
          className={`tab-button ${activeTab === 'cad' ? 'active' : ''}`}
          onClick={() => setActiveTab('cad')}
          title="AI CAD Generator"
        >
          <span>CAD</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'convert' ? 'active' : ''}`}
          onClick={() => setActiveTab('convert')}
          title="CAD Converter"
        >
          <span>Convert</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'generate' ? 'active' : ''}`}
          onClick={() => setActiveTab('generate')}
          title="Generate Robot"
        >
          <span>Gen</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'templates' ? 'active' : ''}`}
          onClick={() => setActiveTab('templates')}
          title="Templates"
        >
          <span>Tmpl</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
          title="AI Assistant"
        >
          <span>AI</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'inspector' ? 'active' : ''}`}
          onClick={() => setActiveTab('inspector')}
          title="Inspector"
        >
          <span>Props</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'code' ? 'active' : ''}`}
          onClick={() => setActiveTab('code')}
          title="Live Code"
        >
          <span>Code</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'export' ? 'active' : ''}`}
          onClick={() => setActiveTab('export')}
          title="Export Code"
        >
          <span>Exp</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'validate' ? 'active' : ''}`}
          onClick={() => setActiveTab('validate')}
          title="Validation"
        >
          <span>Valid</span>
        </button>
        <button
          className={`tab-button ${activeTab === 'share' ? 'active' : ''}`}
          onClick={() => setActiveTab('share')}
          title="Share Project"
        >
          <span>Share</span>
        </button>
      </div>

      <div className="right-panel-content">
        {activeTab === 'cad' && (
          <div className="right-panel-section">
            <AICADGenerator />
          </div>
        )}
        {activeTab === 'convert' && (
          <div className="right-panel-section">
            <CADConverter />
          </div>
        )}
        {activeTab === 'generate' && (
          <div className="right-panel-section">
            <RobotGenerator />
            <DesignCorrections />
          </div>
        )}
        {activeTab === 'templates' && (
          <div className="right-panel-section">
            <RobotTemplates />
          </div>
        )}
        {activeTab === 'ai' && (
          <div className="right-panel-section">
            <AIPanel />
            <IKControls />
            <PathPlanning />
            <StructureValidator />
            <MotorControl />
          </div>
        )}
        {activeTab === 'inspector' && (
          <div className="right-panel-section">
            <Inspector />
          </div>
        )}
        {activeTab === 'code' && (
          <div className="right-panel-section">
            <LiveCodePanel />
          </div>
        )}
        {activeTab === 'export' && (
          <div className="right-panel-section">
            <CodeExportPanel />
          </div>
        )}
        {activeTab === 'validate' && (
          <div className="right-panel-section">
            <SimulationValidationPanel />
          </div>
        )}
        {activeTab === 'share' && (
          <div className="right-panel-section">
            <ProjectSharingPanel />
          </div>
        )}
      </div>
    </div>
  )
}
