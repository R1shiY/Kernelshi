// Live Code Generation - Updates as simulation changes
import { Component } from '../types'

export function generateLiveCode(components: Component[], simulationTime: number): string {
  const motors = components.filter(c => c.type === 'motor')
  const joints = components.filter(c => c.type === 'rotationalJoint' || c.type === 'fixedJoint')
  
  const code = `// Kernel IDE - Live Generated Code
// Generated: ${new Date().toISOString()}
// Simulation Time: ${simulationTime.toFixed(2)}s

#include <Arduino.h>
#include <Servo.h>

// Motor definitions
${motors.map((motor, i) => 
  `const int MOTOR_${i}_PIN = ${i + 2}; // ${motor.type} ID: ${motor.id.slice(0, 6)}`
).join('\n')}

// Motor objects
${motors.map((_, i) => `Servo motor_${i};`).join('\n')}

// Current motor speeds (rad/s)
${motors.map((motor, i) => 
  `float motor_${i}_speed = ${motor.motorSpeed || 0.0};`
).join('\n')}

// Joint angles (rad)
${joints.map((joint, i) => 
  `float joint_${i}_angle = ${joint.jointAngle || 0.0};`
).join('\n')}

void setup() {
  Serial.begin(9600);
  
  // Initialize motors
${motors.map((_, i) => `  motor_${i}.attach(MOTOR_${i}_PIN);`).join('\n')}
  
  Serial.println("Kernel Robot Control - Live Code");
  Serial.print("Motors: ");
  Serial.println(${motors.length});
  Serial.print("Joints: ");
  Serial.println(${joints.length});
}

void loop() {
  unsigned long currentTime = millis();
  float time = currentTime / 1000.0;
  
  // Update motor speeds based on time
${motors.map((motor, i) => {
  if (motor.motorSpeed) {
    return `  motor_${i}_speed = ${motor.motorSpeed} * sin(time * 0.5);`
  }
  return `  motor_${i}_speed = 0.0;`
}).join('\n')}
  
  // Apply motor speeds
${motors.map((_, i) => 
  `  motor_${i}.write(map(motor_${i}_speed, -5.0, 5.0, 0, 180));`
).join('\n')}
  
  // Update joint angles
${joints.map((joint, i) => {
  if (joint.jointAngle) {
    return `  joint_${i}_angle = ${joint.jointAngle} + sin(time * 0.3) * 0.5;`
  }
  return `  joint_${i}_angle = 0.0;`
}).join('\n')}
  
  // Serial output for debugging
  if (currentTime % 1000 < 10) {
    Serial.print("Time: ");
    Serial.print(time);
    Serial.print("s | Motors: ");
${motors.map((_, i) => 
  `    Serial.print(motor_${i}_speed); Serial.print(" ");`
).join('\n')}
    Serial.println();
  }
  
  delay(10); // Control loop delay
}

/*
Robot Structure:
${components.map(c => 
  `- ${c.type} (ID: ${c.id.slice(0, 6)}) at (${c.position.x.toFixed(2)}, ${c.position.y.toFixed(2)}, ${c.position.z.toFixed(2)})`
).join('\n')}

Component Count: ${components.length}
Motors: ${motors.length}
Joints: ${joints.length}
*/
`

  return code
}
