# Manual Testing Checklist - Kernel IDE Phase 1

Use this checklist to manually test all features in the browser.

## Setup
- [ ] Run `npm run dev`
- [ ] Open browser to `http://localhost:3000`
- [ ] Open browser console (F12)
- [ ] Verify no errors in console

## 1. Canvas & 3D Scene
- [ ] 3D canvas is visible
- [ ] Grid is visible on the ground
- [ ] Camera can be rotated (click + drag)
- [ ] Camera can be panned (right-click + drag or middle mouse)
- [ ] Camera can be zoomed (scroll wheel)
- [ ] Scene has proper lighting
- [ ] No console errors

## 2. Component Creation (Drag-and-Drop)
- [ ] Drag "Block" from sidebar → Component appears in scene
- [ ] Drag "Beam" from sidebar → Component appears in scene
- [ ] Drag "Fixed Joint" from sidebar → Component appears in scene
- [ ] Drag "Rotational Joint" from sidebar → Component appears in scene
- [ ] Drag "Motor" from sidebar → Component appears in scene
- [ ] All components have correct colors
- [ ] All components have correct shapes

## 3. Component Selection
- [ ] Click on a component → Component highlights
- [ ] Click on another component → Selection changes
- [ ] Click on empty space → Selection clears
- [ ] Selected component shows wireframe outline
- [ ] Selected component has emissive glow

## 4. Inspector Panel
- [ ] Select a component → Inspector shows properties
- [ ] No selection → Inspector shows "No component selected"
- [ ] Position X field is editable
- [ ] Position Y field is editable
- [ ] Position Z field is editable
- [ ] Change position → Component moves in scene
- [ ] Rotation fields are editable (in degrees)
- [ ] Change rotation → Component rotates
- [ ] For blocks/beams: Dimensions are editable
- [ ] Change dimensions → Geometry updates

## 5. Motor Properties
- [ ] Add a motor component
- [ ] Select the motor → Inspector shows motor speed
- [ ] Motor speed slider is visible
- [ ] Change motor speed → Value updates
- [ ] Motor speed range: -5 to 5

## 6. Hierarchy System
- [ ] Add a block (this is the parent)
- [ ] Select the block
- [ ] Add another block → It becomes a child
- [ ] Check hierarchy tree → Shows parent-child relationship
- [ ] Add multiple children → All appear under parent
- [ ] Click parent in hierarchy → Selects parent
- [ ] Click child in hierarchy → Selects child
- [ ] Hierarchy tree shows correct indentation

## 7. Component Deletion
- [ ] Add a parent with children
- [ ] Click delete (×) on parent → Parent and all children deleted
- [ ] Add components again
- [ ] Click delete on child → Only child deleted
- [ ] Parent's childrenIds updated correctly

## 8. Physics Simulation
- [ ] Add a block component
- [ ] Click "Start" button → Simulation starts
- [ ] Block falls due to gravity
- [ ] Add multiple blocks → They collide
- [ ] Components with parentId have mass 0 (don't fall)
- [ ] Click "Pause" → Simulation pauses
- [ ] Click "Resume" → Simulation resumes
- [ ] Click "Reset" → Components return to initial positions

## 9. Motor Control During Simulation
- [ ] Add a motor component
- [ ] Start simulation
- [ ] Motor control panel appears in sidebar
- [ ] Adjust motor speed slider → Motor rotates
- [ ] Change speed to negative → Motor rotates opposite direction
- [ ] Pause simulation → Motor stops
- [ ] Resume simulation → Motor continues
- [ ] Add multiple motors → Each has own slider

## 10. Project Management
- [ ] Click "New" → Prompt appears
- [ ] Enter project name → Project created
- [ ] Add some components
- [ ] Click "Save" → JSON file downloads
- [ ] Open downloaded JSON → Verify structure
- [ ] Click "Load" → File picker opens
- [ ] Select saved project → Components restored
- [ ] Verify all components are correct
- [ ] Verify positions are correct
- [ ] Verify hierarchy is preserved

## 11. Code Export
- [ ] Add at least one motor
- [ ] Set motor speeds to different values
- [ ] Click "Export Code" → .ino file downloads
- [ ] Open downloaded file
- [ ] Verify code includes:
  - [ ] Motor pin definitions
  - [ ] Motor speed variables
  - [ ] Setup function
  - [ ] Loop function
  - [ ] Robot structure comments
- [ ] Try export without motors → Alert shown

## 12. Edge Cases
- [ ] Delete all components → Empty state shown
- [ ] Select component, then delete it → Inspector shows empty
- [ ] Save empty project → JSON downloads
- [ ] Load invalid JSON → Error shown
- [ ] Rapidly add/delete components → No errors
- [ ] Start simulation with no components → No errors
- [ ] Export code with no motors → Alert shown

## 13. UI/UX
- [ ] Sidebar is responsive
- [ ] Inspector panel is responsive
- [ ] Toolbar buttons are clickable
- [ ] Hover effects work on components
- [ ] Hover effects work on buttons
- [ ] Colors are consistent
- [ ] Text is readable
- [ ] Layout is clean

## 14. Performance
- [ ] Scene renders smoothly with 5 components
- [ ] Scene renders smoothly with 10 components
- [ ] Physics simulation runs at acceptable FPS
- [ ] No lag when adding components
- [ ] No lag when updating properties
- [ ] No memory leaks (check browser dev tools)

## 15. Browser Console Tests
- [ ] Open console
- [ ] Run `window.testKernelFeatures()`
- [ ] Verify all tests pass
- [ ] Check for any warnings
- [ ] Check for any errors

## Test Results Summary

**Date:** _______________
**Tester:** _______________
**Browser:** _______________
**OS:** _______________

**Total Tests:** 100+
**Passed:** _______
**Failed:** _______
**Notes:** 

_________________________________________________

## Issues Found

1. _________________________________________________
2. _________________________________________________
3. _________________________________________________

## Recommendations

1. _________________________________________________
2. _________________________________________________
3. _________________________________________________
