import { Physics } from '@react-three/cannon'

export function PhysicsWorld({ children }: { children: React.ReactNode }) {
  return (
    <Physics
      gravity={[0, -9.81, 0]}
      defaultContactMaterial={{
        friction: 0.6, // Increased friction
        frictionEquationRelaxation: 3,
        frictionEquationStiffness: 1e8,
        restitution: 0.2, // Reduced bounce
        contactEquationStiffness: 1e8,
        contactEquationRelaxation: 4,
      }}
      iterations={15} // More iterations for better stability
      tolerance={0.0001}
      allowSleep={false}
    >
      {children}
    </Physics>
  )
}