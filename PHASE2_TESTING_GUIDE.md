# Phase 2 Testing Guide

## Quick Start Testing

### Browser Console Testing
Open the browser console and run:
```javascript
// Run all Phase 2 tests
testPhase2()

// Or test individual features
testAI()      // Test AI service
testIK()      // Test Inverse Kinematics
testPath()    // Test Path Planning
testValidation()  // Test Structure Validation
testLiveCode()    // Test Live Code Generation
testBehavior()    // Test Autonomous Behavior
```

## Manual Testing Steps

### 1. AI-Assisted Editing

**Test Case 1: Add an Arm**
1. Open the AI Panel (in Sidebar)
2. Type: "add an arm"
3. Click "Execute AI Command"
4. ✅ Verify: Components are created (blocks, joints, beams)

**Test Case 2: Extend Component**
1. Select a block component
2. In AI Panel, type: "extend this piece"
3. Click "Execute AI Command"
4. ✅ Verify: Component scale/dimensions increase

**Test Case 3: Autonomous Behavior**
1. Create a robot with motors
2. In AI Panel, enter behavior goal: "wave arm"
3. Click "Generate Behavior"
4. ✅ Verify: Behavior sequence is generated with code

### 2. Inverse Kinematics

**Test Case 1: Basic IK Solve**
1. Create a simple arm:
   - Add a block (base)
   - Add a rotational joint (child of base)
   - Add another rotational joint (child of first joint)
   - Add a block (end effector, child of second joint)
2. Enable IK mode (toggle in IK Controls)
3. Select the end effector block
4. Set target position: X=2, Y=2, Z=0
5. Click "Solve IK"
6. ✅ Verify: Joints rotate to reach target position

**Test Case 2: Drag-to-Solve**
1. With IK mode enabled and end effector selected
2. Click and hold on the canvas
3. Drag mouse to move target
4. ✅ Verify: Joints update in real-time to follow target

**Test Case 3: Unreachable Target**
1. Set target position very far away (X=100, Y=100, Z=100)
2. Click "Solve IK"
3. ✅ Verify: System handles gracefully (may not converge, but doesn't crash)

### 3. Path Planning

**Test Case 1: Straight Path**
1. Open Path Planning panel
2. Select "Straight" path type
3. Set start: X=0, Y=0, Z=0
4. Set end: X=5, Y=0, Z=5
5. Set duration: 2 seconds
6. Click "Generate Path"
7. Select a component
8. Click "Start Path"
9. ✅ Verify: Component moves along straight line from start to end

**Test Case 2: Bezier Path**
1. Select "Bezier" path type
2. Set start and end positions
3. Generate path
4. Start path following
5. ✅ Verify: Component follows curved path

**Test Case 3: Circular Path**
1. Select "Circular" path type
2. Set start and end positions (defines circle)
3. Generate path
4. Start path following
5. ✅ Verify: Component follows circular path

### 4. Structure Validation

**Test Case 1: Overlap Detection**
1. Create two blocks at the same position
2. ✅ Verify: Validator shows overlap error

**Test Case 2: Floating Component**
1. Create a block at high Y position (Y=10) with no connections
2. ✅ Verify: Validator shows floating warning

**Test Case 3: Unsupported Joint**
1. Create a rotational joint with no parent or children
2. ✅ Verify: Validator shows unsupported joint warning

**Test Case 4: Auto-Fix**
1. Create overlapping components
2. Click "Auto-Fix" button
3. ✅ Verify: Components are moved apart (if fix is implemented)

### 5. Live Code Generation

**Test Case 1: Basic Code Generation**
1. Create a robot with 2 motors
2. Open Live Code panel (in Inspector)
3. ✅ Verify: Code is generated with motor definitions

**Test Case 2: Code Updates**
1. Start simulation
2. Watch Live Code panel
3. ✅ Verify: Code updates with simulation time

**Test Case 3: Copy/Download**
1. Generate code
2. Click "Copy" button
3. ✅ Verify: Code is copied to clipboard
4. Click "Download" button
5. ✅ Verify: .ino file is downloaded

### 6. Integration Tests

**Test Case 1: IK + Path Planning**
1. Create arm with IK
2. Solve IK to position
3. Generate path from current position to new position
4. ✅ Verify: Both features work together

**Test Case 2: AI + Validation**
1. Use AI to add components
2. ✅ Verify: Validation runs automatically and shows issues

**Test Case 3: Live Code + Simulation**
1. Start simulation with motors
2. ✅ Verify: Live code updates with motor speeds

## Expected Behaviors

### AI Service
- Responds within 2-5 seconds (API call)
- Falls back to rule-based parsing if API fails
- Creates components at appropriate positions
- Modifies selected components correctly

### Inverse Kinematics
- Solves in < 10 iterations for typical cases
- Handles 2-4 joint chains smoothly
- Updates joints in real-time during drag
- Provides feedback on success/failure

### Path Planning
- Generates smooth paths with proper spacing
- Interpolates positions correctly
- Component follows path at correct speed
- Path completes and stops automatically

### Structure Validation
- Runs automatically on component changes
- Shows errors in red, warnings in yellow
- Auto-fix attempts to resolve issues
- Updates in real-time

### Live Code Generation
- Updates when components change
- Includes all motors and joints
- Code is syntactically correct
- Simulation time is included

## Troubleshooting

### AI Commands Not Working
- Check browser console for API errors
- Verify API key is set in `aiService.ts`
- Try simpler prompts
- Check network connection

### IK Not Solving
- Ensure end effector is selected
- Verify joint chain exists (rotational joints connected)
- Try target closer to current position
- Check browser console for errors

### Path Not Following
- Ensure component is selected
- Verify path was generated
- Check that "Start Path" was clicked
- Verify path has points

### Validation Not Showing
- Check that components are actually overlapping
- Verify components are in scene
- Check browser console for errors

### Code Not Updating
- Ensure "Auto-Update" toggle is on
- Check that components exist
- Verify simulation is running (for time updates)

## Performance Benchmarks

- IK Solve: < 10ms for 2-3 joint chains
- Path Generation: < 5ms for 20-point paths
- Structure Validation: < 50ms for 100 components
- Code Generation: < 20ms for typical robots
- AI Response: 2-5 seconds (network dependent)

## Success Criteria

✅ All features work without errors
✅ UI is responsive and intuitive
✅ No console errors
✅ Features integrate well with Phase 1
✅ Performance is acceptable
✅ Code generation produces valid Arduino code

