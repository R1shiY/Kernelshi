import { create } from 'zustand'
import { Component, Project, SimulationState } from './types'
import { Vector3, Euler } from 'three'

interface AppState {
  components: Component[]
  selectedComponentId: string | null
  simulation: SimulationState
  project: Project | null
  isDragging: boolean
  
  // Phase 2 features
  ikMode: boolean
  pathPlanning: { active: boolean; path: any[] | null }
  autonomousBehavior: { active: boolean; sequence: any[] | null }
  validationIssues: any[]
  liveCode: string
  
  // CAD features
  cadSpec: any | null // CADSpec from cadGenerator
  
  // Actions
  addComponent: (component: Component) => void
  updateComponent: (id: string, updates: Partial<Component>) => void
  deleteComponent: (id: string) => void
  selectComponent: (id: string | null) => void
  setSimulationState: (state: Partial<SimulationState>) => void
  setDragging: (dragging: boolean) => void
  setIKMode: (enabled: boolean) => void
  setPathPlanning: (planning: { active: boolean; path: any[] | null }) => void
  setAutonomousBehavior: (behavior: { active: boolean; sequence: any[] | null }) => void
  setValidationIssues: (issues: any[]) => void
  setLiveCode: (code: string) => void
  setCADSpec: (spec: any | null) => void
  loadProject: (project: Project) => void
  createNewProject: (name: string) => void
  clearProject: () => void
}

const generateId = () => Math.random().toString(36).substr(2, 9)

export const useStore = create<AppState>((set) => ({
  components: [],
  selectedComponentId: null,
  simulation: {
    isRunning: false,
    isPaused: false,
    time: 0,
  },
  project: null,
  isDragging: false,
  ikMode: false,
  pathPlanning: { active: false, path: null },
  autonomousBehavior: { active: false, sequence: null },
  validationIssues: [],
  liveCode: '',
  cadSpec: null,

  addComponent: (component) =>
    set((state) => ({
      components: [...state.components, component],
      project: state.project
        ? { ...state.project, components: [...state.components, component], updatedAt: Date.now() }
        : null,
    })),

  updateComponent: (id, updates) =>
    set((state) => {
      const component = state.components.find((c) => c.id === id)
      if (!component) return state

      // Handle parentId changes - maintain parent-child relationships
      let updatedComponents = [...state.components]
      const oldParentId = component.parentId
      const newParentId = updates.parentId

      // If parentId is changing, update parent-child relationships
      if (oldParentId !== newParentId) {
        // Remove from old parent's children list
        if (oldParentId) {
          updatedComponents = updatedComponents.map((c) =>
            c.id === oldParentId
              ? { ...c, childrenIds: c.childrenIds.filter((childId) => childId !== id) }
              : c
          )
        }

        // Add to new parent's children list
        if (newParentId) {
          updatedComponents = updatedComponents.map((c) =>
            c.id === newParentId && !c.childrenIds.includes(id)
              ? { ...c, childrenIds: [...c.childrenIds, id] }
              : c
          )
        }
      }

      // Apply updates to the component
      updatedComponents = updatedComponents.map((c) =>
        c.id === id ? { ...c, ...updates } : c
      )

      return {
        components: updatedComponents,
        project: state.project
          ? {
              ...state.project,
              components: updatedComponents,
              updatedAt: Date.now(),
            }
          : null,
      }
    }),

  deleteComponent: (id) =>
    set((state) => {
      const component = state.components.find((c) => c.id === id)
      if (!component) return state

      // Delete all children recursively
      const deleteRecursive = (compId: string): string[] => {
        const comp = state.components.find((c) => c.id === compId)
        if (!comp) return [compId]
        return [compId, ...comp.childrenIds.flatMap(deleteRecursive)]
      }

      const idsToDelete = deleteRecursive(id)
      const newComponents = state.components.filter((c) => !idsToDelete.includes(c.id))

      // Remove from parent's children list
      const updatedComponents = newComponents.map((c) => {
        if (c.childrenIds.includes(id)) {
          return { ...c, childrenIds: c.childrenIds.filter((childId) => !idsToDelete.includes(childId)) }
        }
        return c
      })

      return {
        components: updatedComponents,
        selectedComponentId: state.selectedComponentId === id ? null : state.selectedComponentId,
        project: state.project
          ? {
              ...state.project,
              components: updatedComponents,
              updatedAt: Date.now(),
            }
          : null,
      }
    }),

  selectComponent: (id) => set({ selectedComponentId: id }),

  setSimulationState: (state) =>
    set((prev) => ({
      simulation: { ...prev.simulation, ...state },
    })),

  setDragging: (dragging) => set({ isDragging: dragging }),
  setIKMode: (enabled) => set({ ikMode: enabled }),
  setPathPlanning: (planning) => set({ pathPlanning: planning }),
  setAutonomousBehavior: (behavior) => set({ autonomousBehavior: behavior }),
  setValidationIssues: (issues) => set({ validationIssues: issues }),
  setLiveCode: (code) => set({ liveCode: code }),
  setCADSpec: (spec) => set({ cadSpec: spec }),

  loadProject: (project) =>
    set({
      project,
      components: project.components,
      selectedComponentId: null,
    }),

  createNewProject: (name) => {
    const project: Project = {
      name,
      components: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set({
      project,
      components: [],
      selectedComponentId: null,
      simulation: {
        isRunning: false,
        isPaused: false,
        time: 0,
      },
    })
    return project
  },

  clearProject: () =>
    set({
      project: null,
      components: [],
      selectedComponentId: null,
      simulation: {
        isRunning: false,
        isPaused: false,
        time: 0,
      },
    }),
}))

// Helper functions for creating components
export const createBlock = (position: Vector3, parentId?: string): Component => ({
  id: generateId(),
  type: 'block',
  position: position.clone(),
  rotation: new Euler(0, 0, 0),
  scale: new Vector3(1, 1, 1),
  parentId,
  childrenIds: [],
  color: '#5a9fd4', // Enhanced blue - more realistic metal color
  dimensions: { width: 1, height: 1, depth: 1 },
})

export const createBeam = (position: Vector3, parentId?: string): Component => ({
  id: generateId(),
  type: 'beam',
  position: position.clone(),
  rotation: new Euler(0, 0, 0),
  scale: new Vector3(1, 1, 1),
  parentId,
  childrenIds: [],
  color: '#8b7aee', // Enhanced purple - more vibrant
  dimensions: { width: 0.2, height: 0.2, depth: 2 },
})

export const createFixedJoint = (position: Vector3, parentId?: string): Component => ({
  id: generateId(),
  type: 'fixedJoint',
  position: position.clone(),
  rotation: new Euler(0, 0, 0),
  scale: new Vector3(0.3, 0.3, 0.3),
  parentId,
  childrenIds: [],
  color: '#ff7b7b', // Enhanced red - brighter
})

export const createRotationalJoint = (position: Vector3, parentId?: string): Component => ({
  id: generateId(),
  type: 'rotationalJoint',
  position: position.clone(),
  rotation: new Euler(0, 0, 0),
  scale: new Vector3(0.3, 0.3, 0.3),
  parentId,
  childrenIds: [],
  color: '#61df76', // Enhanced green - more vibrant
  jointAxis: new Vector3(0, 1, 0),
  jointAngle: 0,
})

export const createMotor = (position: Vector3, parentId?: string): Component => ({
  id: generateId(),
  type: 'motor',
  position: position.clone(),
  rotation: new Euler(0, 0, 0),
  scale: new Vector3(0.4, 0.4, 0.4),
  parentId,
  childrenIds: [],
  color: '#ffed4d', // Enhanced yellow - brighter gold
  motorSpeed: 0,
})
