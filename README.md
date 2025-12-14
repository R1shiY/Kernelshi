# Kernel IDE - Phase 1 MVP

A robotics IDE for building, simulating, and exporting robot control code.

## Features (Phase 1)

- **3D Canvas**: Place, move, and rotate robot parts in a 3D workspace
- **Drag-and-Drop Components**: Blocks, beams, joints, and motors
- **Hierarchy System**: Parent-child relationships between parts
- **Joint Types**: Fixed joints and rotational joints
- **Motor Control**: Attach motors with speed control
- **Inspector Panel**: Edit position, rotation, and motor properties
- **Physics Simulation**: Gravity, collisions, and joint constraints
- **Simulation Controls**: Start, pause, and reset simulation
- **Motor Control Sliders**: Real-time motor speed adjustment during simulation
- **Project System**: Create, save, and load projects locally
- **Code Export**: Generate Arduino-compatible motor control code

## Getting Started

### Installation

```bash
npm install
```

### Environment Setup

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Add your OpenAI API key to `.env`:
```
VITE_OPENAI_API_KEY=your_actual_api_key_here
```

Get your API key from: https://platform.openai.com/api-keys

### Development

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Build

```bash
npm run build
```

## Usage

1. **Add Components**: Drag components from the sidebar onto the canvas
2. **Select Components**: Click on components to select them
3. **Edit Properties**: Use the inspector panel to modify position, rotation, and motor speeds
4. **Build Hierarchy**: Select a component before adding a new one to make it a child
5. **Simulate**: Click "Start" to begin physics simulation
6. **Control Motors**: Use the motor control sliders in the sidebar during simulation
7. **Export Code**: Click "Export Code" to generate Arduino control code

## Project Structure

```
src/
  components/     # React components
  utils/          # Utility functions
  types.ts        # TypeScript type definitions
  store.ts        # Zustand state management
  App.tsx         # Main application component
  main.tsx        # Entry point
```

## Technologies

- React 18
- TypeScript
- Three.js / React Three Fiber
- Cannon.js (Physics)
- Zustand (State Management)
- Vite (Build Tool)

## Phase 1 Status

✅ All Phase 1 features implemented and functional
