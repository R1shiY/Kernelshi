// Hardware Compatibility Layer - Generic Motor and Sensor API
import { Component } from '../types'

export interface HardwareMotor {
  id: string
  pin: number
  speed: number // rad/s
  maxSpeed: number
  minSpeed: number
  direction: 'forward' | 'reverse' | 'brake'
}

export interface HardwareSensor {
  id: string
  type: 'encoder' | 'potentiometer' | 'imu' | 'distance' | 'force'
  pin: number
  value: number
  unit: string
}

export interface HardwarePlatform {
  name: string
  type: 'arduino' | 'raspberry_pi' | 'esp32' | 'stm32' | 'generic'
  motorDrivers: string[]
  sensorSupport: string[]
  pinCount: number
}

export const SUPPORTED_PLATFORMS: HardwarePlatform[] = [
  {
    name: 'Arduino Uno',
    type: 'arduino',
    motorDrivers: ['L298N', 'TB6612FNG', 'Servo'],
    sensorSupport: ['encoder', 'potentiometer', 'imu', 'distance'],
    pinCount: 14
  },
  {
    name: 'Arduino Mega',
    type: 'arduino',
    motorDrivers: ['L298N', 'TB6612FNG', 'Servo'],
    sensorSupport: ['encoder', 'potentiometer', 'imu', 'distance', 'force'],
    pinCount: 54
  },
  {
    name: 'Raspberry Pi 4',
    type: 'raspberry_pi',
    motorDrivers: ['PCA9685', 'L298N', 'TB6612FNG'],
    sensorSupport: ['encoder', 'potentiometer', 'imu', 'distance', 'force', 'camera'],
    pinCount: 40
  },
  {
    name: 'ESP32',
    type: 'esp32',
    motorDrivers: ['L298N', 'TB6612FNG', 'Servo'],
    sensorSupport: ['encoder', 'potentiometer', 'imu', 'distance'],
    pinCount: 34
  },
  {
    name: 'STM32',
    type: 'stm32',
    motorDrivers: ['L298N', 'DRV8833', 'Servo'],
    sensorSupport: ['encoder', 'potentiometer', 'imu', 'distance', 'force'],
    pinCount: 50
  }
]

export function mapComponentsToHardware(
  components: Component[],
  platform: HardwarePlatform
): { motors: HardwareMotor[]; sensors: HardwareSensor[] } {
  const motors: HardwareMotor[] = []
  const sensors: HardwareSensor[] = []
  
  const motorComponents = components.filter(c => c.type === 'motor')
  const jointComponents = components.filter(c => 
    c.type === 'rotationalJoint' || c.type === 'fixedJoint'
  )
  
  // Map motors
  motorComponents.forEach((motor, index) => {
    const pin = Math.min(index + 2, platform.pinCount - 1)
    motors.push({
      id: motor.id,
      pin,
      speed: motor.motorSpeed || 0,
      maxSpeed: 5.0, // rad/s
      minSpeed: -5.0,
      direction: motor.motorSpeed && motor.motorSpeed > 0 ? 'forward' : 'reverse'
    })
  })
  
  // Map joints as sensors (potentiometers/encoders)
  jointComponents.forEach((joint, index) => {
    const pin = Math.min(motorComponents.length + index + 2, platform.pinCount - 1)
    sensors.push({
      id: joint.id,
      type: 'potentiometer',
      pin,
      value: joint.jointAngle || 0,
      unit: 'rad'
    })
  })
  
  return { motors, sensors }
}

export function generateHardwareAbstractionCode(
  motors: HardwareMotor[],
  sensors: HardwareSensor[],
  platform: HardwarePlatform
): string {
  let code = `// Hardware Abstraction Layer for ${platform.name}\n`
  code += `// Generated: ${new Date().toISOString()}\n\n`
  
  // Platform-specific includes
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `#include <Arduino.h>\n`
    if (platform.motorDrivers.includes('Servo')) {
      code += `#include <Servo.h>\n`
    }
  } else if (platform.type === 'raspberry_pi') {
    code += `import RPi.GPIO as GPIO\n`
    code += `import time\n`
  }
  
  code += `\n`
  
  // Motor class
  code += `class Motor {\n`
  code += `private:\n`
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `    Servo servo;\n`
    code += `    int pin;\n`
  } else {
    code += `    int pin;\n`
  }
  code += `    float currentSpeed;\n`
  code += `    float maxSpeed;\n`
  code += `    float minSpeed;\n\n`
  
  code += `public:\n`
  code += `    Motor(int motorPin, float max = 5.0, float min = -5.0) {\n`
  code += `        pin = motorPin;\n`
  code += `        maxSpeed = max;\n`
  code += `        minSpeed = min;\n`
  code += `        currentSpeed = 0.0;\n`
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `        servo.attach(pin);\n`
  }
  code += `    }\n\n`
  
  code += `    void setSpeed(float speed) {\n`
  code += `        currentSpeed = constrain(speed, minSpeed, maxSpeed);\n`
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `        int angle = map(currentSpeed * 100, minSpeed * 100, maxSpeed * 100, 0, 180);\n`
    code += `        servo.write(angle);\n`
  } else {
    code += `        // Implement platform-specific motor control\n`
  }
  code += `    }\n\n`
  
  code += `    float getSpeed() const {\n`
  code += `        return currentSpeed;\n`
  code += `    }\n`
  code += `};\n\n`
  
  // Sensor class
  code += `class Sensor {\n`
  code += `private:\n`
  code += `    int pin;\n`
  code += `    String type;\n`
  code += `    float value;\n\n`
  
  code += `public:\n`
  code += `    Sensor(int sensorPin, String sensorType) {\n`
  code += `        pin = sensorPin;\n`
  code += `        type = sensorType;\n`
  code += `        value = 0.0;\n`
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `        pinMode(pin, INPUT);\n`
  }
  code += `    }\n\n`
  
  code += `    float read() {\n`
  if (platform.type === 'arduino' || platform.type === 'esp32') {
    code += `        value = analogRead(pin) / 1023.0 * 2 * PI;\n`
  } else {
    code += `        // Implement platform-specific sensor reading\n`
  }
  code += `        return value;\n`
  code += `    }\n\n`
  
  code += `    float getValue() const {\n`
  code += `        return value;\n`
  code += `    }\n`
  code += `};\n\n`
  
  // Hardware mapping
  code += `// Hardware Mapping\n`
  motors.forEach((motor, i) => {
    code += `Motor motor_${i}(${motor.pin}, ${motor.maxSpeed}, ${motor.minSpeed});\n`
  })
  code += `\n`
  
  sensors.forEach((sensor, i) => {
    code += `Sensor sensor_${i}(${sensor.pin}, "${sensor.type}");\n`
  })
  code += `\n`
  
  // Control functions
  code += `void setMotorSpeed(int motorId, float speed) {\n`
  code += `    switch(motorId) {\n`
  motors.forEach((_, i) => {
    code += `        case ${i}:\n`
    code += `            motor_${i}.setSpeed(speed);\n`
    code += `            break;\n`
  })
  code += `    }\n`
  code += `}\n\n`
  
  code += `float readSensor(int sensorId) {\n`
  code += `    switch(sensorId) {\n`
  sensors.forEach((_, i) => {
    code += `        case ${i}:\n`
    code += `            return sensor_${i}.read();\n`
  })
  code += `        default:\n`
  code += `            return 0.0;\n`
  code += `    }\n`
  code += `}\n`
  
  return code
}

