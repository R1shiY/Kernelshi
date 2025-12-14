import { Component } from '../types'

export function exportCode(components: Component[]) {
  const motors = components.filter((c) => c.type === 'motor')
  
  if (motors.length === 0) {
    alert('No motors found to export')
    return
  }

  const code = `// Kernel IDE - Generated Motor Control Code
// Generated: ${new Date().toISOString()}

#include <Arduino.h>

// Motor definitions
${motors
  .map(
    (motor, index) => `const int MOTOR_${index}_PIN = ${index + 2}; // Motor ID: ${motor.id.slice(0, 6)}`
  )
  .join('\n')}

// Motor speeds (rad/s)
${motors
  .map((motor, index) => `float motor_${index}_speed = ${motor.motorSpeed || 0.0};`)
  .join('\n')}

void setup() {
  Serial.begin(9600);
  
  // Initialize motor pins
${motors.map((_, index) => `  pinMode(MOTOR_${index}_PIN, OUTPUT);`).join('\n')}
  
  Serial.println("Kernel Robot Control Started");
}

void loop() {
  // Update motor speeds
${motors
  .map(
    (_motor, index) =>
      `  analogWrite(MOTOR_${index}_PIN, map(motor_${index}_speed, -5.0, 5.0, 0, 255));`
  )
  .join('\n')}
  
  // Add your control logic here
  // Example: motor_0_speed = sin(millis() / 1000.0) * 2.0;
  
  delay(10); // Control loop delay
}

/*
Robot Structure:
${components
  .map((c) => `- ${c.type} (ID: ${c.id.slice(0, 6)}) at (${c.position.x.toFixed(2)}, ${c.position.y.toFixed(2)}, ${c.position.z.toFixed(2)})`)
  .join('\n')}
*/
`

  // Create download
  const blob = new Blob([code], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'robot_control.ino'
  link.click()
  URL.revokeObjectURL(url)
}
