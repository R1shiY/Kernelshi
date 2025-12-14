// AI Service for Kernel IDE - OpenAI Integration
const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || ''
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

export interface AICommand {
  type: 'add' | 'modify' | 'remove' | 'fix'
  componentType?: 'block' | 'beam' | 'fixedJoint' | 'rotationalJoint' | 'motor'
  action?: string
  position?: { x: number; y: number; z: number }
  modifications?: Record<string, any>
  fixes?: string[]
}

export interface AIResponse {
  commands: AICommand[]
  explanation: string
}

export async function processAICommand(
  prompt: string,
  currentComponents: any[],
  selectedComponentId?: string
): Promise<AIResponse> {
  try {
    const systemPrompt = `You are an AI assistant for Kernel IDE, a robotics editor. 
Analyze user prompts and generate commands to modify the robot structure.

Available component types: block, beam, fixedJoint, rotationalJoint, motor
Available actions: add, modify, remove, fix

Return JSON with:
- commands: array of {type, componentType?, action?, position?, modifications?, fixes?}
- explanation: brief description of what will happen

Examples:
- "add an arm" → add blocks/beams in arm configuration with joints
- "extend this piece" → modify selected component dimensions
- "add motor here" → add motor at specified position
- "fix overlapping parts" → detect and fix overlaps

Current components: ${JSON.stringify(currentComponents.map(c => ({
  id: c.id,
  type: c.type,
  position: c.position
})))}`

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.5,
        response_format: { type: 'json_object' },
        max_tokens: 2000
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || response.statusText
      console.error('OpenAI API error:', errorMessage, errorData)
      
      // If API key is missing or invalid, provide helpful error
      if (response.status === 401 || response.status === 403) {
        throw new Error('OpenAI API key is missing or invalid. Please set VITE_OPENAI_API_KEY in your environment variables.')
      }
      
      // For other errors, fall back to rule-based parsing
      console.warn('Falling back to rule-based parsing due to API error')
      return parseSimpleCommand(prompt, selectedComponentId)
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenAI API')
    }
    
    try {
      const content = JSON.parse(data.choices[0].message.content)
      return {
        commands: Array.isArray(content.commands) ? content.commands : [],
        explanation: content.explanation || 'Command processed'
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError)
      return parseSimpleCommand(prompt, selectedComponentId)
    }
  } catch (error) {
    console.error('AI Service Error:', error)
    // Enhanced fallback with better error handling
    if (error instanceof Error && error.message.includes('API key')) {
      throw error // Re-throw API key errors so UI can show helpful message
    }
    return parseSimpleCommand(prompt, selectedComponentId)
  }
}

function parseSimpleCommand(prompt: string, selectedComponentId?: string): AIResponse {
  const lowerPrompt = prompt.toLowerCase()
  const commands: AICommand[] = []
  
  if (lowerPrompt.includes('add arm') || lowerPrompt.includes('create arm')) {
    commands.push({
      type: 'add',
      componentType: 'block',
      action: 'create_arm_base',
      position: { x: 0, y: 1, z: 0 }
    })
    commands.push({
      type: 'add',
      componentType: 'rotationalJoint',
      action: 'create_arm_joint_1',
      position: { x: 0, y: 2, z: 0 }
    })
    commands.push({
      type: 'add',
      componentType: 'beam',
      action: 'create_arm_link_1',
      position: { x: 0, y: 3, z: 1 }
    })
  }
  
  if (lowerPrompt.includes('extend') && selectedComponentId) {
    commands.push({
      type: 'modify',
      action: 'extend',
      modifications: { scale: 1.5 }
    })
  }
  
  if (lowerPrompt.includes('add motor')) {
    commands.push({
      type: 'add',
      componentType: 'motor',
      position: { x: 0, y: 1, z: 0 }
    })
  }
  
  return {
    commands,
    explanation: 'Processed using simple rule-based parsing'
  }
}

export async function generateAutonomousBehavior(
  components: any[],
  goal: string
): Promise<{ sequence: any[]; code: string }> {
  try {
    const motors = components.filter(c => c.type === 'motor')
    
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: `Generate autonomous behavior sequence for a robot with ${motors.length} motors.
Return JSON with:
- sequence: array of {time: number, motorSpeeds: number[]}
- code: Arduino-compatible code for the behavior

Make the behavior realistic and smooth, with gradual motor speed changes.`
          },
          {
            role: 'user',
            content: `Goal: ${goal}. Motors: ${motors.length}`
          }
        ],
        temperature: 0.5,
        response_format: { type: 'json_object' },
        max_tokens: 2000
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.error?.message || response.statusText
      console.error('OpenAI API error:', errorMessage)
      throw new Error(`OpenAI API error: ${errorMessage}`)
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenAI API')
    }
    
    try {
      return JSON.parse(data.choices[0].message.content)
    } catch (parseError) {
      console.error('Failed to parse behavior response:', parseError)
      throw parseError
    }
  } catch (error) {
    console.error('Behavior Generation Error:', error)
    // Enhanced fallback with realistic sequence
    const motorCount = components.filter(c => c.type === 'motor').length
    const motorSpeeds = new Array(motorCount).fill(0).map(() => Math.random() * 2 - 1)
    
    return {
      sequence: [
        { time: 0, motorSpeeds: motorSpeeds },
        { time: 2, motorSpeeds: motorSpeeds.map(s => s * 0.5) },
        { time: 4, motorSpeeds: motorSpeeds.map(s => -s) },
        { time: 6, motorSpeeds: new Array(motorCount).fill(0) }
      ],
      code: `// Autonomous behavior for ${motorCount} motors
// Goal: ${goal}

void setup() {
  // Initialize ${motorCount} motors
  for (int i = 0; i < ${motorCount}; i++) {
    pinMode(2 + i, OUTPUT);
  }
}

void loop() {
  // Add your autonomous behavior code here
  // Motor speeds: ${motorSpeeds.map((s, i) => `Motor ${i}: ${s.toFixed(2)}`).join(', ')}
}`
    }
  }
}
