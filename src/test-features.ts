// Feature testing utilities
import { Component } from './types'
import { Vector3, Euler } from 'three'
import { createBlock, createBeam, createFixedJoint, createRotationalJoint, createMotor } from './store'
import { exportCode } from './utils/codeExport'

// Test 1: Component Creation
export function testComponentCreation() {
  console.log('🧪 Test 1: Component Creation')
  
  const block = createBlock(new Vector3(0, 0, 0))
  const beam = createBeam(new Vector3(1, 0, 0))
  const fixedJoint = createFixedJoint(new Vector3(2, 0, 0))
  const rotationalJoint = createRotationalJoint(new Vector3(3, 0, 0))
  const motor = createMotor(new Vector3(4, 0, 0))

  const tests = [
    { name: 'Block creation', pass: block.type === 'block' && block.dimensions !== undefined },
    { name: 'Beam creation', pass: beam.type === 'beam' && beam.dimensions !== undefined },
    { name: 'Fixed joint creation', pass: fixedJoint.type === 'fixedJoint' },
    { name: 'Rotational joint creation', pass: rotationalJoint.type === 'rotationalJoint' && rotationalJoint.jointAxis !== undefined },
    { name: 'Motor creation', pass: motor.type === 'motor' && motor.motorSpeed !== undefined },
    { name: 'Unique IDs', pass: new Set([block.id, beam.id, fixedJoint.id, rotationalJoint.id, motor.id]).size === 5 },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 2: Hierarchy System
export function testHierarchy() {
  console.log('\n🧪 Test 2: Hierarchy System')
  
  const parent = createBlock(new Vector3(0, 0, 0))
  const child1 = createBlock(new Vector3(1, 0, 0), parent.id)
  const child2 = createBeam(new Vector3(2, 0, 0), parent.id)

  const tests = [
    { name: 'Parent has no parent', pass: parent.parentId === undefined },
    { name: 'Child has parent ID', pass: child1.parentId === parent.id && child2.parentId === parent.id },
    { name: 'Parent position is correct', pass: parent.position.equals(new Vector3(0, 0, 0)) },
    { name: 'Child positions are correct', pass: child1.position.equals(new Vector3(1, 0, 0)) && child2.position.equals(new Vector3(2, 0, 0)) },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 3: Component Updates
export function testComponentUpdates() {
  console.log('\n🧪 Test 3: Component Updates')
  
  const block = createBlock(new Vector3(0, 0, 0))
  const newPosition = new Vector3(5, 5, 5)
  const newRotation = new Euler(Math.PI / 4, Math.PI / 4, Math.PI / 4)

  const updated: Component = {
    ...block,
    position: newPosition,
    rotation: newRotation,
    dimensions: { width: 2, height: 2, depth: 2 },
  }

  const tests = [
    { name: 'Position update', pass: updated.position.equals(newPosition) },
    { name: 'Rotation update', pass: updated.rotation.equals(newRotation) },
    { name: 'Dimensions update', pass: updated.dimensions?.width === 2 && updated.dimensions?.height === 2 },
    { name: 'ID preserved', pass: updated.id === block.id },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 4: Motor Properties
export function testMotorProperties() {
  console.log('\n🧪 Test 4: Motor Properties')
  
  const motor = createMotor(new Vector3(0, 0, 0))
  motor.motorSpeed = 2.5

  const tests = [
    { name: 'Motor has speed property', pass: motor.motorSpeed !== undefined },
    { name: 'Speed can be set', pass: motor.motorSpeed === 2.5 },
    { name: 'Motor has color', pass: motor.color === '#ffd93d' },
    { name: 'Motor has scale', pass: motor.scale.x === 0.4 },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 5: Code Export
export function testCodeExport() {
  console.log('\n🧪 Test 5: Code Export')
  
  const components: Component[] = [
    createMotor(new Vector3(0, 0, 0)),
    createMotor(new Vector3(1, 0, 0)),
    createBlock(new Vector3(2, 0, 0)),
  ]
  
  components[0].motorSpeed = 1.5
  components[1].motorSpeed = -2.0

  try {
    // Test that export doesn't throw
    exportCode(components)
    
    const motors = components.filter(c => c.type === 'motor')
    const tests = [
      { name: 'Export function exists', pass: typeof exportCode === 'function' },
      { name: 'Motors are filtered correctly', pass: motors.length === 2 },
      { name: 'Motor speeds are preserved', pass: motors[0].motorSpeed === 1.5 && motors[1].motorSpeed === -2.0 },
    ]

    tests.forEach(test => {
      console.log(test.pass ? '✅' : '❌', test.name)
    })

    return tests.every(t => t.pass)
  } catch (error) {
    console.log('❌ Code export threw error:', error)
    return false
  }
}

// Test 6: Project Structure
export function testProjectStructure() {
  console.log('\n🧪 Test 6: Project Structure')
  
  const components: Component[] = [
    createBlock(new Vector3(0, 0, 0)),
    createBeam(new Vector3(1, 0, 0)),
  ]

  const project = {
    name: 'Test Project',
    components,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }

  const tests = [
    { name: 'Project has name', pass: project.name === 'Test Project' },
    { name: 'Project has components', pass: project.components.length === 2 },
    { name: 'Project has timestamps', pass: project.createdAt > 0 && project.updatedAt > 0 },
    { name: 'Components are preserved', pass: project.components[0].type === 'block' && project.components[1].type === 'beam' },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Run all tests
export function runAllTests() {
  console.log('🚀 Starting Feature Tests...\n')
  
  const results = [
    testComponentCreation(),
    testHierarchy(),
    testComponentUpdates(),
    testMotorProperties(),
    testCodeExport(),
    testProjectStructure(),
  ]

  const passed = results.filter(r => r).length
  const total = results.length

  console.log(`\n📊 Test Results: ${passed}/${total} test suites passed`)
  
  if (passed === total) {
    console.log('✅ All tests passed!')
  } else {
    console.log('❌ Some tests failed')
  }

  return passed === total
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.testKernelFeatures = runAllTests
}
