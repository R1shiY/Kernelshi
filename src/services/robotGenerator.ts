// Professional Robot Generation from Text Prompt - Production-Ready Robotics
import { Component } from '../types'
import { Vector3, Euler } from 'three'
import { createBlock, createBeam, createFixedJoint, createRotationalJoint, createMotor } from '../store'
import { ValidationResult, analyzeStability } from '../utils/simulationValidation'
import { ValidationIssue } from '../utils/structureValidator'
import { DesignCorrection, applyCorrection } from './designCorrections'

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || ''
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

export interface RobotGenerationSpec {
  components: Array<{
    id?: string // Optional ID for component reference
    type: 'block' | 'beam' | 'fixedJoint' | 'rotationalJoint' | 'motor'
    position: { x: number; y: number; z: number }
    rotation?: { x: number; y: number; z: number }
    scale?: { x: number; y: number; z: number }
    parentId?: string
    motorSpeed?: number
    dimensions?: { width: number; height: number; depth: number }
    jointAxis?: { x: number; y: number; z: number }
    jointLimits?: { min: number; max: number }
  }>
  explanation: string
  structure: string
  specifications?: {
    totalMass?: number
    maxReach?: number
    degreesOfFreedom?: number
    payloadCapacity?: number
  }
}

export async function generateRobotFromPrompt(prompt: string): Promise<RobotGenerationSpec> {
  try {
    const systemPrompt = `You are a senior robotics engineer with 15+ years of experience designing production-ready, deployable robots for industrial and research applications. Your designs must be structurally sound, mechanically feasible, and ready for real-world deployment.

CRITICAL DESIGN REQUIREMENTS FOR DEPLOYABLE ROBOTS:

1. STRUCTURAL INTEGRITY:
   - Base must be wide enough for stability (minimum 1.5x robot height for mobile robots, 2x for manipulators)
   - Base components: y=0.25-0.5 (ground clearance for mobile, solid foundation for fixed)
   - All components must have realistic aspect ratios (avoid extreme dimensions)
   - Links/beams: length-to-width ratio should be 3:1 to 8:1 (realistic structural members)
   - Blocks: aspect ratios should be 1:1 to 3:1 (avoid paper-thin or needle-like shapes)

2. REALISTIC DIMENSIONS (in meters):
   - Base blocks: width 0.3-2.0m, height 0.1-0.5m, depth 0.3-2.0m
   - Link beams: width 0.05-0.15m, height 0.05-0.15m, length 0.2-1.5m
   - Joints: diameter 0.08-0.25m (proportional to load)
   - Motors: diameter 0.1-0.3m (size based on torque requirements)
   - Gripper fingers: width 0.02-0.05m, length 0.05-0.2m

3. MECHANICAL DESIGN PRINCIPLES:
   - Joints MUST be placed at connection points between links
   - Motors MUST be co-located with rotational joints (motors drive joints)
   - Parent-child hierarchy: base → joint → link → joint → link (proper kinematic chain)
   - Fixed joints for rigid connections, rotational joints for DOF
   - Each rotational joint requires exactly one motor
   - Joint axes should be logical (Y-axis for vertical rotation, X/Z for horizontal)

4. MOTOR SPECIFICATIONS:
   - Motor speeds: 0.5-3.0 rad/s (realistic servo/stepper speeds)
   - Base motors (mobile): 1.5-2.5 rad/s
   - Joint motors (manipulators): 0.8-2.0 rad/s
   - Gripper motors: 1.0-2.0 rad/s
   - Motor position MUST match joint position exactly

5. STABILITY & BALANCE:
   - Center of mass must project within support polygon
   - Base width should be 1.5-3x the height of the tallest component
   - Counterbalance heavy end-effectors with base weight
   - Mobile robots: low center of mass (<0.3m for stability)

6. KINEMATIC CHAINS:
   - Proper serial chain: base → joint1 → link1 → joint2 → link2 → ...
   - Each link connects exactly two joints (or joint to end-effector)
   - No floating components (everything connected)
   - Clear parent-child relationships using parentId

7. ROBOT-SPECIFIC GUIDELINES:

   MANIPULATOR ARMS:
   - Base: 0.4-0.8m wide, 0.3-0.6m tall, 0.4-0.8m deep
   - Links: 0.3-1.2m length, 0.08-0.15m cross-section
   - Joint spacing: 0.4-1.5m (prevents self-collision)
   - End-effector: 0.1-0.3m size
   - 3-7 DOF typical (more DOF = more complex, ensure stability)

   MOBILE ROBOTS (ROVERS):
   - Base: 0.6-1.5m wide, 0.2-0.4m tall, 0.8-2.0m long
   - Wheels: 0.15-0.4m diameter, positioned at corners
   - Wheel clearance: 0.05-0.15m from ground
   - 4 wheels standard (6 for heavy-duty)
   - Motors at wheel axles

   GRIPPERS:
   - Base mount: 0.1-0.2m
   - Fingers: 2-4 fingers, 0.05-0.15m length
   - Opening width: 0.05-0.2m
   - Motor for opening/closing mechanism

   QUADRUPED/HEXAPOD WALKERS:
   - Body: 0.4-1.0m wide, 0.2-0.4m tall, 0.6-1.2m long
   - Legs: 0.3-0.8m length (thigh + shank)
   - Hip joints: 0.15-0.3m spacing
   - Each leg: hip joint + thigh + knee joint + shank
   - 2 motors per leg (hip + knee)

8. COMPONENT IDENTIFIERS:
   - Use descriptive IDs: "base", "joint_1", "link_1", "motor_1", "wheel_fl" (front-left)
   - parentId references must match component IDs exactly
   - First component is always base (no parentId)

9. JSON OUTPUT FORMAT:
{
  "components": [
    {
      "type": "block|beam|fixedJoint|rotationalJoint|motor",
      "position": {"x": number, "y": number, "z": number},
      "rotation": {"x": number, "y": number, "z": number} (radians, optional),
      "scale": {"x": number, "y": number, "z": number} (optional, default 1),
      "dimensions": {"width": number, "height": number, "depth": number} (REQUIRED for blocks/beams),
      "parentId": "component_id" (REQUIRED for all except base),
      "motorSpeed": number (REQUIRED for motors, 0.5-3.0),
      "jointAxis": {"x": 0, "y": 1, "z": 0} (optional, for rotational joints),
      "jointLimits": {"min": -3.14, "max": 3.14} (optional, radians)
    }
  ],
  "explanation": "Professional description of robot type, capabilities, and use cases",
  "structure": "Detailed kinematic structure, DOF count, and design rationale",
  "specifications": {
    "totalMass": number (kg, estimated),
    "maxReach": number (meters),
    "degreesOfFreedom": number,
    "payloadCapacity": number (kg, estimated)
  }
}

VALIDATION CHECKLIST (your design must pass):
✓ All components have realistic dimensions
✓ Base is wide enough for stability
✓ All joints have motors (if rotational)
✓ Proper parent-child hierarchy
✓ No overlapping components (minimum 0.05m clearance)
✓ Center of mass within support polygon
✓ Motor speeds are realistic (0.5-3.0 rad/s)
✓ Joint axes are logical

Generate a production-ready, deployable robot design that follows these engineering principles.`

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Design a professional, deployable robot: ${prompt}\n\nEnsure all dimensions are realistic, structure is stable, and motors are properly configured. Make the design visually impressive and production-ready.` }
        ],
        temperature: 0.2, // Lower temperature for more consistent, professional output
        response_format: { type: 'json_object' },
        max_tokens: 4000
      })
    })

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const data = await response.json()
    let spec: RobotGenerationSpec = JSON.parse(data.choices[0].message.content)
    
    // Validate and refine the generated spec
    spec = validateAndRefineSpec(spec)
    
    return spec
  } catch (error) {
    console.error('Robot Generation Error:', error)
    const errorMessage = error instanceof Error ? error.message : String(error)
    
    // If API key is missing, provide helpful error
    if (errorMessage.includes('API key') || errorMessage.includes('401') || errorMessage.includes('403')) {
      console.warn('OpenAI API key issue, using enhanced template generation')
    }
    
    // Fallback to enhanced template-based generation
    return generateFromTemplate(prompt)
  }
}

/**
 * Validate and refine robot specification for deployability
 */
function validateAndRefineSpec(spec: RobotGenerationSpec): RobotGenerationSpec {
  const refined = { ...spec }
  const componentMap = new Map<string, any>()
  
  // Build component map and assign IDs
  refined.components = refined.components.map((comp, idx) => {
    const id = comp.type + '_' + idx
    componentMap.set(id, { ...comp, id })
    return { ...comp, id }
  })
  
  // Ensure base is at ground level
  const baseComponent = refined.components.find(c => !c.parentId)
  if (baseComponent) {
    baseComponent.position.y = Math.max(0.25, Math.min(0.5, baseComponent.position.y))
  }
  
  // Validate dimensions
  refined.components = refined.components.map(comp => {
    const validated = { ...comp }
    
    // Ensure realistic dimensions
    if (comp.type === 'block' && comp.dimensions) {
      validated.dimensions = {
        width: Math.max(0.1, Math.min(3.0, comp.dimensions.width || 1.0)),
        height: Math.max(0.1, Math.min(2.0, comp.dimensions.height || 1.0)),
        depth: Math.max(0.1, Math.min(3.0, comp.dimensions.depth || 1.0))
      }
    } else if (comp.type === 'beam' && comp.dimensions) {
      validated.dimensions = {
        width: Math.max(0.05, Math.min(0.2, comp.dimensions.width || 0.1)),
        height: Math.max(0.05, Math.min(0.2, comp.dimensions.height || 0.1)),
        depth: Math.max(0.2, Math.min(2.0, comp.dimensions.depth || 1.0))
      }
    }
    
    // Validate motor speeds
    if (comp.type === 'motor' && comp.motorSpeed !== undefined) {
      validated.motorSpeed = Math.max(0.5, Math.min(3.0, comp.motorSpeed))
    }
    
    // Ensure motors are at joints
    if (comp.type === 'motor') {
      const parent = refined.components.find(c => c.id === comp.parentId)
      if (parent && parent.type !== 'rotationalJoint') {
        // Find nearest rotational joint or create one
        const nearestJoint = refined.components.find(c => 
          c.type === 'rotationalJoint' && 
          Math.abs(c.position.x - comp.position.x) < 0.1 &&
          Math.abs(c.position.y - comp.position.y) < 0.1 &&
          Math.abs(c.position.z - comp.position.z) < 0.1
        )
        if (nearestJoint) {
          validated.parentId = nearestJoint.id
        }
      }
    }
    
    return validated
  })
  
  // Calculate specifications if not provided
  if (!refined.specifications) {
    const joints = refined.components.filter(c => c.type === 'rotationalJoint')
    const base = refined.components.find(c => !c.parentId)
    
    let maxReach = 0
    if (base) {
      refined.components.forEach(comp => {
        const distance = Math.sqrt(
          Math.pow(comp.position.x - base.position.x, 2) +
          Math.pow(comp.position.y - base.position.y, 2) +
          Math.pow(comp.position.z - base.position.z, 2)
        )
        maxReach = Math.max(maxReach, distance)
      })
    }
    
    refined.specifications = {
      degreesOfFreedom: joints.length,
      maxReach: maxReach,
      totalMass: estimateTotalMass(refined.components),
      payloadCapacity: Math.max(0.1, estimateTotalMass(refined.components) * 0.1) // 10% of robot mass
    }
  }
  
  return refined
}

function estimateTotalMass(components: any[]): number {
  let totalMass = 0
  components.forEach(comp => {
    const volume = comp.dimensions 
      ? comp.dimensions.width * comp.dimensions.height * comp.dimensions.depth
      : (comp.scale?.x || 1) * (comp.scale?.y || 1) * (comp.scale?.z || 1)
    
    const densities: { [key: string]: number } = {
      block: 2700, // Aluminum kg/m³
      beam: 2700,
      fixedJoint: 7800, // Steel
      rotationalJoint: 7800,
      motor: 5000
    }
    
    const density = densities[comp.type] || 2700
    totalMass += volume * density * 0.001 // Convert to kg
  })
  return Math.round(totalMass * 10) / 10 // Round to 1 decimal
}

/**
 * Generate AI-powered fixes for validation issues
 */
async function generateAIFixesForIssues(
  components: Component[],
  validationResults: ValidationResult[],
  structureIssues: ValidationIssue[]
): Promise<DesignCorrection[]> {
  try {
    // Build detailed issue description for AI
    const issuesDescription = buildIssuesDescription(components, validationResults, structureIssues)
    
    const systemPrompt = `You are a senior robotics engineer with expertise in fixing robot design issues. Analyze the validation issues and generate precise, effective corrections.

CRITICAL REQUIREMENTS:
1. Fixes must be specific and address the exact issues identified
2. Maintain robot functionality while fixing problems
3. Use realistic dimensions and positions
4. Preserve parent-child relationships where possible
5. Prioritize structural integrity and stability

Available correction types:
- fix_structure: Fix structural issues (overlaps, floating components, unsupported joints)
- improve_stability: Improve balance and stability (adjust base, center of mass)
- reduce_weight: Reduce component weight (optimize dimensions)
- optimize_joints: Improve joint placement and configuration
- balance: Improve weight distribution
- strengthen: Make components more robust

Return JSON object with "corrections" array:
{
  "corrections": [
    {
      "type": "fix_structure|improve_stability|reduce_weight|optimize_joints|balance|strengthen",
      "targetComponentIds": ["component_id"],
      "modifications": {
        "position": {"x": number, "y": number, "z": number} (optional),
        "dimensions": {"width": number, "height": number, "depth": number} (optional),
        "scale": {"x": number, "y": number, "z": number} (optional)
      },
      "explanation": "Detailed explanation of why this fix is needed and what it does",
      "priority": "high|medium|low",
      "recommendations": ["recommendation1", "recommendation2"]
    }
  ]
}

Current robot structure:
${JSON.stringify(components.map(c => ({
  id: c.id,
  type: c.type,
  position: { x: c.position.x, y: c.position.y, z: c.position.z },
  scale: { x: c.scale.x, y: c.scale.y, z: c.scale.z },
  dimensions: c.dimensions,
  parentId: c.parentId,
  childrenIds: c.childrenIds,
  motorSpeed: c.motorSpeed
})), null, 2)}

${issuesDescription}`

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: 'Analyze the robot structure and validation issues. Generate precise corrections to fix all identified problems while maintaining robot functionality. Prioritize structural integrity and visual appeal.' }
        ],
        temperature: 0.2, // Lower temperature for more consistent, precise fixes
        response_format: { type: 'json_object' },
        max_tokens: 3000
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || response.statusText
      console.error('OpenAI API error:', errorMessage)
      
      // If API key issue, fall back to rule-based fixes
      if (response.status === 401 || response.status === 403) {
        console.warn('OpenAI API key issue, falling back to rule-based fixes')
        return []
      }
      
      throw new Error(`OpenAI API error: ${errorMessage}`)
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenAI API')
    }
    
    try {
      const result = JSON.parse(data.choices[0].message.content)
      return Array.isArray(result.corrections) ? result.corrections : []
    } catch (parseError) {
      console.error('Failed to parse AI fix response:', parseError)
      return []
    }
  } catch (error) {
    console.error('AI Fix Generation Error:', error)
    // Don't throw - allow fallback to rule-based fixes
    return []
  }
}

/**
 * Build detailed description of validation issues for AI
 */
function buildIssuesDescription(
  components: Component[],
  validationResults: ValidationResult[],
  structureIssues: ValidationIssue[]
): string {
  let description = '\nVALIDATION ISSUES TO FIX:\n\n'
  
  // Structure issues
  if (structureIssues.length > 0) {
    description += 'STRUCTURAL ISSUES:\n'
    structureIssues.forEach(issue => {
      const comps = issue.componentIds.map(id => {
        const comp = components.find(c => c.id === id)
        return comp ? `${comp.type}(${id}) at (${comp.position.x.toFixed(2)}, ${comp.position.y.toFixed(2)}, ${comp.position.z.toFixed(2)})` : id
      }).join(' and ')
      description += `- ${issue.type.toUpperCase()}: ${issue.message}\n`
      description += `  Components: ${comps}\n`
      description += `  Severity: ${issue.severity}\n\n`
    })
  }
  
  // Validation results
  const failedResults = validationResults.filter(r => r.status === 'fail' || r.status === 'warning')
  if (failedResults.length > 0) {
    description += 'SIMULATION VALIDATION ISSUES:\n'
    failedResults.forEach(result => {
      description += `- ${result.type.toUpperCase()}: ${result.message}\n`
      description += `  Status: ${result.status}\n`
      description += `  Severity: ${(result.severity * 100).toFixed(0)}%\n`
      if (result.recommendations.length > 0) {
        description += `  Recommendations: ${result.recommendations.join(', ')}\n`
      }
      description += '\n'
    })
  }
  
  description += '\nGenerate corrections that fix ALL of these issues. Be precise with component IDs and modifications.'
  
  return description
}

/**
 * Automatically fix validation issues found in the robot
 */
export async function autoFixValidationIssues(
  components: Component[],
  validationResults: ValidationResult[],
  structureIssues: ValidationIssue[],
  updateComponent: (id: string, updates: Partial<Component>) => void
): Promise<{ correctionsApplied: number; fixes: DesignCorrection[] }> {
  const fixes: DesignCorrection[] = []
  let correctionsApplied = 0
  
  // Use AI to analyze and fix issues properly
  try {
    const aiFixes = await generateAIFixesForIssues(components, validationResults, structureIssues)
    
    if (aiFixes && aiFixes.length > 0) {
      console.log(`AI generated ${aiFixes.length} fixes`)
      aiFixes.forEach(fix => {
        try {
          applyCorrection(fix, components, updateComponent)
          fixes.push(fix)
          correctionsApplied++
        } catch (error) {
          console.error('Failed to apply AI correction:', error, fix)
        }
      })
      
      // If AI fixes were applied, return early (unless we want to combine with rule-based)
      if (correctionsApplied > 0) {
        return { correctionsApplied, fixes }
      }
    } else {
      console.log('AI returned no fixes, using rule-based fixes')
    }
  } catch (error) {
    console.error('AI fix generation failed, falling back to rule-based fixes:', error)
  }
  
  // Always apply rule-based fixes (they're reliable and work without API)
  console.log('Applying rule-based fixes...')
  
  // Fix stability issues - always check and improve if needed
  const stabilityIssues = validationResults.filter(r => r.type === 'stability' && r.status !== 'pass')
  const base = components.find(c => !c.parentId && (c.type === 'block' || !c.parentId))
  
  if (base) {
    try {
      const stability = analyzeStability(components)
      const baseDims = base.dimensions || { width: 1, height: 1, depth: 1 }
      
      // Always improve stability if there are issues OR if base seems too small
      const needsStabilityFix = stabilityIssues.length > 0 || 
                                 stability.tippingRisk === 'high' ||
                                 (baseDims.width < 0.5 && components.length > 3) // Small base with many components
      
      if (needsStabilityFix) {
        const widthMultiplier = stability.tippingRisk === 'high' ? 1.8 : 1.5
        const depthMultiplier = stability.tippingRisk === 'high' ? 1.8 : 1.5
        
        fixes.push({
          type: 'improve_stability',
          targetComponentIds: [base.id],
          modifications: {
            dimensions: {
              width: baseDims.width * widthMultiplier,
              height: baseDims.height,
              depth: baseDims.depth * depthMultiplier
            },
            position: {
              x: base.position.x,
              y: Math.max(0.25, base.position.y * 0.8), // Lower base
              z: base.position.z
            }
          },
          explanation: 'Widening base and lowering center of mass to improve stability',
          priority: 'high',
          recommendations: stabilityIssues.length > 0 ? stabilityIssues[0].recommendations : ['Widen base', 'Lower center of mass']
        })
      }
    } catch (error) {
      console.error('Error analyzing stability:', error)
    }
  }
  
  // Fix balance issues
  const balanceIssues = validationResults.filter(r => r.type === 'balance' && r.status === 'warning')
  if (balanceIssues.length > 0) {
    const stability = analyzeStability(components)
    const base = components.find(c => !c.parentId)
    if (base) {
      const baseDims = base.dimensions || { width: 1, height: 1, depth: 1 }
      const offset = stability.centerOfMass.clone().sub(base.position)
      
      // Widen base in the direction of imbalance
      fixes.push({
        type: 'balance',
        targetComponentIds: [base.id],
        modifications: {
          dimensions: {
            width: offset.x > 0 ? baseDims.width * 1.3 : baseDims.width,
            height: baseDims.height,
            depth: offset.z > 0 ? baseDims.depth * 1.3 : baseDims.depth
          }
        },
        explanation: 'Adjusting base dimensions to balance weight distribution',
        priority: 'medium',
        recommendations: balanceIssues[0].recommendations
      })
    }
  }
  
  // Fix torque overload issues
  const torqueIssues = validationResults.filter(r => r.type === 'torque' && r.status === 'fail')
  torqueIssues.forEach(issue => {
    // Extract joint ID from message (format: "Joint {id} is overloaded")
    const match = issue.message.match(/Joint (\w+)/)
    if (match) {
      const jointIdPrefix = match[1]
      const joint = components.find(c => c.id.startsWith(jointIdPrefix) && c.type === 'rotationalJoint')
      const motor = components.find(c => joint && c.parentId === joint.id && c.type === 'motor')
      
      if (joint && motor && motor.motorSpeed !== undefined) {
        // Increase motor speed capability (or suggest stronger motor)
        // For now, we'll reduce the load by optimizing structure
        const children = components.filter(c => c.parentId === joint.id)
        children.forEach(child => {
          if (child.type === 'beam' && child.dimensions) {
            fixes.push({
              type: 'reduce_weight',
              targetComponentIds: [child.id],
              modifications: {
                dimensions: {
                  width: child.dimensions.width * 0.9,
                  height: child.dimensions.height * 0.9,
                  depth: child.dimensions.depth
                }
              },
              explanation: `Reducing weight on joint to decrease torque requirements`,
              priority: 'high',
              recommendations: issue.recommendations
            })
          }
        })
      }
    }
  })
  
  // Fix structural overlaps
  const overlapIssues = structureIssues.filter(i => i.type === 'overlap')
  overlapIssues.forEach(issue => {
    if (issue.componentIds.length >= 2) {
      const comp1 = components.find(c => c.id === issue.componentIds[0])
      const comp2 = components.find(c => c.id === issue.componentIds[1])
      
      if (comp1 && comp2) {
        const distance = comp1.position.distanceTo(comp2.position)
        const direction = comp2.position.clone().sub(comp1.position).normalize()
        const minDistance = 0.2 // Minimum safe distance
        const offset = direction.multiplyScalar((minDistance - distance) / 2 + 0.1)
        
        // Move the component that's not the base
        const targetComp = comp2.parentId ? comp2 : comp1
        const newPosition = targetComp.position.clone().add(offset)
        
        fixes.push({
          type: 'fix_structure',
          targetComponentIds: [targetComp.id],
          modifications: {
            position: {
              x: newPosition.x,
              y: newPosition.y,
              z: newPosition.z
            }
          },
          explanation: `Fixing overlap between ${comp1.type} and ${comp2.type}`,
          priority: 'high',
          recommendations: ['Separate overlapping components']
        })
      }
    }
  })
  
  // Fix floating components
  const floatingIssues = structureIssues.filter(i => i.type === 'floating')
  floatingIssues.forEach(issue => {
    const comp = components.find(c => c.id === issue.componentIds[0])
    if (comp && comp.position.y > 0.5) {
      // Try to connect to nearest component or move to ground
      const nearestComponent = components
        .filter(c => c.id !== comp.id && c.type !== 'motor')
        .reduce((nearest, current) => {
          const nearestDist = comp.position.distanceTo(nearest.position)
          const currentDist = comp.position.distanceTo(current.position)
          return currentDist < nearestDist ? current : nearest
        }, components[0])
      
      if (nearestComponent && comp.position.distanceTo(nearestComponent.position) < 2) {
        // Position near the nearest component
        const offset = comp.position.clone().sub(nearestComponent.position).normalize().multiplyScalar(0.3)
        const newPos = nearestComponent.position.clone().add(offset)
        fixes.push({
          type: 'fix_structure',
          targetComponentIds: [comp.id],
          modifications: {
            position: {
              x: newPos.x,
              y: newPos.y + 0.1,
              z: newPos.z
            }
          },
          explanation: `Moving floating ${comp.type} near ${nearestComponent.type}`,
          priority: 'medium',
          recommendations: ['Connect component to base or move to ground']
        })
      } else {
        // Move to ground level
        fixes.push({
          type: 'fix_structure',
          targetComponentIds: [comp.id],
          modifications: {
            position: {
              x: comp.position.x,
              y: 0.3, // Move to ground level
              z: comp.position.z
            }
          },
          explanation: `Moving floating ${comp.type} to ground level`,
          priority: 'medium',
          recommendations: ['Connect component to base or move to ground']
        })
      }
    }
  })
  
  // If no specific issues but robot seems unstable, apply preventive fixes
  if (fixes.length === 0 && components.length > 0) {
    const base = components.find(c => !c.parentId)
    if (base) {
      const baseDims = base.dimensions || { width: 1, height: 1, depth: 1 }
      const totalComponents = components.length
      
      // If base is small relative to number of components, widen it
      if (baseDims.width < 0.6 && totalComponents > 5) {
        fixes.push({
          type: 'improve_stability',
          targetComponentIds: [base.id],
          modifications: {
            dimensions: {
              width: baseDims.width * 1.3,
              height: baseDims.height,
              depth: baseDims.depth * 1.3
            }
          },
          explanation: 'Preventively widening base for better stability with many components',
          priority: 'medium',
          recommendations: ['Widen base for stability']
        })
      }
    }
  }
  
  // Apply all rule-based fixes
  fixes.forEach(fix => {
    try {
      console.log(`Applying fix: ${fix.type} to ${fix.targetComponentIds.join(', ')}`)
      applyCorrection(fix, components, updateComponent)
      correctionsApplied++
    } catch (error) {
      console.error('Failed to apply correction:', error, fix)
    }
  })
  
  console.log(`Applied ${correctionsApplied} fixes total`)
  return { correctionsApplied, fixes }
}

function generateFromTemplate(prompt: string): RobotGenerationSpec {
  const lower = prompt.toLowerCase()
  
  if (lower.includes('arm') || lower.includes('manipulator')) {
    return generateArmRobot(parseJointCount(prompt))
  }
  if (lower.includes('rover') || lower.includes('car') || lower.includes('vehicle')) {
    return generateRoverRobot()
  }
  if (lower.includes('gripper') || lower.includes('grab')) {
    return generateGripperRobot()
  }
  if (lower.includes('walker') || lower.includes('walk') || lower.includes('leg')) {
    return generateWalkerRobot()
  }
  
  // Default: simple arm
  return generateArmRobot(3)
}

function parseJointCount(prompt: string): number {
  const match = prompt.match(/(\d+)[-\s]?joint/i)
  return match ? parseInt(match[1]) : 3
}

function generateArmRobot(jointCount: number): RobotGenerationSpec {
  const components: RobotGenerationSpec['components'] = []
  const jointCountClamped = Math.max(2, Math.min(7, jointCount)) // 2-7 DOF for realistic arms
  
  // Enhanced professional base - wider, more stable, with better proportions
  const baseId = 'base'
  components.push({
    type: 'block',
    id: baseId,
    position: { x: 0, y: 0.3, z: 0 },
    dimensions: { width: 0.8, height: 0.5, depth: 0.8 },
    rotation: { x: 0, y: 0, z: 0 }
  })
  
  let currentParentId = baseId
  let currentY = 0.65 // Start above base
  const baseLinkLength = 0.6 // First link slightly longer
  const standardLinkLength = 0.5 // Standard link length
  const linkThickness = 0.12 // More substantial link thickness
  
  // Enhanced joints and links with better proportions
  for (let i = 0; i < jointCountClamped; i++) {
    const jointId = `joint_${i + 1}`
    const linkId = `link_${i + 1}`
    const motorId = `motor_${i + 1}`
    const linkLength = i === 0 ? baseLinkLength : standardLinkLength
    
    // Rotational joint with better size
    components.push({
      type: 'rotationalJoint',
      id: jointId,
      position: { x: 0, y: currentY, z: 0 },
      parentId: currentParentId,
      jointAxis: i % 2 === 0 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 }, // Alternate axes for more realistic movement
      jointLimits: { min: -2.36, max: 2.36 } // ±135 degrees for more realistic range
    })
    
    // Motor at joint location with realistic speed
    components.push({
      type: 'motor',
      id: motorId,
      position: { x: 0, y: currentY, z: 0 },
      parentId: jointId,
      motorSpeed: 1.0 + (i * 0.15) // Progressive speed variation
    })
    
    // Enhanced link with better proportions
    currentY += linkLength / 2
    components.push({
      type: 'beam',
      id: linkId,
      position: { x: 0, y: currentY, z: 0 },
      parentId: jointId,
      dimensions: { width: linkThickness, height: linkThickness, depth: linkLength },
      rotation: i % 2 === 1 ? { x: Math.PI / 2, y: 0, z: 0 } : { x: 0, y: 0, z: 0 } // Alternate orientations
    })
    
    currentParentId = linkId
    currentY += linkLength / 2
  }
  
  // Enhanced end-effector with better design
  components.push({
    type: 'block',
    id: 'end_effector',
    position: { x: 0, y: currentY, z: 0 },
    parentId: currentParentId,
    dimensions: { width: 0.18, height: 0.18, depth: 0.25 },
    rotation: { x: 0, y: 0, z: 0 }
  })
  
  const maxReach = currentY + standardLinkLength
  
  return {
    components,
    explanation: `Professional ${jointCountClamped}-DOF robotic manipulator arm with enhanced design. Features a wide, stable base, optimized joint placement with alternating axes for realistic movement, and precision motor configuration. Designed for industrial precision tasks and research applications.`,
    structure: `Serial manipulator with ${jointCountClamped} rotational degrees of freedom. Enhanced base provides superior stability. Each joint features dedicated motor control with realistic speed profiles. Link lengths and thicknesses optimized for workspace coverage, structural integrity, and visual appeal.`,
    specifications: {
      degreesOfFreedom: jointCountClamped,
      maxReach: maxReach,
      totalMass: 12.5 + (jointCountClamped * 2.8),
      payloadCapacity: 1.5 + (jointCountClamped * 0.25)
    }
  }
}

function generateRoverRobot(): RobotGenerationSpec {
  const components: RobotGenerationSpec['components'] = []
  
  // Enhanced professional rover base - lower center of mass, wider stance, more realistic proportions
  const baseId = 'rover_base'
  components.push({
    type: 'block',
    id: baseId,
    position: { x: 0, y: 0.2, z: 0 },
    dimensions: { width: 1.4, height: 0.25, depth: 1.0 },
    rotation: { x: 0, y: 0, z: 0 }
  })
  
  // Enhanced 4 wheels positioned at corners with better proportions
  const wheelPositions = [
    { x: -0.6, z: -0.45, label: 'fl' }, // front-left
    { x: 0.6, z: -0.45, label: 'fr' },  // front-right
    { x: -0.6, z: 0.45, label: 'rl' },  // rear-left
    { x: 0.6, z: 0.45, label: 'rr' }    // rear-right
  ]
  
  const wheelRadius = 0.25 // Larger, more realistic wheels
  const wheelWidth = 0.12 // Wheel width
  const wheelClearance = 0.08
  const wheelY = wheelRadius + wheelClearance
  
  wheelPositions.forEach((pos) => {
    const jointId = `wheel_joint_${pos.label}`
    const wheelId = `wheel_${pos.label}`
    const motorId = `motor_${pos.label}`
    
    // Rotational joint at wheel axle
    components.push({
      type: 'rotationalJoint',
      id: jointId,
      position: { x: pos.x, y: wheelY, z: pos.z },
      parentId: baseId,
      jointAxis: { x: 0, y: 0, z: 1 }, // Wheel rotates around Z-axis
      jointLimits: { min: -Infinity, max: Infinity }
    })
    
    // Motor at joint
    components.push({
      type: 'motor',
      id: motorId,
      position: { x: pos.x, y: wheelY, z: pos.z },
      parentId: jointId,
      motorSpeed: 2.2 // Realistic rover speed
    })
    
    // Enhanced wheel with better proportions
    components.push({
      type: 'block',
      id: wheelId,
      position: { x: pos.x, y: wheelRadius, z: pos.z },
      parentId: jointId,
      rotation: { x: Math.PI / 2, y: 0, z: 0 }, // Rotate to horizontal
      dimensions: { width: wheelRadius * 2, height: wheelWidth, depth: wheelRadius * 2 }
    })
  })
  
  return {
    components,
    explanation: 'Enhanced professional 4-wheel mobile rover robot designed for terrain navigation. Features ultra-low center of mass, wider stance for stability, larger wheels for better obstacle clearance, and independent wheel drive system. Optimized for rough terrain and payload carrying.',
    structure: '4-wheel differential drive rover with enhanced design. Wider, lower base provides superior stability and payload capacity. Larger wheels with optimized clearance for obstacle traversal. Each wheel features independent motor control via rotational joint with realistic speed profiles.',
    specifications: {
      degreesOfFreedom: 4,
      maxReach: 0.85, // Improved turning radius
      totalMass: 18.5,
      payloadCapacity: 7.5
    }
  }
}

function generateGripperRobot(): RobotGenerationSpec {
  const components: RobotGenerationSpec['components'] = []
  
  // Enhanced base mount with better proportions
  const baseId = 'gripper_base'
  components.push({
    type: 'block',
    id: baseId,
    position: { x: 0, y: 0.25, z: 0 },
    dimensions: { width: 0.5, height: 0.35, depth: 0.5 },
    rotation: { x: 0, y: 0, z: 0 }
  })
  
  // Enhanced arm link with better thickness
  const armId = 'gripper_arm'
  components.push({
    type: 'beam',
    id: armId,
    position: { x: 0, y: 0.85, z: 0 },
    parentId: baseId,
    dimensions: { width: 0.12, height: 0.12, depth: 0.7 }
  })
  
  // Wrist joint
  const wristJointId = 'wrist_joint'
  components.push({
    type: 'rotationalJoint',
    id: wristJointId,
    position: { x: 0, y: 1.2, z: 0 },
    parentId: armId,
    jointAxis: { x: 0, y: 1, z: 0 },
    jointLimits: { min: -1.57, max: 1.57 } // ±90 degrees
  })
  
  // Wrist motor
  components.push({
    type: 'motor',
    id: 'wrist_motor',
    position: { x: 0, y: 1.2, z: 0 },
    parentId: wristJointId,
    motorSpeed: 1.8
  })
  
  // Gripper base/mount
  const gripperBaseId = 'gripper_mount'
  components.push({
    type: 'block',
    id: gripperBaseId,
    position: { x: 0, y: 1.35, z: 0 },
    parentId: wristJointId,
    dimensions: { width: 0.12, height: 0.12, depth: 0.15 }
  })
  
  // Enhanced two-finger gripper with better design
  const fingerPositions = [
    { x: -0.1, label: 'finger_left' },
    { x: 0.1, label: 'finger_right' }
  ]
  
  fingerPositions.forEach((pos) => {
    components.push({
      type: 'block',
      id: `finger_${pos.label}`,
      position: { x: pos.x, y: 1.4, z: 0.12 },
      parentId: gripperBaseId,
      dimensions: { width: 0.04, height: 0.15, depth: 0.1 },
      rotation: { x: 0, y: 0, z: 0 }
    })
  })
  
  // Gripper actuation motor
  components.push({
    type: 'motor',
    id: 'gripper_motor',
    position: { x: 0, y: 1.35, z: 0 },
    parentId: gripperBaseId,
    motorSpeed: 2.0
  })
  
  return {
    components,
    explanation: 'Enhanced professional 2-finger parallel gripper assembly with wrist rotation. Features improved base stability, stronger arm link, and precision finger design. Optimized for industrial pick-and-place operations and delicate object manipulation.',
    structure: 'Enhanced gripper system with wider base mount, stronger arm link, wrist joint (1 DOF) with smooth rotation, and precision parallel 2-finger gripper. Wrist motor enables full orientation control, gripper motor provides precise finger actuation.',
    specifications: {
      degreesOfFreedom: 2, // Wrist + gripper
      maxReach: 1.4,
      totalMass: 4.8,
      payloadCapacity: 0.8
    }
  }
}

function generateWalkerRobot(): RobotGenerationSpec {
  const components: RobotGenerationSpec['components'] = []
  
  // Enhanced quadruped body - more balanced and stable
  const baseId = 'walker_body'
  components.push({
    type: 'block',
    id: baseId,
    position: { x: 0, y: 0.35, z: 0 },
    dimensions: { width: 0.8, height: 0.3, depth: 0.6 },
    rotation: { x: 0, y: 0, z: 0 }
  })
  
  // 4 legs positioned at corners
  const legPositions = [
    { x: -0.3, z: -0.2, label: 'fl' }, // front-left
    { x: 0.3, z: -0.2, label: 'fr' },  // front-right
    { x: -0.3, z: 0.2, label: 'rl' },  // rear-left
    { x: 0.3, z: 0.2, label: 'rr' }    // rear-right
  ]
  
  const thighLength = 0.4 // Longer, more realistic legs
  const shankLength = 0.35
  const hipHeight = 0.5
  
  legPositions.forEach((pos) => {
    const hipJointId = `hip_joint_${pos.label}`
    const thighId = `thigh_${pos.label}`
    const kneeJointId = `knee_joint_${pos.label}`
    const shankId = `shank_${pos.label}`
    const hipMotorId = `hip_motor_${pos.label}`
    const kneeMotorId = `knee_motor_${pos.label}`
    
    // Hip joint
    components.push({
      type: 'rotationalJoint',
      id: hipJointId,
      position: { x: pos.x, y: hipHeight, z: pos.z },
      parentId: baseId,
      jointAxis: { x: 1, y: 0, z: 0 }, // Forward/backward motion
      jointLimits: { min: -0.78, max: 0.78 } // ±45 degrees
    })
    
    // Hip motor
    components.push({
      type: 'motor',
      id: hipMotorId,
      position: { x: pos.x, y: hipHeight, z: pos.z },
      parentId: hipJointId,
      motorSpeed: 1.2
    })
    
    // Enhanced thigh link with better proportions
    const thighY = hipHeight - thighLength / 2
    components.push({
      type: 'beam',
      id: thighId,
      position: { x: pos.x, y: thighY, z: pos.z },
      parentId: hipJointId,
      dimensions: { width: 0.1, height: 0.1, depth: thighLength }
    })
    
    // Knee joint
    const kneeY = hipHeight - thighLength
    components.push({
      type: 'rotationalJoint',
      id: kneeJointId,
      position: { x: pos.x, y: kneeY, z: pos.z },
      parentId: thighId,
      jointAxis: { x: 1, y: 0, z: 0 },
      jointLimits: { min: 0, max: 2.36 } // 0 to 135 degrees
    })
    
    // Knee motor
    components.push({
      type: 'motor',
      id: kneeMotorId,
      position: { x: pos.x, y: kneeY, z: pos.z },
      parentId: kneeJointId,
      motorSpeed: 1.2
    })
    
    // Enhanced shank link
    const shankY = kneeY - shankLength / 2
    components.push({
      type: 'beam',
      id: shankId,
      position: { x: pos.x, y: shankY, z: pos.z },
      parentId: kneeJointId,
      dimensions: { width: 0.1, height: 0.1, depth: shankLength }
    })
    
    // Enhanced foot with better contact area
    components.push({
      type: 'block',
      id: `foot_${pos.label}`,
      position: { x: pos.x, y: kneeY - shankLength, z: pos.z },
      parentId: shankId,
      dimensions: { width: 0.08, height: 0.03, depth: 0.08 },
      rotation: { x: 0, y: 0, z: 0 }
    })
  })
  
  return {
    components,
    explanation: 'Enhanced professional quadruped walking robot with 8-DOF leg configuration. Features wider, more stable body, longer legs for better ground clearance, and optimized joint placement. Designed for stable locomotion across various terrains with precise motor control.',
    structure: 'Enhanced quadruped with wider rectangular body and 4 robust legs. Each leg features 2 DOF (hip + knee) with dedicated motors and improved geometry. Longer thigh and shank segments provide better stride length and ground clearance. Enhanced foot design improves stability. Total 8 motors for full control.',
    specifications: {
      degreesOfFreedom: 8,
      maxReach: 0.75, // Improved leg reach
      totalMass: 22.5,
      payloadCapacity: 3.5
    }
  }
}

export function convertSpecToComponents(spec: RobotGenerationSpec): Component[] {
  const components: Component[] = []
  const idMap: { [key: string]: string } = {}
  
  // First pass: create all components and build ID mapping
  spec.components.forEach((compSpec, index) => {
    // Use provided ID or generate one
    const providedId = compSpec.id
    const id = providedId || compSpec.type + '_' + index + '_' + Math.random().toString(36).substr(2, 6)
    
    const position = new Vector3(
      compSpec.position.x,
      compSpec.position.y,
      compSpec.position.z
    )
    
    const rotation = compSpec.rotation
      ? new Euler(compSpec.rotation.x, compSpec.rotation.y, compSpec.rotation.z)
      : new Euler(0, 0, 0)
    
    const scale = compSpec.scale
      ? new Vector3(compSpec.scale.x, compSpec.scale.y, compSpec.scale.z)
      : new Vector3(1, 1, 1)
    
    let component: Component
    
    // Map parentId from spec to actual component ID
    const specParentId = compSpec.parentId
    const parentId = specParentId && idMap[specParentId] ? idMap[specParentId] : undefined
    
    switch (compSpec.type) {
      case 'block':
        component = createBlock(position, parentId)
        break
      case 'beam':
        component = createBeam(position, parentId)
        break
      case 'fixedJoint':
        component = createFixedJoint(position, parentId)
        break
      case 'rotationalJoint':
        component = createRotationalJoint(position, parentId)
        break
      case 'motor':
        component = createMotor(position, parentId)
        break
      default:
        return
    }
    
    // Override generated ID if provided
    if (providedId) {
      component.id = providedId
    }
    
    component.rotation = rotation
    component.scale = scale
    
    if (compSpec.motorSpeed !== undefined) {
      component.motorSpeed = compSpec.motorSpeed
    }
    
    if (compSpec.dimensions) {
      component.dimensions = compSpec.dimensions
    }
    
    // Handle joint-specific properties
    if (compSpec.type === 'rotationalJoint') {
      if (compSpec.jointAxis) {
        component.jointAxis = new Vector3(
          compSpec.jointAxis.x,
          compSpec.jointAxis.y,
          compSpec.jointAxis.z
        )
      }
      if (compSpec.jointLimits) {
        // Store joint limits in component (may need to extend Component type)
        ;(component as any).jointLimits = compSpec.jointLimits
      }
    }
    
    // Store ID mapping
    idMap[providedId || id] = component.id
    if (specParentId && specParentId !== providedId && specParentId !== id) {
      idMap[specParentId] = component.id
    }
    
    components.push(component)
  })
  
  // Second pass: fix parent-child relationships using ID map
  spec.components.forEach((compSpec, index) => {
    const component = components[index]
    
    if (!component) return
    
    if (compSpec.parentId) {
      // Try to find parent by mapped ID
      const mappedParentId = idMap[compSpec.parentId]
      const parent = mappedParentId 
        ? components.find(c => c.id === mappedParentId)
        : components.find(c => c.id === compSpec.parentId)
      
      if (parent && parent.id !== component.id) {
        component.parentId = parent.id
        if (!parent.childrenIds.includes(component.id)) {
          parent.childrenIds.push(component.id)
        }
      }
    }
  })
  
  return components
}

