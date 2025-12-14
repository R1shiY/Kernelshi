// AI Design Corrections
import { Component } from '../types'

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || ''
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

export interface DesignCorrection {
  type: 'strengthen' | 'reduce_weight' | 'improve_stability' | 'optimize_joints' | 'balance' | 'fix_structure'
  targetComponentIds: string[]
  modifications: {
    scale?: { x?: number; y?: number; z?: number }
    position?: { x?: number; y?: number; z?: number }
    dimensions?: { width?: number; height?: number; depth?: number }
    addSupport?: boolean
    removeComponent?: boolean
  }
  explanation: string
  priority: 'high' | 'medium' | 'low'
  recommendations: string[]
}

export async function analyzeAndCorrectDesign(
  prompt: string,
  components: Component[]
): Promise<DesignCorrection[]> {
  try {
    const systemPrompt = `You are a robotics design expert analyzing and correcting robot designs.

Analyze the robot structure and suggest corrections based on the user's request.

Available correction types:
- strengthen: Make components more robust (increase dimensions, add supports)
- reduce_weight: Make components lighter (decrease dimensions, optimize structure)
- improve_stability: Improve balance and stability (adjust base, add counterweights)
- optimize_joints: Improve joint placement and configuration
- balance: Improve weight distribution
- fix_structure: Fix structural issues (overlaps, unsupported parts)

Return JSON array of corrections:
[
  {
    "type": "strengthen|reduce_weight|improve_stability|optimize_joints|balance|fix_structure",
    "targetComponentIds": ["id1", "id2"],
    "modifications": {
      "scale": {"x": number, "y": number, "z": number} (optional),
      "position": {"x": number, "y": number, "z": number} (optional),
      "dimensions": {"width": number, "height": number, "depth": number} (optional),
      "addSupport": boolean (optional),
      "removeComponent": boolean (optional)
    },
    "explanation": "Why this correction is needed",
    "priority": "high|medium|low"
  }
]

Current robot structure:
${JSON.stringify(components.map(c => ({
  id: c.id,
  type: c.type,
  position: { x: c.position.x, y: c.position.y, z: c.position.z },
  scale: { x: c.scale.x, y: c.scale.y, z: c.scale.z },
  dimensions: c.dimensions,
  parentId: c.parentId,
  childrenIds: c.childrenIds
})))}

Design principles:
- Base should be wide and low for stability
- Long arms need thicker bases
- Motors should be near joints
- Avoid overhanging structures
- Balance weight distribution
- Optimize for intended use case`

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' }
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const data = await response.json()
    const result = JSON.parse(data.choices[0].message.content)
    
    return Array.isArray(result.corrections) ? result.corrections : []
  } catch (error) {
    console.error('Design Correction Error:', error)
    return generateRuleBasedCorrections(prompt, components)
  }
}

function generateRuleBasedCorrections(
  prompt: string,
  components: Component[]
): DesignCorrection[] {
  const corrections: DesignCorrection[] = []
  const lower = prompt.toLowerCase()
  
  // Strengthen base
  if (lower.includes('strengthen') && lower.includes('base')) {
    const base = components.find(c => !c.parentId && c.type === 'block')
    if (base) {
      corrections.push({
        type: 'strengthen',
        targetComponentIds: [base.id],
        modifications: {
          scale: { x: base.scale.x * 1.3, y: base.scale.y * 1.2, z: base.scale.z * 1.3 }
        },
        explanation: 'Strengthening base for better stability',
        priority: 'high',
        recommendations: ['Increase base dimensions', 'Add support structures']
      })
    }
  }
  
  // Reduce weight
  if (lower.includes('reduce') && (lower.includes('weight') || lower.includes('light'))) {
    const beams = components.filter(c => c.type === 'beam')
    beams.forEach(beam => {
      corrections.push({
        type: 'reduce_weight',
        targetComponentIds: [beam.id],
        modifications: {
          scale: { x: beam.scale.x * 0.8, y: beam.scale.y * 0.8, z: beam.scale.z }
        },
        explanation: 'Reducing weight of beam components',
        priority: 'medium',
        recommendations: ['Reduce beam thickness', 'Use lighter materials']
      })
    })
  }
  
  // Improve stability
  if (lower.includes('stability') || lower.includes('stable')) {
    const base = components.find(c => !c.parentId)
    if (base) {
      corrections.push({
        type: 'improve_stability',
        targetComponentIds: [base.id],
        modifications: {
          scale: { x: base.scale.x * 1.5, y: base.scale.y, z: base.scale.z * 1.5 },
          position: { x: base.position.x, y: base.position.y * 0.5, z: base.position.z }
        },
        explanation: 'Widening base and lowering center of gravity for stability',
        priority: 'high',
        recommendations: ['Widen base platform', 'Lower center of mass', 'Add counterweights']
      })
    }
  }
  
  return corrections
}

export function applyCorrection(
  correction: DesignCorrection,
  components: Component[],
  updateComponent: (id: string, updates: Partial<Component>) => void
): void {
  correction.targetComponentIds.forEach(componentId => {
    const component = components.find(c => c.id === componentId)
    if (!component) return
    
    const updates: Partial<Component> = {}
    
    if (correction.modifications.scale) {
      const newScale = component.scale.clone()
      if (correction.modifications.scale.x !== undefined) newScale.x = correction.modifications.scale.x
      if (correction.modifications.scale.y !== undefined) newScale.y = correction.modifications.scale.y
      if (correction.modifications.scale.z !== undefined) newScale.z = correction.modifications.scale.z
      updates.scale = newScale
    }
    
    if (correction.modifications.position) {
      const newPosition = component.position.clone()
      if (correction.modifications.position.x !== undefined) newPosition.x = correction.modifications.position.x
      if (correction.modifications.position.y !== undefined) newPosition.y = correction.modifications.position.y
      if (correction.modifications.position.z !== undefined) newPosition.z = correction.modifications.position.z
      updates.position = newPosition
    }
    
    if (correction.modifications.dimensions) {
      const currentDims = component.dimensions || { width: 1, height: 1, depth: 1 }
      updates.dimensions = {
        width: correction.modifications.dimensions.width ?? currentDims.width,
        height: correction.modifications.dimensions.height ?? currentDims.height,
        depth: correction.modifications.dimensions.depth ?? currentDims.depth
      }
    }
    
    updateComponent(componentId, updates)
  })
}

