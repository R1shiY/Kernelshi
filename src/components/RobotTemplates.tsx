// Robot Templates Panel
import { useStore } from '../store'
import { ROBOT_TEMPLATES, loadTemplate } from '../utils/robotTemplates'
import './RobotTemplates.css'

export function RobotTemplates() {
  const addComponent = useStore((state) => state.addComponent)
  const clearProject = useStore((state) => state.clearProject)
  const createNewProject = useStore((state) => state.createNewProject)

  const handleLoadTemplate = (templateId: string) => {
    const components = loadTemplate(templateId)
    if (!components) {
      alert('Failed to load template')
      return
    }

    // Clear and create new project
    clearProject()
    const template = ROBOT_TEMPLATES.find(t => t.id === templateId)
    createNewProject(template?.name || 'Template Robot')

    // Add all components
    components.forEach(comp => addComponent(comp))

    alert(`Loaded template: ${template?.name}`)
  }

  const templatesByCategory = {
    arm: ROBOT_TEMPLATES.filter(t => t.category === 'arm'),
    rover: ROBOT_TEMPLATES.filter(t => t.category === 'rover'),
    gripper: ROBOT_TEMPLATES.filter(t => t.category === 'gripper'),
    walker: ROBOT_TEMPLATES.filter(t => t.category === 'walker')
  }

  return (
    <div className="robot-templates">
      <div className="templates-header">
        <h3>Robot Templates</h3>
        <p className="templates-subtitle">Pre-built robot configurations</p>
      </div>

      {Object.entries(templatesByCategory).map(([category, templates]) => (
        templates.length > 0 && (
          <div key={category} className="template-category">
            <h4 className="category-title">{category.toUpperCase()}</h4>
            <div className="templates-grid">
              {templates.map(template => (
                <div key={template.id} className="template-card">
                  <div className="template-info">
                    <h5 className="template-name">{template.name}</h5>
                    <p className="template-description">{template.description}</p>
                    <div className="template-stats">
                      <span>{template.components.length} components</span>
                      <span>{template.components.filter(c => c.type === 'motor').length} motors</span>
                    </div>
                  </div>
                  <button
                    className="template-load-btn"
                    onClick={() => handleLoadTemplate(template.id)}
                  >
                    Load Template
                  </button>
                </div>
              ))}
            </div>
          </div>
        )
      ))}
    </div>
  )
}

