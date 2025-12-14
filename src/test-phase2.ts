// Phase 2 Feature Testing Suite
import { Component } from './types'
import { Vector3 } from 'three'
import { createBlock, createRotationalJoint, createMotor } from './store'
import { solveIK, findJointChain } from './utils/inverseKinematics'
import { generateStraightPath, generateBezierPath, generateCircularPath, getPathPosition } from './utils/pathPlanning'
import { validateStructure, detectOverlaps } from './utils/structureValidator'
import { generateLiveCode } from './utils/liveCodeGenerator'
import { processAICommand, generateAutonomousBehavior } from './services/aiService'
import { useStore } from './store'

// Test 1: AI Service
export async function testAIService() {
  console.log('🧪 Test 1: AI Service')
  
  const components: Component[] = [
    createBlock(new Vector3(0, 0, 0)),
    createMotor(new Vector3(1, 0, 0)),
  ]

  try {
    const response = await processAICommand('add an arm', components)
    const tests = [
      { name: 'AI response received', pass: response !== null },
      { name: 'Has commands', pass: Array.isArray(response.commands) },
      { name: 'Has explanation', pass: typeof response.explanation === 'string' },
    ]

    tests.forEach(test => {
      console.log(test.pass ? '✅' : '❌', test.name)
    })

    return tests.every(t => t.pass)
  } catch (error) {
    console.log('❌ AI Service Error:', error)
    return false
  }
}

// Test 2: Inverse Kinematics
export function testInverseKinematics() {
  console.log('\n🧪 Test 2: Inverse Kinematics')
  
  const base = createBlock(new Vector3(0, 0, 0))
  const joint1 = createRotationalJoint(new Vector3(0, 1, 0))
  joint1.parentId = base.id
  const joint2 = createRotationalJoint(new Vector3(0, 2, 0))
  joint2.parentId = joint1.id
  const endEffector = createBlock(new Vector3(0, 3, 0))
  endEffector.parentId = joint2.id

  const components = [base, joint1, joint2, endEffector]
  const jointChain = findJointChain(components, endEffector)

  const tests = [
    { name: 'Joint chain found', pass: jointChain.length > 0 },
    { name: 'Correct number of joints', pass: jointChain.length === 2 },
    { name: 'Joint chain has link lengths', pass: jointChain.every(j => j.linkLength > 0) },
  ]

  if (jointChain.length > 0) {
    const target = new Vector3(2, 2, 0)
    const solution = solveIK(jointChain, target)
    
    tests.push(
      { name: 'IK solver runs', pass: solution.iterations > 0 },
      { name: 'IK returns angles', pass: solution.angles.length === jointChain.length },
      { name: 'IK angles are numbers', pass: solution.angles.every(a => typeof a === 'number') }
    )
  }

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 3: Path Planning
export function testPathPlanning() {
  console.log('\n🧪 Test 3: Path Planning')
  
  const start = new Vector3(0, 0, 0)
  const end = new Vector3(5, 0, 5)
  
  const straightPath = generateStraightPath(start, end, 2, 20)
  const bezierPath = generateBezierPath(
    start,
    new Vector3(2, 2, 2),
    new Vector3(3, 2, 3),
    end,
    2,
    20
  )
  const circularPath = generateCircularPath(new Vector3(2.5, 0, 2.5), 3, 2, 20)

  const tests = [
    { name: 'Straight path generated', pass: straightPath.points.length > 0 },
    { name: 'Straight path has correct duration', pass: straightPath.duration === 2 },
    { name: 'Straight path starts at start', pass: straightPath.points[0].position.distanceTo(start) < 0.1 },
    { name: 'Straight path ends at end', pass: straightPath.points[straightPath.points.length - 1].position.distanceTo(end) < 0.1 },
    { name: 'Bezier path generated', pass: bezierPath.points.length > 0 },
    { name: 'Circular path generated', pass: circularPath.points.length > 0 },
    { name: 'Path position interpolation works', pass: getPathPosition(straightPath, 1) !== null },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 4: Structure Validation
export function testStructureValidation() {
  console.log('\n🧪 Test 4: Structure Validation')
  
  const overlapping1 = createBlock(new Vector3(0, 0, 0))
  const overlapping2 = createBlock(new Vector3(0.1, 0, 0)) // Overlapping
  
  const floating = createBlock(new Vector3(0, 5, 0)) // Floating
  
  const unsupportedJoint = createRotationalJoint(new Vector3(10, 10, 10)) // No connections

  const components = [overlapping1, overlapping2, floating, unsupportedJoint]
  const issues = validateStructure(components)

  const tests = [
    { name: 'Validation runs', pass: Array.isArray(issues) },
    { name: 'Overlaps detected', pass: issues.some(i => i.type === 'overlap') },
    { name: 'Floating components detected', pass: issues.some(i => i.type === 'floating') },
    { name: 'Unsupported joints detected', pass: issues.some(i => i.type === 'unsupported') },
    { name: 'Issues have severity', pass: issues.every(i => i.severity === 'error' || i.severity === 'warning') },
    { name: 'Issues have messages', pass: issues.every(i => typeof i.message === 'string') },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 5: Live Code Generation
export function testLiveCodeGeneration() {
  console.log('\n🧪 Test 5: Live Code Generation')
  
  const components: Component[] = [
    createMotor(new Vector3(0, 0, 0)),
    createMotor(new Vector3(1, 0, 0)),
    createBlock(new Vector3(2, 0, 0)),
    createRotationalJoint(new Vector3(3, 0, 0)),
  ]

  components[0].motorSpeed = 1.5
  components[1].motorSpeed = -2.0
  components[3].jointAngle = Math.PI / 4

  const code = generateLiveCode(components, 1.5)

  const tests = [
    { name: 'Code generated', pass: typeof code === 'string' && code.length > 0 },
    { name: 'Code includes motors', pass: code.includes('MOTOR') },
    { name: 'Code includes motor speeds', pass: code.includes('motor_0_speed') },
    { name: 'Code includes joint angles', pass: code.includes('joint_') },
    { name: 'Code includes setup function', pass: code.includes('void setup()') },
    { name: 'Code includes loop function', pass: code.includes('void loop()') },
    { name: 'Code includes simulation time', pass: code.includes('1.5') },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 6: Autonomous Behavior
export async function testAutonomousBehavior() {
  console.log('\n🧪 Test 6: Autonomous Behavior')
  
  const components: Component[] = [
    createMotor(new Vector3(0, 0, 0)),
    createMotor(new Vector3(1, 0, 0)),
  ]

  try {
    const result = await generateAutonomousBehavior(components, 'wave arm')
    
    const tests = [
      { name: 'Behavior generated', pass: result !== null },
      { name: 'Has sequence', pass: Array.isArray(result.sequence) },
      { name: 'Has code', pass: typeof result.code === 'string' },
      { name: 'Sequence has steps', pass: result.sequence.length > 0 },
      { name: 'Sequence steps have time', pass: result.sequence.every((s: any) => typeof s.time === 'number') },
      { name: 'Sequence steps have motor speeds', pass: result.sequence.every((s: any) => Array.isArray(s.motorSpeeds)) },
    ]

    tests.forEach(test => {
      console.log(test.pass ? '✅' : '❌', test.name)
    })

    return tests.every(t => t.pass)
  } catch (error) {
    console.log('❌ Autonomous Behavior Error:', error)
    return false
  }
}

// Test 7: IK Joint Chain Finding
export function testIKJointChain() {
  console.log('\n🧪 Test 7: IK Joint Chain Finding')
  
  const base = createBlock(new Vector3(0, 0, 0))
  const joint1 = createRotationalJoint(new Vector3(0, 1, 0))
  joint1.parentId = base.id
  const joint2 = createRotationalJoint(new Vector3(0, 2, 0))
  joint2.parentId = joint1.id
  const endEffector = createBlock(new Vector3(0, 3, 0))
  endEffector.parentId = joint2.id

  const components = [base, joint1, joint2, endEffector]
  const chain = findJointChain(components, endEffector)

  const tests = [
    { name: 'Chain found', pass: chain.length > 0 },
    { name: 'Chain has correct joints', pass: chain.length === 2 },
    { name: 'Chain joints are rotational', pass: chain.every(j => j.component.type === 'rotationalJoint') },
    { name: 'Chain has link lengths', pass: chain.every(j => j.linkLength > 0) },
    { name: 'Chain has axes', pass: chain.every(j => j.axis !== undefined) },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 8: Path Position Interpolation
export function testPathInterpolation() {
  console.log('\n🧪 Test 8: Path Position Interpolation')
  
  const start = new Vector3(0, 0, 0)
  const end = new Vector3(10, 0, 10)
  const path = generateStraightPath(start, end, 2, 20)

  const posAtStart = getPathPosition(path, 0)
  const posAtMiddle = getPathPosition(path, 1)
  const posAtEnd = getPathPosition(path, 2)
  const posOutOfBounds = getPathPosition(path, 3)

  const tests = [
    { name: 'Position at start time', pass: posAtStart !== null && posAtStart!.distanceTo(start) < 0.1 },
    { name: 'Position at end time', pass: posAtEnd !== null && posAtEnd!.distanceTo(end) < 0.1 },
    { name: 'Position at middle time', pass: posAtMiddle !== null },
    { name: 'Position out of bounds returns null', pass: posOutOfBounds === null },
    { name: 'Position interpolation is smooth', pass: posAtMiddle !== null && posAtMiddle!.distanceTo(start) > 0 },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 9: Overlap Detection
export function testOverlapDetection() {
  console.log('\n🧪 Test 9: Overlap Detection')
  
  const comp1 = createBlock(new Vector3(0, 0, 0))
  const comp2 = createBlock(new Vector3(0.05, 0, 0)) // Very close - should overlap
  const comp3 = createBlock(new Vector3(5, 5, 5)) // Far away - should not overlap

  const components = [comp1, comp2, comp3]
  const overlaps = detectOverlaps(components)

  const tests = [
    { name: 'Overlap detection runs', pass: Array.isArray(overlaps) },
    { name: 'Overlaps detected', pass: overlaps.length > 0 },
    { name: 'Overlaps have correct type', pass: overlaps.every(o => o.type === 'overlap') },
    { name: 'Overlaps have component IDs', pass: overlaps.every(o => o.componentIds.length === 2) },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Test 10: Store Integration
export function testStoreIntegration() {
  console.log('\n🧪 Test 10: Store Integration')
  
  const store = useStore.getState()

  const tests = [
    { name: 'IK mode state exists', pass: typeof store.ikMode === 'boolean' },
    { name: 'Path planning state exists', pass: store.pathPlanning !== undefined },
    { name: 'Autonomous behavior state exists', pass: store.autonomousBehavior !== undefined },
    { name: 'Validation issues state exists', pass: Array.isArray(store.validationIssues) },
    { name: 'Live code state exists', pass: typeof store.liveCode === 'string' },
    { name: 'setIKMode function exists', pass: typeof store.setIKMode === 'function' },
    { name: 'setPathPlanning function exists', pass: typeof store.setPathPlanning === 'function' },
    { name: 'setAutonomousBehavior function exists', pass: typeof store.setAutonomousBehavior === 'function' },
    { name: 'setValidationIssues function exists', pass: typeof store.setValidationIssues === 'function' },
    { name: 'setLiveCode function exists', pass: typeof store.setLiveCode === 'function' },
  ]

  tests.forEach(test => {
    console.log(test.pass ? '✅' : '❌', test.name)
  })

  return tests.every(t => t.pass)
}

// Run all Phase 2 tests
export async function runAllPhase2Tests() {
  console.log('🚀 Starting Phase 2 Feature Tests...\n')
  
  const results = [
    await testAIService(),
    testInverseKinematics(),
    testPathPlanning(),
    testStructureValidation(),
    testLiveCodeGeneration(),
    await testAutonomousBehavior(),
    testIKJointChain(),
    testPathInterpolation(),
    testOverlapDetection(),
    testStoreIntegration(),
  ]

  const passed = results.filter(r => r).length
  const total = results.length

  console.log(`\n📊 Phase 2 Test Results: ${passed}/${total} test suites passed`)
  
  if (passed === total) {
    console.log('✅ All Phase 2 tests passed!')
  } else {
    console.log('❌ Some Phase 2 tests failed')
  }

  return passed === total
}

// Export for browser console
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.testPhase2 = runAllPhase2Tests
  // @ts-ignore
  window.testAI = testAIService
  // @ts-ignore
  window.testIK = testInverseKinematics
  // @ts-ignore
  window.testPath = testPathPlanning
  // @ts-ignore
  window.testValidation = testStructureValidation
  // @ts-ignore
  window.testLiveCode = testLiveCodeGeneration
  // @ts-ignore
  window.testBehavior = testAutonomousBehavior
}
