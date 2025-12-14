// Structure Validation and Auto-Fix
import { Component } from '../types'
import { Vector3 } from 'three'

export interface ValidationIssue {
  type: 'overlap' | 'unsupported' | 'floating' | 'invalid_joint'
  severity: 'error' | 'warning'
  componentIds: string[]
  message: string
  fix?: (updateComponent: (id: string, updates: Partial<Component>) => void) => void
}

/**
 * Check for overlapping components
 */
export function detectOverlaps(components: Component[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  
  for (let i = 0; i < components.length; i++) {
    for (let j = i + 1; j < components.length; j++) {
      const c1 = components[i]
      const c2 = components[j]
      
      // Skip if they're parent-child (that's intentional)
      if (c1.parentId === c2.id || c2.parentId === c1.id) {
        continue
      }
      
      // Check if components actually overlap using bounding boxes
      if (componentsOverlap(c1, c2)) {
        issues.push({
          type: 'overlap',
          severity: 'error',
          componentIds: [c1.id, c2.id],
          message: `Components ${c1.type} (${c1.id}) and ${c2.type} (${c2.id}) are overlapping`,
          fix: (updateComponent) => fixOverlap(c1, c2, updateComponent)
        })
      }
    }
  }
  
  return issues
}

/**
 * Check if two components overlap using bounding box collision
 */
function componentsOverlap(c1: Component, c2: Component): boolean {
  const size1 = getComponentBoundingBox(c1)
  const size2 = getComponentBoundingBox(c2)
  
  // Calculate bounding boxes
  const box1 = {
    min: new Vector3(
      c1.position.x - size1.x / 2,
      c1.position.y - size1.y / 2,
      c1.position.z - size1.z / 2
    ),
    max: new Vector3(
      c1.position.x + size1.x / 2,
      c1.position.y + size1.y / 2,
      c1.position.z + size1.z / 2
    )
  }
  
  const box2 = {
    min: new Vector3(
      c2.position.x - size2.x / 2,
      c2.position.y - size2.y / 2,
      c2.position.z - size2.z / 2
    ),
    max: new Vector3(
      c2.position.x + size2.x / 2,
      c2.position.y + size2.y / 2,
      c2.position.z + size2.z / 2
    )
  }
  
  // Check for overlap
  return (
    box1.min.x < box2.max.x &&
    box1.max.x > box2.min.x &&
    box1.min.y < box2.max.y &&
    box1.max.y > box2.min.y &&
    box1.min.z < box2.max.z &&
    box1.max.z > box2.min.z
  )
}

/**
 * Get component bounding box size
 */
function getComponentBoundingBox(component: Component): Vector3 {
  if (component.dimensions) {
    return new Vector3(
      component.dimensions.width * component.scale.x,
      component.dimensions.height * component.scale.y,
      component.dimensions.depth * component.scale.z
    )
  }
  // Default size based on component type
  const defaultSizes: { [key: string]: Vector3 } = {
    block: new Vector3(1, 1, 1),
    beam: new Vector3(0.2, 0.2, 2),
    fixedJoint: new Vector3(0.3, 0.3, 0.3),
    rotationalJoint: new Vector3(0.3, 0.3, 0.3),
    motor: new Vector3(0.4, 0.4, 0.4)
  }
  const defaultSize = defaultSizes[component.type] || new Vector3(1, 1, 1)
  return new Vector3(
    defaultSize.x * component.scale.x,
    defaultSize.y * component.scale.y,
    defaultSize.z * component.scale.z
  )
}

function fixOverlap(
  c1: Component,
  c2: Component,
  updateComponent: (id: string, updates: Partial<Component>) => void
) {
  // Fix overlap by moving components apart
  const size1 = getComponentBoundingBox(c1)
  const size2 = getComponentBoundingBox(c2)
  
  // Calculate minimum safe distance
  const minDistance = Math.max(
    (size1.x + size2.x) / 2,
    (size1.y + size2.y) / 2,
    (size1.z + size2.z) / 2
  ) + 0.1 // Add small buffer
  
  const currentDistance = c1.position.distanceTo(c2.position)
  
  if (currentDistance < minDistance) {
    // Calculate direction to move components apart
    let direction = c2.position.clone().sub(c1.position)
    
    // If components are at same position, use random direction
    if (direction.length() < 0.001) {
      direction = new Vector3(1, 0, 0)
    } else {
      direction.normalize()
    }
    
    const offset = (minDistance - currentDistance) / 2 + 0.05
    
    // Move the component that's not the base (or the one with a parent)
    // Prefer moving the one that's not the root/base
    const targetComp = c2.parentId ? c2 : (c1.parentId ? c1 : c2)
    
    // Move target component away from the other
    const newPosition = targetComp.position.clone().add(
      direction.multiplyScalar(offset)
    )
    
    // Ensure we don't move below ground
    if (newPosition.y < 0.1) {
      newPosition.y = 0.1
    }
    
    updateComponent(targetComp.id, {
      position: newPosition
    })
  }
}

/**
 * Check for unsupported joints (joints without proper connections)
 */
export function detectUnsupportedJoints(components: Component[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  
  for (const component of components) {
    if (component.type === 'fixedJoint' || component.type === 'rotationalJoint') {
      // Joint should have both a parent and at least one child
      if (!component.parentId || component.childrenIds.length === 0) {
        issues.push({
          type: 'unsupported',
          severity: 'warning',
          componentIds: [component.id],
          message: `Joint ${component.type} (${component.id}) has incomplete connections - needs both parent and child`,
          fix: (updateComponent) => {
            // Try to connect to nearest component if no parent
            if (!component.parentId) {
              const base = components.find(c => !c.parentId && c.type === 'block')
              if (base && base.id !== component.id) {
                updateComponent(component.id, {
                  parentId: base.id
                })
                // Update base's children list would be handled by store
              }
            }
          }
        })
      }
    }
  }
  
  return issues
}

/**
 * Check for floating components (components without physics connection)
 */
export function detectFloatingComponents(components: Component[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  
  for (const component of components) {
    // Components without parents and high above ground might be floating
    if (!component.parentId && component.position.y > 0.5) {
      const hasConnection = component.childrenIds.length > 0
      
      // Only flag as floating if it's a structural component (block/beam) without connections
      // Motors and joints might be intentionally placed high
      if (!hasConnection && (component.type === 'block' || component.type === 'beam')) {
        issues.push({
          type: 'floating',
          severity: 'warning',
          componentIds: [component.id],
          message: `Component ${component.type} (${component.id}) appears to be floating at y=${component.position.y.toFixed(2)}`,
          fix: (updateComponent) => {
            // Move to ground level (base height)
            const baseHeight = component.type === 'block' ? 0.25 : 0.1
            const size = getComponentBoundingBox(component)
            const newY = baseHeight + size.y / 2
            
            updateComponent(component.id, {
              position: new Vector3(
                component.position.x,
                newY,
                component.position.z
              )
            })
          }
        })
      }
    }
  }
  
  return issues
}

/**
 * Validate entire structure
 */
export function validateStructure(components: Component[]): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  
  issues.push(...detectOverlaps(components))
  issues.push(...detectUnsupportedJoints(components))
  issues.push(...detectFloatingComponents(components))
  
  return issues
}

/**
 * Auto-fix all fixable issues
 */
export function autoFixStructure(
  issues: ValidationIssue[],
  updateComponent: (id: string, updates: Partial<Component>) => void
): number {
  let fixed = 0
  
  // Sort issues by severity (errors first) and type
  const sortedIssues = [...issues].sort((a, b) => {
    if (a.severity === 'error' && b.severity !== 'error') return -1
    if (a.severity !== 'error' && b.severity === 'error') return 1
    // Fix overlaps first, then floating, then unsupported
    const priority = { overlap: 0, floating: 1, unsupported: 2, invalid_joint: 3 }
    return (priority[a.type] || 99) - (priority[b.type] || 99)
  })
  
  for (const issue of sortedIssues) {
    if (issue.fix) {
      try {
        issue.fix(updateComponent)
        fixed++
      } catch (error) {
        console.error(`Failed to fix issue ${issue.type}:`, error)
      }
    }
  }
  
  return fixed
}
