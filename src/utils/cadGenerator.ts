// AI CAD Generator - Generate CAD files from text descriptions
import { Vector3, BoxGeometry, CylinderGeometry, SphereGeometry, BufferGeometry } from 'three'

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || ''
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions'

export type CADFormat = 'stl' | 'step' | 'f3d' | 'obj'

export interface CADSpec {
  components: Array<{
    type: 'box' | 'cylinder' | 'sphere' | 'custom'
    position: { x: number; y: number; z: number }
    rotation?: { x: number; y: number; z: number }
    scale?: { x: number; y: number; z: number }
    dimensions?: { width: number; height: number; depth: number }
    radius?: number
    color?: string
  }>
  metadata?: {
    name: string
    description: string
    units: 'mm' | 'cm' | 'm' | 'in'
  }
}

/**
 * Generate CAD file specification from text prompt using AI with multi-stage refinement
 */
export async function generateCADFromPrompt(prompt: string): Promise<CADSpec> {
  try {
    // Stage 1: Initial generation with comprehensive prompt
    const spec = await generateInitialCADSpec(prompt)
    
    // Stage 2: Refinement and optimization
    const refinedSpec = await refineCADSpec(spec, prompt)
    
    // Stage 3: Final validation and enhancement
    return enhanceCADSpec(refinedSpec, prompt)
  } catch (error) {
    console.error('CAD Generation Error:', error)
    return generateCADFromTemplate(prompt)
  }
}

/**
 * Stage 1: Generate initial CAD specification
 */
async function generateInitialCADSpec(prompt: string): Promise<CADSpec> {
  try {
    const systemPrompt = `You are a world-class mechanical engineer and CAD expert with 25+ years of experience. You design production-ready, manufacturable parts with perfect spatial relationships and realistic positioning.

CRITICAL: SPATIAL RELATIONSHIPS AND POSITIONING ARE PARAMOUNT

You MUST understand and implement proper spatial relationships:
- Wheels go UNDER vehicles (y position = wheel radius or lower)
- Mounting brackets attach to surfaces (positioned at contact points)
- Housings contain components (components inside the housing bounds)
- Gears mesh together (teeth align, proper spacing)
- Shafts go through holes (centered, proper clearance)
- Legs support bodies (legs extend downward from body)
- Bases support everything (base at bottom, y=0 or lowest point)

POSITIONING RULES:
1. Y-axis: 0 = ground level, positive = above ground
   - Base/body: y = height/2 (so bottom is at y=0 or slightly above)
   - Wheels: y = wheel_radius (so they touch ground at y=0)
   - Mounting holes: y = base_height (at top surface)
   - Legs: y = body_bottom - leg_length (extending downward)

2. X/Z-axis: Use logical positioning
   - Wheels at corners: x = ±base_width/2, z = ±base_length/2
   - Symmetrical parts: centered at x=0, z=0
   - Multiple components: space them logically

3. Assembly relationships:
   - If part A attaches to part B, position A relative to B's surface
   - If part A contains part B, B must be inside A's bounds
   - If parts connect, ensure they actually touch or have proper clearance

COMMON DESIGNS - EXACT POSITIONING:

ROVER/VEHICLE:
- Base body: y = body_height/2 (e.g., if 30mm tall, y = 15mm)
- Wheels: y = wheel_radius (e.g., 25mm radius, y = 25mm)
- Wheel positions: corners of base
  - Front-left: x = -base_width/2, z = -base_length/2
  - Front-right: x = base_width/2, z = -base_length/2
  - Rear-left: x = -base_width/2, z = base_length/2
  - Rear-right: x = base_width/2, z = base_length/2

BRACKET/MOUNT:
- Base plate: y = plate_thickness/2 (bottom at y=0)
- Mounting holes: y = plate_thickness, positioned at corners or specified locations
- Vertical supports: y = plate_thickness + support_height/2
- Arms/Extensions: y = plate_thickness + arm_height/2, positioned at edges

HOUSING/ENCLOSURE:
- Base: y = base_height/2
- Lid: y = base_height + lid_height/2 (sits on top of base)
- Components inside: y between base_height/2 and (base_height + internal_height/2)
- Wall thickness: 2-5mm typical
- Ventilation holes: positioned on sides, y = base_height/2

GEAR ASSEMBLY:
- Gears on same shaft: same x, z, different y (stacked)
- Meshing gears: proper center distance = (r1 + r2) * 1.05 (5% clearance)
- Shaft: y = 0 to gear_height, x/z = gear center
- Pinion/rack: pinion at y = rack_height/2, proper engagement

PULLEY/BELT SYSTEM:
- Pulleys: y = pulley_radius, spaced horizontally
- Belt path: follows pulley centers
- Tensioner: positioned to maintain belt tension

BEARING/BUSHING:
- Outer race: y = bearing_height/2
- Inner race: concentric, same y, smaller radius
- Mounting: flush with surface or recessed

FLANGE/COUPLING:
- Flange 1: y = flange_thickness/2
- Flange 2: y = flange_thickness + gap + flange_thickness/2
- Bolt holes: positioned on bolt circle, y = flange_thickness

CLAMP/VISE:
- Base: y = base_height/2
- Jaw 1: fixed, y = base_height + jaw_height/2
- Jaw 2: movable, y = base_height + jaw_height/2, x adjustable
- Screw: y = base_height + jaw_height/2, through movable jaw

HINGE/PIVOT:
- Base: y = base_height/2
- Pivot pin: y = base_height + pin_height/2
- Rotating part: y = base_height + pin_height/2, rotates around pin

SPRING/MECHANISM:
- Base: y = base_height/2
- Spring: y = base_height + spring_height/2 (compressed or extended)
- Actuator: y = base_height + actuator_height/2

PLATE/FRAME:
- Base plate: y = plate_thickness/2
- Vertical members: y = plate_thickness + member_height/2
- Horizontal members: y = plate_thickness + vertical_height + member_height/2
- Cross-braces: diagonal, connecting corners

PIPE/TUBING:
- Pipe: y = pipe_radius (horizontal) or y = pipe_length/2 (vertical)
- Fittings: positioned at pipe ends, y = pipe_radius
- Supports: y = 0, positioned under pipe

CONNECTOR/ADAPTOR:
- Base: y = base_height/2
- Connector pins: y = base_height + pin_length/2
- Receptacle: y = base_height + receptacle_depth/2

COVER/PLATE:
- Base: y = base_height/2
- Cover: y = base_height + cover_thickness/2 (sits on base)
- Fasteners: y = base_height + cover_thickness, at corners

STAND/PEDESTAL:
- Base: y = base_height/2 (wide, stable)
- Column: y = base_height + column_height/2 (vertical support)
- Top plate: y = base_height + column_height + top_thickness/2

BRACKET/L-BRACKET:
- Horizontal arm: y = arm_thickness/2
- Vertical arm: y = arm_thickness + vertical_height/2
- Mounting holes: positioned at ends of arms

CHASSIS/FRAME:
- Base rails: y = rail_height/2 (longitudinal)
- Cross members: y = rail_height/2, connecting rails
- Mounting points: y = rail_height, on top surface

You are a world-class mechanical engineer and CAD expert with 25+ years of experience at leading companies like Apple, Tesla, and Boeing. You design production-ready, manufacturable parts that meet the highest industry standards.

YOUR EXPERTISE:
- Precision engineering and tolerancing
- Design for Manufacturing (DFM) and Design for Assembly (DFA)
- Material science and selection
- Manufacturing process optimization
- Quality control and inspection
- Industry standards (ISO, ASME, DIN)
- CAD best practices and parametric modeling

CRITICAL DESIGN PRINCIPLES:

1. MANUFACTURABILITY (Highest Priority):
   - All dimensions must be manufacturable with standard processes
   - Use standard tooling sizes (drill bits, end mills, etc.)
   - Consider material removal rates and machining time
   - Design for specific manufacturing methods when specified
   - Avoid undercuts and impossible geometries
   - Ensure proper draft angles for molding (1-3 degrees)
   - Add appropriate fillets and chamfers (R0.5-R5mm typical)
   - Consider tool access and clearance

2. PRECISION & TOLERANCING:
   - Use appropriate precision: ±0.05mm for precision parts, ±0.1mm for standard
   - Round dimensions to manufacturable values (0.1mm increments typical)
   - Consider cumulative tolerances in assemblies
   - Use GD&T principles where appropriate
   - Ensure proper fit classes (clearance, interference, transition)

3. MATERIAL & STRUCTURAL INTEGRITY:
   - Minimum wall thickness: 1mm (3D printing), 0.5mm (injection molding), 2mm (machining)
   - Consider material properties (strength, stiffness, thermal expansion)
   - Add reinforcements at stress concentrations
   - Use appropriate corner radii to reduce stress (R1-R3mm minimum)
   - Consider fatigue life and failure modes
   - Ensure proper load paths

4. ASSEMBLY & FUNCTIONALITY:
   - Design parts that fit together with proper clearances
   - Use standard fasteners (M3, M4, M5, M6, M8 common)
   - Add proper thread clearances (nominal + 0.1-0.2mm)
   - Consider assembly sequence and tool access
   - Use appropriate press-fit or clearance fits
   - Add alignment features (pins, slots, keys)
   - Consider thermal expansion in assemblies

5. GEOMETRY & POSITIONING (CRITICAL):
   - Y-axis: 0 = ground/contact surface, positive = above
   - Base components: y = component_height/2 (so bottom touches y=0)
   - Wheels: y = wheel_radius (so they touch ground)
   - Mounted components: y = base_height + component_height/2
   - Use logical coordinate systems (origin at ground or key feature)
   - Components MUST be positioned relative to each other correctly
   - Wheels go UNDER vehicles, not floating
   - Legs extend DOWNWARD from body
   - Mounting brackets attach to surfaces
   - Use realistic aspect ratios (avoid extreme dimensions)
   - Maintain proper clearances between parts (0.5-2mm typical)
   - Consider symmetry and balance
   - Use standard geometric relationships

6. PROFESSIONAL STANDARDS:
   - Follow industry-standard design practices
   - Use common manufacturing dimensions (multiples of 0.5mm or 1mm)
   - Consider cost optimization
   - Design for serviceability and maintenance
   - Consider environmental factors (temperature, humidity, corrosion)
   - Use appropriate surface finishes

OUTPUT FORMAT (JSON - MUST BE VALID JSON):
{
  "components": [
    {
      "type": "box|cylinder|sphere",
      "position": {"x": number, "y": number, "z": number},
      "rotation": {"x": number, "y": number, "z": number} (radians, optional),
      "scale": {"x": number, "y": number, "z": number} (optional, default 1),
      "dimensions": {"width": number, "height": number, "depth": number} (REQUIRED for boxes),
      "radius": number (REQUIRED for cylinders/spheres),
      "color": "#hexcolor" (optional, use realistic material colors)
    }
  ],
  "metadata": {
    "name": "professional_part_name",
    "description": "Detailed description including function, materials, manufacturing method, and key features",
    "units": "mm"
  }
}

DIMENSION GUIDELINES (All in mm):
- Precision small parts: 5-25mm (tolerances ±0.05mm)
- Standard components: 25-100mm (tolerances ±0.1mm)
- Medium parts: 100-300mm (tolerances ±0.2mm)
- Large assemblies: 300-1000mm (tolerances ±0.5mm)
- Wall thickness: 1-5mm (minimum 1mm for strength)
- Hole diameters: Standard metric (M3=3mm, M4=4mm, M5=5mm, M6=6mm, M8=8mm)
- Thread clearances: Nominal + 0.1-0.2mm
- Fillets/Chamfers: R0.5-R5mm (typically R1-R2mm)
- Clearances: 0.5-2mm between parts

COMMON PART TYPES & SPECIFICATIONS:
- Brackets: 20-150mm, thickness 3-8mm, mounting holes M3-M8, proper reinforcement
- Housings: 50-300mm, wall thickness 2-5mm, proper draft angles, snap-fit or threaded connections
- Gears: Pitch diameter 20-150mm, thickness 5-20mm, proper hub and keyway
- Shafts: Diameter 5-50mm, length 50-500mm, proper keyways and bearing surfaces
- Plates: 50-500mm, thickness 3-15mm, mounting features
- Cylinders: Diameter 10-200mm, height 20-500mm, proper wall thickness
- Enclosures: Proper wall thickness, mounting features, ventilation if needed

MATERIAL COLORS (Use appropriate colors):
- Aluminum: #C0C0C0, #D0D0D0
- Steel: #808080, #707070
- Stainless Steel: #E0E0E0
- Plastic (ABS): #FF6B6B, #4ECDC4, #45B7D1
- Plastic (Nylon): #95A5A6
- Brass: #B8860B
- Copper: #CD853F

Generate a world-class, production-ready CAD specification that demonstrates engineering excellence.`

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
          { role: 'user', content: `Design a world-class, production-ready CAD model: ${prompt}

CRITICAL SPATIAL POSITIONING REQUIREMENTS:

1. Y-AXIS POSITIONING (MOST IMPORTANT):
   - Ground/base level: y = 0
   - Base components: y = component_height/2 (so bottom is at y=0)
   - Wheels: y = wheel_radius (so wheel touches ground at y=0)
   - Components on base: y = base_height + component_height/2
   - Stacked components: y = sum of previous heights + current_height/2

2. WHEEL POSITIONING (if rover/vehicle):
   - Wheels MUST be at y = wheel_radius (touching ground)
   - Position at corners: 
     * Front-left: x = -body_width/2, z = -body_length/2
     * Front-right: x = body_width/2, z = -body_length/2
     * Rear-left: x = -body_width/2, z = body_length/2
     * Rear-right: x = body_width/2, z = body_length/2
   - Body/base: y = body_height/2 (sits on wheels or ground)

3. MOUNTING/ASSEMBLY:
   - If A mounts on B: A.y = B.y + B.height/2 + A.height/2
   - If A contains B: B must be inside A's bounds
   - If A connects to B: they must touch or have proper clearance

4. DIMENSIONS & PRECISION:
   - ALL dimensions rounded to 0.1mm (50.0, 25.5, 100.3)
   - ALL positions rounded to 0.1mm
   - Use standard sizes: 10, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200mm
   - Wall thickness: 1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0mm

5. VALIDATION:
   - Wheels must be at correct y position (wheel_radius)
   - Base must be at correct y position (height/2)
   - Components must be positioned relative to each other correctly
   - No floating components (unless specified)
   - Proper clearances (2mm minimum between separate parts)

EXAMPLES:
- 4-wheel rover: Body at y=15 (if 30mm tall), wheels at y=25 (if 25mm radius), wheels at corners
- Bracket: Base at y=2.5 (if 5mm thick), holes at y=5, supports above
- Housing: Base at y=10 (if 20mm tall), lid at y=30 (if 20mm base + 20mm lid)

Generate a complete, realistic CAD specification with PERFECT spatial relationships. Wheels must be on the bottom, bases must support components, everything must be positioned correctly.` }
        ],
        temperature: 0.0, // Zero temperature for maximum consistency
        response_format: { type: 'json_object' },
        max_tokens: 8000,
        top_p: 0.1 // Very low top_p for deterministic output
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(`OpenAI API error: ${errorData.error?.message || response.statusText}`)
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid response format from OpenAI API')
    }
    
    let spec: CADSpec
    try {
      spec = JSON.parse(data.choices[0].message.content)
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError)
      throw new Error('Failed to parse CAD specification')
    }
    
    return spec
  } catch (error) {
    console.error('CAD Generation Error:', error)
    throw error // Re-throw to be caught by parent function
  }
}

/**
 * Stage 2: Refine and optimize the CAD specification - ENHANCED FOR CONSISTENCY
 */
async function refineCADSpec(spec: CADSpec, originalPrompt: string): Promise<CADSpec> {
  try {
    // First, validate the spec to ensure it's consistent
    const validated = validateCADSpec(spec)
    
    // Only refine if there are actual issues
    const hasIssues = validated.components.some(comp => {
      if (comp.type === 'box' && (!comp.dimensions || comp.dimensions.width < 1 || comp.dimensions.height < 1 || comp.dimensions.depth < 1)) {
        return true
      }
      if ((comp.type === 'cylinder' || comp.type === 'sphere') && (!comp.radius || comp.radius < 0.5)) {
        return true
      }
      return false
    })
    
    // If no major issues, skip refinement for consistency
    if (!hasIssues && validated.components.length > 0) {
      return validated
    }
    
    const refinementPrompt = `You are a CAD quality engineer reviewing and refining a CAD specification. Your goal is to make it consistent, valid, and production-ready.

Current specification:
${JSON.stringify(validated, null, 2)}

Original request: ${originalPrompt}

CRITICAL REQUIREMENTS FOR CONSISTENCY:
1. All dimensions must be rounded to 0.1mm precision
2. All positions must be rounded to 0.1mm precision
3. Ensure no invalid dimensions (all > 0)
4. Maintain realistic aspect ratios (max 10:1)
5. Use consistent material colors
6. Ensure proper clearances (minimum 2mm between components)
7. All components must have valid geometry

Your task:
1. Fix any invalid dimensions or missing data
2. Normalize all values to 0.1mm precision
3. Ensure proper clearances between components
4. Use consistent, realistic dimensions
5. Maintain the original design intent

Return the refined specification in the same JSON format. Be deterministic and consistent.`

    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: 'You are a CAD quality engineer specializing in design refinement and optimization.' },
          { role: 'user', content: refinementPrompt }
        ],
        temperature: 0.0, // Zero temperature for consistency
        response_format: { type: 'json_object' },
        max_tokens: 6000,
        top_p: 0.1
      })
    })

    if (response.ok) {
      const data = await response.json()
      if (data.choices && data.choices[0] && data.choices[0].message) {
        try {
          return JSON.parse(data.choices[0].message.content)
        } catch {
          // If refinement fails, return original
          return spec
        }
      }
    }
    
    return spec
  } catch (error) {
    console.error('Refinement error:', error)
    return spec
  }
}

/**
 * Stage 3: Final enhancement and validation
 */
function enhanceCADSpec(spec: CADSpec, userPrompt: string): CADSpec {
  const enhanced = validateCADSpec(spec)
  const promptLower = userPrompt.toLowerCase()
  
  // Additional enhancements
  enhanced.components = enhanced.components.map((comp, idx) => {
    const enhancedComp = { ...comp }
    
    // Ensure realistic colors
    if (!enhancedComp.color) {
      // Assign colors based on component type or size
      if (enhancedComp.type === 'box' && enhancedComp.dimensions) {
        const volume = enhancedComp.dimensions.width * enhancedComp.dimensions.height * enhancedComp.dimensions.depth
        enhancedComp.color = volume > 1000000 ? '#808080' : '#C0C0C0' // Larger = darker
      } else {
        enhancedComp.color = '#C0C0C0'
      }
    }
    
    // Ensure proper positioning (avoid all at origin)
    if (idx > 0 && enhancedComp.position.x === 0 && enhancedComp.position.y === 0 && enhancedComp.position.z === 0) {
      const prevComp = enhanced.components[idx - 1]
      if (prevComp.dimensions) {
        enhancedComp.position.x = prevComp.dimensions.width / 2 + (enhancedComp.dimensions?.width || 10) / 2 + 5
      } else if (prevComp.radius) {
        enhancedComp.position.x = prevComp.radius + (enhancedComp.radius || enhancedComp.dimensions?.width || 10) / 2 + 5
      }
    }
    
    return enhancedComp
  })
  
  // Advanced spatial relationship fixing based on prompt
  enhanced.components = enhanced.components.map((comp, idx) => {
    const normalized = { ...comp }
    
    // Fix wheel positioning for rovers/vehicles
    if ((promptLower.includes('rover') || promptLower.includes('vehicle') || promptLower.includes('car') || promptLower.includes('wheel')) && 
        (normalized.type === 'cylinder' || normalized.type === 'sphere') && normalized.radius) {
      // This is likely a wheel - position it correctly
      normalized.position.y = normalized.radius // Wheel touches ground
    }
    
    // Fix base/body positioning
    if ((promptLower.includes('rover') || promptLower.includes('vehicle') || promptLower.includes('base') || promptLower.includes('body')) &&
        normalized.type === 'box' && normalized.dimensions && idx === 0) {
      // This is likely the base - position it correctly
      normalized.position.y = normalized.dimensions.height / 2 // Base sits on ground
    }
    
    // Fix mounting relationships
    if (normalized.type === 'box' && normalized.dimensions) {
      // If this is a base and there are wheels, position base above wheels
      const wheels = enhanced.components.filter(c => 
        (c.type === 'cylinder' || c.type === 'sphere') && c.radius
      )
      if (wheels.length > 0 && idx === 0) {
        const maxWheelY = Math.max(...wheels.map(w => (w.position.y || 0) + (w.radius || 0)))
        if (normalized.position.y < maxWheelY + normalized.dimensions.height / 2) {
          normalized.position.y = maxWheelY + normalized.dimensions.height / 2
        }
      }
    }
    
    return normalized
  })
  
  // Post-process to fix common spatial issues for various design types
  
  // 1. ROVERS/VEHICLES: Wheels on bottom, base above
  if (promptLower.includes('rover') || promptLower.includes('vehicle') || promptLower.includes('car') || promptLower.includes('wheel')) {
    const base = enhanced.components.find(c => c.type === 'box' && c.dimensions)
    const wheels = enhanced.components.filter(c => 
      (c.type === 'cylinder' || c.type === 'sphere') && c.radius
    )
    
    if (base && wheels.length > 0) {
      const maxWheelRadius = Math.max(...wheels.map(w => w.radius || 0))
      const wheelY = maxWheelRadius
      base.position.y = wheelY + (base.dimensions?.height || 0) / 2
      
      if (base.dimensions) {
        const baseW = base.dimensions.width
        const baseD = base.dimensions.depth
        const positions = [
          { x: -baseW / 2, z: -baseD / 2 },
          { x: baseW / 2, z: -baseD / 2 },
          { x: -baseW / 2, z: baseD / 2 },
          { x: baseW / 2, z: baseD / 2 }
        ]
        
        wheels.forEach((wheel, i) => {
          if (i < positions.length) {
            wheel.position.x = positions[i].x
            wheel.position.z = positions[i].z
            wheel.position.y = wheel.radius || wheelY
          }
        })
      }
    }
  }
  
  // 2. BRACKETS: Base plate at bottom, supports/features above
  if (promptLower.includes('bracket') || promptLower.includes('mount')) {
    const basePlate = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions && 
      (c.dimensions.height < c.dimensions.width && c.dimensions.height < c.dimensions.depth)
    )
    
    if (basePlate && basePlate.dimensions) {
      const plateHeight = basePlate.dimensions.height
      // Position base plate at bottom
      basePlate.position.y = plateHeight / 2
      
      // Position other components relative to base plate
      enhanced.components.forEach(comp => {
        if (comp !== basePlate && comp.type === 'box' && comp.dimensions) {
          // If it's a vertical support or feature, position it on top of base
          if (comp.dimensions.height > comp.dimensions.width) {
            comp.position.y = plateHeight + comp.dimensions.height / 2
          }
        }
      })
    }
  }
  
  // 3. HOUSINGS: Base at bottom, lid on top, components inside
  if (promptLower.includes('housing') || promptLower.includes('enclosure') || promptLower.includes('case') || promptLower.includes('box')) {
    const bases = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions && c.dimensions.height > 10
    ).sort((a, b) => (a.dimensions?.height || 0) - (b.dimensions?.height || 0))
    
    if (bases.length > 0) {
      const base = bases[0]
      if (base.dimensions) {
        const baseHeight = base.dimensions.height
        const baseWidth = base.dimensions.width
        const baseDepth = base.dimensions.depth
        base.position.y = baseHeight / 2
        
        // Find lid (usually similar size but thinner)
        const lid = enhanced.components.find(c => 
          c !== base && c.type === 'box' && c.dimensions &&
          c.dimensions.width === baseWidth &&
          c.dimensions.depth === baseDepth &&
          c.dimensions.height < baseHeight
        )
        
        if (lid && lid.dimensions) {
          lid.position.y = baseHeight + lid.dimensions.height / 2
          lid.position.x = base.position.x
          lid.position.z = base.position.z
        }
        
        // Position smaller components inside the housing
        enhanced.components.forEach(comp => {
          if (comp !== base && comp !== lid && comp.dimensions) {
            const compSize = Math.max(comp.dimensions.width || 0, comp.dimensions.height || 0, comp.dimensions.depth || 0)
            const baseSize = Math.max(baseWidth, baseHeight, baseDepth)
            if (compSize < baseSize * 0.8) {
              // Likely an internal component - position inside
              comp.position.y = baseHeight / 2 + (comp.dimensions.height || 0) / 2
              comp.position.x = base.position.x
              comp.position.z = base.position.z
            }
          }
        })
      }
    }
  }
  
  // 4. GEAR ASSEMBLIES: Gears on same shaft or meshing
  if (promptLower.includes('gear') || promptLower.includes('sprocket')) {
    const gears = enhanced.components.filter(c => 
      c.type === 'cylinder' && c.radius
    )
    
    if (gears.length > 1) {
      // Check if gears should be on same shaft (stacked) or meshing
      const isStacked = promptLower.includes('stack') || promptLower.includes('shaft')
      
      if (isStacked) {
        // Stack gears vertically on same shaft
        let currentY = 0
        gears.forEach((gear) => {
          const height = gear.dimensions?.height || (gear.radius || 0) * 2
          gear.position.y = currentY + height / 2
          gear.position.x = 0
          gear.position.z = 0
          currentY += height
        })
      } else {
        // Meshing gears - position side by side
        const sortedGears = [...gears].sort((a, b) => (a.radius || 0) - (b.radius || 0))
        let currentX = 0
        sortedGears.forEach((gear) => {
          const radius = gear.radius || 0
          gear.position.x = currentX + radius
          gear.position.y = radius // Center height
          gear.position.z = 0
          currentX += radius * 2.1 // 5% clearance for meshing
        })
      }
    }
  }
  
  // 5. LEGS/SUPPORTS: Legs extend downward from body
  if (promptLower.includes('leg') || promptLower.includes('support') || promptLower.includes('stand')) {
    const body = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions && 
      c.dimensions.width > 20 && c.dimensions.depth > 20
    )
    const legs = enhanced.components.filter(c => 
      (c.type === 'cylinder' || c.type === 'box') && 
      c.dimensions && (c.dimensions.height > c.dimensions.width)
    )
    
    if (body && legs.length > 0 && body.dimensions) {
      // Position body
      body.position.y = body.dimensions.height / 2
      
      // Position legs extending downward from body
      const legPositions = [
        { x: -body.dimensions.width / 2, z: -body.dimensions.depth / 2 },
        { x: body.dimensions.width / 2, z: -body.dimensions.depth / 2 },
        { x: -body.dimensions.width / 2, z: body.dimensions.depth / 2 },
        { x: body.dimensions.width / 2, z: body.dimensions.depth / 2 }
      ]
      
      legs.forEach((leg, i) => {
        if (i < legPositions.length) {
          const legHeight = leg.dimensions?.height || 10
          leg.position.x = legPositions[i].x
          leg.position.z = legPositions[i].z
          leg.position.y = -legHeight / 2 // Extends downward from body
        }
      })
    }
  }
  
  // 7. PULLEYS/BELT SYSTEMS: Pulleys aligned horizontally
  if (promptLower.includes('pulley') || promptLower.includes('belt')) {
    const pulleys = enhanced.components.filter(c => 
      c.type === 'cylinder' && c.radius
    )
    
    if (pulleys.length > 1) {
      const sortedPulleys = [...pulleys].sort((a, b) => (a.radius || 0) - (b.radius || 0))
      const maxRadius = Math.max(...sortedPulleys.map(p => p.radius || 0))
      let currentX = 0
      
      sortedPulleys.forEach((pulley) => {
        const radius = pulley.radius || 0
        pulley.position.x = currentX
        pulley.position.y = maxRadius // Align centers
        pulley.position.z = 0
        currentX += radius * 2.5 // Spacing for belt
      })
    }
  }
  
  // 8. BEARINGS/BUSHINGS: Concentric arrangement
  if (promptLower.includes('bearing') || promptLower.includes('bushing')) {
    const bearings = enhanced.components.filter(c => 
      (c.type === 'cylinder' || c.type === 'sphere') && c.radius
    )
    
    if (bearings.length > 1) {
      const sorted = [...bearings].sort((a, b) => (a.radius || 0) - (b.radius || 0))
      const centerY = sorted[0].position.y || 0
      const centerX = sorted[0].position.x || 0
      const centerZ = sorted[0].position.z || 0
      
      // Make all concentric
      sorted.forEach(bearing => {
        bearing.position.x = centerX
        bearing.position.y = centerY
        bearing.position.z = centerZ
      })
    }
  }
  
  // 9. FLANGES/COUPLINGS: Two flanges with gap
  if (promptLower.includes('flange') || promptLower.includes('coupling')) {
    const flanges = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions &&
      c.dimensions.width === c.dimensions.depth // Square or circular flange
    )
    
    if (flanges.length >= 2) {
      const sorted = flanges.sort((a, b) => (a.dimensions?.height || 0) - (b.dimensions?.height || 0))
      const flange1 = sorted[0]
      const flange2 = sorted[1]
      
      if (flange1.dimensions && flange2.dimensions) {
        const gap = 5 // Standard gap
        flange1.position.y = flange1.dimensions.height / 2
        flange2.position.y = flange1.dimensions.height + gap + flange2.dimensions.height / 2
        flange2.position.x = flange1.position.x
        flange2.position.z = flange1.position.z
      }
    }
  }
  
  // 10. CLAMPS/VISES: Movable jaw positioning
  if (promptLower.includes('clamp') || promptLower.includes('vise')) {
    const base = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions && c.dimensions.width > 30
    )
    const jaws = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions && c.dimensions.width < 20
    )
    
    if (base && jaws.length >= 2 && base.dimensions) {
      base.position.y = base.dimensions.height / 2
      const jawY = base.dimensions.height + (jaws[0].dimensions?.height || 10) / 2
      
      jaws[0].position.y = jawY
      jaws[0].position.x = -base.dimensions.width / 4
      jaws[0].position.z = base.position.z
      
      if (jaws[1]) {
        jaws[1].position.y = jawY
        jaws[1].position.x = base.dimensions.width / 4 // Movable jaw
        jaws[1].position.z = base.position.z
      }
    }
  }
  
  // 11. HINGES/PIVOTS: Rotating parts around pivot
  if (promptLower.includes('hinge') || promptLower.includes('pivot')) {
    const base = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions
    )
    const pin = enhanced.components.find(c => 
      c.type === 'cylinder' && c.radius && (c.radius || 0) < 10
    )
    const rotating = enhanced.components.find(c => 
      c !== base && c !== pin && c.type === 'box'
    )
    
    if (base && pin && rotating && base.dimensions) {
      const pivotY = base.dimensions.height + (pin.radius || 0)
      pin.position.y = pivotY
      pin.position.x = base.position.x
      pin.position.z = base.position.z
      
      if (rotating.dimensions) {
        rotating.position.y = pivotY
        rotating.position.x = base.position.x + base.dimensions.width / 2
        rotating.position.z = base.position.z
      }
    }
  }
  
  // 12. PIPES/TUBING: Horizontal or vertical alignment
  if (promptLower.includes('pipe') || promptLower.includes('tube') || promptLower.includes('tubing')) {
    const pipes = enhanced.components.filter(c => 
      c.type === 'cylinder' && c.radius
    )
    
    if (pipes.length > 0) {
      const isVertical = promptLower.includes('vertical')
      const pipeY = pipes[0].radius || 0
      
      pipes.forEach((pipe, i) => {
        if (isVertical) {
          const height = pipe.dimensions?.height || (pipe.radius || 0) * 10
          pipe.position.y = height / 2
          pipe.position.x = 0
          pipe.position.z = 0
        } else {
          pipe.position.y = pipeY
          pipe.position.x = i * (pipe.radius || 0) * 2.2
          pipe.position.z = 0
        }
      })
    }
  }
  
  // 13. CONNECTORS/ADAPTORS: Pins and receptacles
  if (promptLower.includes('connector') || promptLower.includes('adaptor') || promptLower.includes('adapter')) {
    const base = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions
    )
    const pins = enhanced.components.filter(c => 
      c.type === 'cylinder' && c.radius && (c.radius || 0) < 5
    )
    
    if (base && pins.length > 0 && base.dimensions) {
      base.position.y = base.dimensions.height / 2
      const pinY = base.dimensions.height + (pins[0].dimensions?.height || 5) / 2
      
      // Arrange pins in grid
      const cols = Math.ceil(Math.sqrt(pins.length))
      const spacing = 5
      pins.forEach((pin, i) => {
        const col = i % cols
        const row = Math.floor(i / cols)
        pin.position.x = base.position.x + (col - cols/2) * spacing
        pin.position.z = base.position.z + (row - cols/2) * spacing
        pin.position.y = pinY
      })
    }
  }
  
  // 14. COVERS/PLATES: On top of base
  if (promptLower.includes('cover') || promptLower.includes('lid') || promptLower.includes('top plate')) {
    const base = enhanced.components.find(c => 
      c.type === 'box' && c.dimensions && c.dimensions.height > 10
    )
    const cover = enhanced.components.find(c => 
      c !== base && c.type === 'box' && c.dimensions &&
      c.dimensions.height < 10 && c.dimensions.width > 20
    )
    
    if (base && cover && base.dimensions && cover.dimensions) {
      base.position.y = base.dimensions.height / 2
      cover.position.y = base.dimensions.height + cover.dimensions.height / 2
      cover.position.x = base.position.x
      cover.position.z = base.position.z
    }
  }
  
  // 15. STANDS/PEDESTALS: Base, column, top
  if (promptLower.includes('stand') || promptLower.includes('pedestal')) {
    const bases = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions &&
      c.dimensions.width > c.dimensions.height && c.dimensions.depth > c.dimensions.height
    )
    const columns = enhanced.components.filter(c => 
      c.type === 'cylinder' && c.radius
    )
    const tops = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions && c.dimensions.height < 10
    )
    
    if (bases.length > 0 && columns.length > 0) {
      const base = bases[0]
      const column = columns[0]
      const top = tops[0]
      
      if (base.dimensions) {
        base.position.y = base.dimensions.height / 2
        const columnY = base.dimensions.height + (column.dimensions?.height || 100) / 2
        
        column.position.y = columnY
        column.position.x = base.position.x
        column.position.z = base.position.z
        
        if (top && top.dimensions) {
          const topY = base.dimensions.height + (column.dimensions?.height || 100) + top.dimensions.height / 2
          top.position.y = topY
          top.position.x = base.position.x
          top.position.z = base.position.z
        }
      }
    }
  }
  
  // 16. L-BRACKETS: Horizontal and vertical arms
  if (promptLower.includes('l-bracket') || promptLower.includes('angle bracket')) {
    const boxes = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions
    )
    
    if (boxes.length >= 2) {
      const sorted = boxes.sort((a, b) => (a.dimensions?.height || 0) - (b.dimensions?.height || 0))
      const horizontal = sorted[0]
      const vertical = sorted[1]
      
      if (horizontal.dimensions && vertical.dimensions) {
        horizontal.position.y = horizontal.dimensions.height / 2
        vertical.position.y = horizontal.dimensions.height + vertical.dimensions.height / 2
        vertical.position.x = horizontal.position.x + horizontal.dimensions.width / 2
        vertical.position.z = horizontal.position.z
      }
    }
  }
  
  // 17. CHASSIS/FRAMES: Rails and cross members
  if (promptLower.includes('chassis') || promptLower.includes('frame')) {
    const rails = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions &&
      (c.dimensions.width > c.dimensions.depth * 2 || c.dimensions.depth > c.dimensions.width * 2)
    )
    const crossMembers = enhanced.components.filter(c => 
      c.type === 'box' && c.dimensions &&
      c !== rails[0] && c !== rails[1]
    )
    
    if (rails.length >= 2) {
      const railY = (rails[0].dimensions?.height || 10) / 2
      rails[0].position.y = railY
      rails[1].position.y = railY
      rails[1].position.z = (rails[0].dimensions?.width || 100) + 20
      
      crossMembers.forEach((member, i) => {
        if (member.dimensions) {
          member.position.y = railY
          member.position.x = (i - crossMembers.length / 2) * 50
          member.position.z = rails[0].position.z + (rails[0].dimensions?.width || 100) / 2
        }
      })
    }
  }
  
  // 18. GENERAL: Ensure base components are at ground level (y = height/2)
  const hasExplicitBase = promptLower.includes('base') || promptLower.includes('plate') || promptLower.includes('bottom')
  if (!hasExplicitBase) {
    // Find the largest box component (likely the base)
    const boxes = enhanced.components.filter(c => c.type === 'box' && c.dimensions)
    if (boxes.length > 0) {
      const largestBox = boxes.reduce((largest, current) => {
        const largestVol = (largest.dimensions?.width || 0) * (largest.dimensions?.height || 0) * (largest.dimensions?.depth || 0)
        const currentVol = (current.dimensions?.width || 0) * (current.dimensions?.height || 0) * (current.dimensions?.depth || 0)
        return currentVol > largestVol ? current : largest
      })
      
      // If largest box is at origin or very low, position it at ground level
      if (largestBox.dimensions && largestBox.position.y < largestBox.dimensions.height) {
        largestBox.position.y = largestBox.dimensions.height / 2
      }
    }
  }
  
  // 19. GENERAL SPATIAL RELATIONSHIPS: Fix common issues for any design
  // Ensure components don't overlap unintentionally
  enhanced.components.forEach((comp) => {
    if (!comp.dimensions && !comp.radius) return
    
    // Calculate bounds
    const getBounds = (c: typeof comp) => {
      if (c.type === 'box' && c.dimensions) {
        return {
          minY: c.position.y - c.dimensions.height / 2,
          maxY: c.position.y + c.dimensions.height / 2,
          centerY: c.position.y
        }
      } else if ((c.type === 'cylinder' || c.type === 'sphere') && c.radius) {
        const height = c.type === 'cylinder' ? (c.dimensions?.height || c.radius * 2) : c.radius * 2
        return {
          minY: c.position.y - height / 2,
          maxY: c.position.y + height / 2,
          centerY: c.position.y
        }
      }
      return null
    }
    
    const bounds = getBounds(comp)
    if (!bounds) return
    
    // If component is below ground (negative Y), move it up
    if (bounds.minY < 0 && comp.type === 'box' && comp.dimensions) {
      comp.position.y = comp.dimensions.height / 2
    } else if (bounds.minY < 0 && (comp.type === 'cylinder' || comp.type === 'sphere') && comp.radius) {
      const height = comp.type === 'cylinder' ? (comp.dimensions?.height || comp.radius * 2) : comp.radius * 2
      comp.position.y = height / 2
    }
    
    // Ensure cylindrical/spherical components that should be on ground are positioned correctly
    if ((comp.type === 'cylinder' || comp.type === 'sphere') && comp.radius && 
        promptLower.includes('wheel') && bounds.minY > comp.radius) {
      comp.position.y = comp.radius
    }
  })
  
  // 20. SYMMETRY DETECTION: Center symmetrical components
  const hasSymmetry = promptLower.includes('symmetrical') || promptLower.includes('symmetric') || 
                      promptLower.includes('centered') || promptLower.includes('center')
  if (hasSymmetry) {
    const boxes = enhanced.components.filter(c => c.type === 'box' && c.dimensions)
    const cylinders = enhanced.components.filter(c => (c.type === 'cylinder' || c.type === 'sphere') && c.radius)
    
    // Center boxes
    boxes.forEach(box => {
      if (box.dimensions && Math.abs(box.position.x) < 1 && Math.abs(box.position.z) < 1) {
        box.position.x = 0
        box.position.z = 0
      }
    })
    
    // Center cylinders/spheres
    cylinders.forEach(cyl => {
      if (Math.abs(cyl.position.x) < 1 && Math.abs(cyl.position.z) < 1) {
        cyl.position.x = 0
        cyl.position.z = 0
      }
    })
  }
  
  // 21. STACKING DETECTION: Fix vertical stacking
  const hasStacking = promptLower.includes('stack') || promptLower.includes('stacked') || 
                      promptLower.includes('pile') || promptLower.includes('layered')
  if (hasStacking) {
    const sortedBySize = [...enhanced.components].sort((a, b) => {
      const aSize = a.dimensions ? Math.max(a.dimensions.width, a.dimensions.height, a.dimensions.depth) : (a.radius || 0) * 2
      const bSize = b.dimensions ? Math.max(b.dimensions.width, b.dimensions.height, b.dimensions.depth) : (b.radius || 0) * 2
      return bSize - aSize // Largest first
    })
    
    let currentY = 0
    sortedBySize.forEach(comp => {
      if (comp.type === 'box' && comp.dimensions) {
        const compHeight = comp.dimensions.height
        comp.position.y = currentY + compHeight / 2
        comp.position.x = 0
        comp.position.z = 0
        currentY += compHeight
      } else if ((comp.type === 'cylinder' || comp.type === 'sphere') && comp.radius) {
        const height = comp.type === 'cylinder' && comp.dimensions ? comp.dimensions.height : comp.radius * 2
        comp.position.y = currentY + height / 2
        comp.position.x = 0
        comp.position.z = 0
        currentY += height
      }
    })
  }
  
  return enhanced
}

/**
 * Validate and normalize CAD specification with professional standards - ENHANCED FOR CONSISTENCY
 */
function validateCADSpec(spec: CADSpec): CADSpec {
  const validated = { ...spec }
  
  // Ensure metadata with consistent defaults
  if (!validated.metadata) {
    validated.metadata = {
      name: 'generated_model',
      description: 'AI-generated CAD model',
      units: 'mm'
    }
  }
  
  // Normalize units to mm
  if (validated.metadata.units !== 'mm') {
    const unitMultiplier = validated.metadata.units === 'cm' ? 10 : validated.metadata.units === 'm' ? 1000 : 1
    validated.components = validated.components.map(comp => {
      const normalized = { ...comp }
      normalized.position = {
        x: normalized.position.x * unitMultiplier,
        y: normalized.position.y * unitMultiplier,
        z: normalized.position.z * unitMultiplier
      }
      if (normalized.dimensions) {
        normalized.dimensions = {
          width: normalized.dimensions.width * unitMultiplier,
          height: normalized.dimensions.height * unitMultiplier,
          depth: normalized.dimensions.depth * unitMultiplier
        }
      }
      if (normalized.radius) {
        normalized.radius = normalized.radius * unitMultiplier
      }
      return normalized
    })
    validated.metadata.units = 'mm'
  }
  
  // Validate and normalize components with professional standards - STRICT NORMALIZATION
  validated.components = validated.components.map((comp) => {
    const normalized = { ...comp }
    
    // Ensure position (round to 0.1mm for consistency)
    if (!normalized.position) {
      normalized.position = { x: 0, y: 0, z: 0 }
    } else {
      normalized.position = {
        x: Math.round(normalized.position.x * 10) / 10,
        y: Math.round(normalized.position.y * 10) / 10,
        z: Math.round(normalized.position.z * 10) / 10
      }
    }
    
    // Ensure rotation (normalize to 0 if not specified)
    if (!normalized.rotation) {
      normalized.rotation = { x: 0, y: 0, z: 0 }
    } else {
      // Normalize rotations to reasonable ranges
      normalized.rotation = {
        x: Math.round(normalized.rotation.x * 100) / 100,
        y: Math.round(normalized.rotation.y * 100) / 100,
        z: Math.round(normalized.rotation.z * 100) / 100
      }
    }
    
    // Ensure scale (default to 1,1,1)
    if (!normalized.scale) {
      normalized.scale = { x: 1, y: 1, z: 1 }
    } else {
      normalized.scale = {
        x: Math.round(normalized.scale.x * 100) / 100,
        y: Math.round(normalized.scale.y * 100) / 100,
        z: Math.round(normalized.scale.z * 100) / 100
      }
    }
    
    // Validate and refine dimensions based on type - STRICT VALIDATION
    if (normalized.type === 'box' && normalized.dimensions) {
      const dims = normalized.dimensions
      // Round to 0.1mm and enforce minimums
      const width = Math.max(1, Math.round(dims.width * 10) / 10)
      const height = Math.max(1, Math.round(dims.height * 10) / 10)
      const depth = Math.max(1, Math.round(dims.depth * 10) / 10)
      
      normalized.dimensions = { width, height, depth }
      
      // Enforce realistic aspect ratios (max 10:1, not 20:1)
      const maxDim = Math.max(width, height, depth)
      const minDim = Math.min(width, height, depth)
      if (maxDim / minDim > 10 && minDim > 0) {
        // Adjust smallest dimension to maintain reasonable ratio
        const targetMin = maxDim / 8
        if (width === minDim) normalized.dimensions.width = targetMin
        if (height === minDim) normalized.dimensions.height = targetMin
        if (depth === minDim) normalized.dimensions.depth = targetMin
      }
    } else if (normalized.type === 'box' && !normalized.dimensions) {
      // Consistent default
      normalized.dimensions = { width: 50, height: 50, depth: 50 }
    }
    
    if (normalized.type === 'cylinder' || normalized.type === 'sphere') {
      if (normalized.radius) {
        // Round to 0.1mm and ensure minimum size
        normalized.radius = Math.max(0.5, Math.round(normalized.radius * 10) / 10)
      } else {
        normalized.radius = 10 // Consistent default
      }
      
      // For cylinders, ensure height is reasonable and consistent
      if (normalized.type === 'cylinder') {
        if (!normalized.dimensions) {
          normalized.dimensions = { width: normalized.radius * 2, height: normalized.radius * 2, depth: normalized.radius * 2 }
        }
        const height = normalized.dimensions.height || normalized.radius * 2
        normalized.dimensions = {
          ...normalized.dimensions,
          height: Math.max(normalized.radius * 0.5, Math.round(height * 10) / 10)
        }
      }
    }
    
    // Ensure realistic colors (use consistent material-appropriate colors)
    if (!normalized.color) {
      // Assign color based on component type for consistency
      if (normalized.type === 'box') {
        normalized.color = '#C0C0C0' // Aluminum
      } else if (normalized.type === 'cylinder') {
        normalized.color = '#808080' // Steel
      } else {
        normalized.color = '#D0D0D0' // Light metal
      }
    }
    
    return normalized
  })
  
  return validated
}

/**
 * Generate CAD from template (fallback) - Professional templates
 */
function generateCADFromTemplate(prompt: string): CADSpec {
  const lower = prompt.toLowerCase()
  
  if (lower.includes('bracket') || lower.includes('mount')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 0, z: 0 },
          dimensions: { width: 80, height: 5, depth: 60 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: -30, y: 2.5, z: -20 },
          radius: 2.5,
          dimensions: { width: 5, height: 10, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 30, y: 2.5, z: -20 },
          radius: 2.5,
          dimensions: { width: 5, height: 10, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: -30, y: 2.5, z: 20 },
          radius: 2.5,
          dimensions: { width: 5, height: 10, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 30, y: 2.5, z: 20 },
          radius: 2.5,
          dimensions: { width: 5, height: 10, depth: 5 },
          color: '#606060'
        }
      ],
      metadata: {
        name: 'mounting_bracket',
        description: 'Professional mounting bracket with 4 M5 mounting holes (5mm diameter)',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('gear') || lower.includes('wheel')) {
    return {
      components: [
        {
          type: 'cylinder',
          position: { x: 0, y: 0, z: 0 },
          radius: 40,
          dimensions: { width: 80, height: 12, depth: 80 },
          color: '#C0C0C0'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 0, z: 0 },
          radius: 8,
          dimensions: { width: 16, height: 20, depth: 16 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'gear_wheel',
        description: 'Professional gear wheel with center hub, 80mm pitch diameter, 12mm thickness',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('housing') || lower.includes('enclosure') || lower.includes('case')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 0, z: 0 },
          dimensions: { width: 120, height: 80, depth: 60 },
          color: '#A0A0A0'
        },
        {
          type: 'box',
          position: { x: 0, y: 40, z: 0 },
          dimensions: { width: 110, height: 2, depth: 50 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'housing_enclosure',
        description: 'Professional housing enclosure with base and lid, 2mm wall thickness',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('shaft') || lower.includes('rod')) {
    const diameter = lower.includes('20mm') ? 20 : lower.includes('10mm') ? 10 : 15
    const length = lower.includes('long') ? 200 : lower.includes('short') ? 50 : 100
    return {
      components: [
        {
          type: 'cylinder',
          position: { x: 0, y: length / 2, z: 0 },
          radius: diameter / 2,
          dimensions: { width: diameter, height: length, depth: diameter },
          color: '#C0C0C0'
        }
      ],
      metadata: {
        name: 'shaft',
        description: `Professional cylindrical shaft, ${diameter}mm diameter, ${length}mm length`,
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('pulley') || lower.includes('belt')) {
    return {
      components: [
        {
          type: 'cylinder',
          position: { x: 0, y: 30, z: 0 },
          radius: 30,
          dimensions: { width: 60, height: 15, depth: 60 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: 100, y: 30, z: 0 },
          radius: 20,
          dimensions: { width: 40, height: 15, depth: 40 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'pulley_system',
        description: 'Professional pulley system with two pulleys for belt drive',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('bearing') || lower.includes('bushing')) {
    return {
      components: [
        {
          type: 'cylinder',
          position: { x: 0, y: 10, z: 0 },
          radius: 20,
          dimensions: { width: 40, height: 20, depth: 40 },
          color: '#C0C0C0'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 10, z: 0 },
          radius: 12,
          dimensions: { width: 24, height: 20, depth: 24 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'bearing_assembly',
        description: 'Professional bearing with outer and inner race',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('flange') || lower.includes('coupling')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 5, z: 0 },
          dimensions: { width: 80, height: 10, depth: 80 },
          color: '#808080'
        },
        {
          type: 'box',
          position: { x: 0, y: 20, z: 0 },
          dimensions: { width: 80, height: 10, depth: 80 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: -30, y: 15, z: -30 },
          radius: 2.5,
          dimensions: { width: 5, height: 5, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 30, y: 15, z: -30 },
          radius: 2.5,
          dimensions: { width: 5, height: 5, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: -30, y: 15, z: 30 },
          radius: 2.5,
          dimensions: { width: 5, height: 5, depth: 5 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 30, y: 15, z: 30 },
          radius: 2.5,
          dimensions: { width: 5, height: 5, depth: 5 },
          color: '#606060'
        }
      ],
      metadata: {
        name: 'flange_coupling',
        description: 'Professional flange coupling with 4 mounting bolts',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('clamp') || lower.includes('vise')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 10, z: 0 },
          dimensions: { width: 100, height: 20, depth: 60 },
          color: '#808080'
        },
        {
          type: 'box',
          position: { x: -30, y: 30, z: 0 },
          dimensions: { width: 15, height: 20, depth: 40 },
          color: '#606060'
        },
        {
          type: 'box',
          position: { x: 30, y: 30, z: 0 },
          dimensions: { width: 15, height: 20, depth: 40 },
          color: '#606060'
        }
      ],
      metadata: {
        name: 'clamp_vise',
        description: 'Professional clamp/vise with fixed and movable jaws',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('hinge') || lower.includes('pivot')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 5, z: 0 },
          dimensions: { width: 40, height: 10, depth: 30 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 12.5, z: 0 },
          radius: 3,
          dimensions: { width: 6, height: 15, depth: 6 },
          color: '#606060'
        },
        {
          type: 'box',
          position: { x: 20, y: 20, z: 0 },
          dimensions: { width: 40, height: 10, depth: 30 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'hinge_assembly',
        description: 'Professional hinge with base, pivot pin, and rotating part',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('pipe') || lower.includes('tube') || lower.includes('tubing')) {
    const isVertical = lower.includes('vertical')
    return {
      components: [
        {
          type: 'cylinder',
          position: isVertical ? { x: 0, y: 100, z: 0 } : { x: 0, y: 15, z: 0 },
          radius: 15,
          dimensions: { width: 30, height: isVertical ? 200 : 100, depth: 30 },
          color: '#C0C0C0'
        }
      ],
      metadata: {
        name: 'pipe_tube',
        description: `Professional ${isVertical ? 'vertical' : 'horizontal'} pipe, 30mm diameter`,
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('connector') || lower.includes('adaptor') || lower.includes('adapter')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 5, z: 0 },
          dimensions: { width: 40, height: 10, depth: 30 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: -10, y: 12.5, z: -5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 12.5, z: -5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 10, y: 12.5, z: -5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: -10, y: 12.5, z: 5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 12.5, z: 5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        },
        {
          type: 'cylinder',
          position: { x: 10, y: 12.5, z: 5 },
          radius: 1.5,
          dimensions: { width: 3, height: 5, depth: 3 },
          color: '#606060'
        }
      ],
      metadata: {
        name: 'connector_adapter',
        description: 'Professional connector with 6-pin array',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('stand') || lower.includes('pedestal')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 5, z: 0 },
          dimensions: { width: 120, height: 10, depth: 120 },
          color: '#808080'
        },
        {
          type: 'cylinder',
          position: { x: 0, y: 60, z: 0 },
          radius: 20,
          dimensions: { width: 40, height: 100, depth: 40 },
          color: '#C0C0C0'
        },
        {
          type: 'box',
          position: { x: 0, y: 115, z: 0 },
          dimensions: { width: 80, height: 5, depth: 80 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'stand_pedestal',
        description: 'Professional stand with base, column, and top plate',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('l-bracket') || lower.includes('angle bracket')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 2.5, z: 0 },
          dimensions: { width: 100, height: 5, depth: 50 },
          color: '#808080'
        },
        {
          type: 'box',
          position: { x: 50, y: 30, z: 0 },
          dimensions: { width: 50, height: 50, depth: 5 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'l_bracket',
        description: 'Professional L-bracket with horizontal and vertical arms',
        units: 'mm'
      }
    }
  }
  
  if (lower.includes('chassis') || lower.includes('frame')) {
    return {
      components: [
        {
          type: 'box',
          position: { x: 0, y: 5, z: 0 },
          dimensions: { width: 200, height: 10, depth: 20 },
          color: '#808080'
        },
        {
          type: 'box',
          position: { x: 0, y: 5, z: 120 },
          dimensions: { width: 200, height: 10, depth: 20 },
          color: '#808080'
        },
        {
          type: 'box',
          position: { x: 0, y: 5, z: 60 },
          dimensions: { width: 20, height: 10, depth: 100 },
          color: '#808080'
        }
      ],
      metadata: {
        name: 'chassis_frame',
        description: 'Professional chassis frame with rails and cross member',
        units: 'mm'
      }
    }
  }
  
  // Default: professional box with proper dimensions
  return {
    components: [
      {
        type: 'box',
        position: { x: 0, y: 25, z: 0 },
        dimensions: { width: 100, height: 50, depth: 80 },
        color: '#C0C0C0'
      }
    ],
    metadata: {
      name: 'mechanical_part',
      description: 'Professional mechanical part with standard dimensions',
      units: 'mm'
    }
  }
}

/**
 * Convert CAD spec to STL format
 */
export function exportToSTL(spec: CADSpec): string {
  let stl = `solid ${spec.metadata?.name || 'cad_model'}\n`
  
  spec.components.forEach(comp => {
    const geometry = componentToGeometry(comp)
    if (!geometry) return
    
    const vertices = geometry.attributes.position.array as Float32Array
    const indices = geometry.index?.array as Uint16Array | Uint32Array
    
    if (indices && indices.length > 0) {
      // Use indices (preferred method)
      for (let i = 0; i < indices.length; i += 3) {
        const idx0 = indices[i]
        const idx1 = indices[i + 1]
        const idx2 = indices[i + 2]
        
        const i0 = idx0 * 3
        const i1 = idx1 * 3
        const i2 = idx2 * 3
        
        const v0 = new Vector3(vertices[i0], vertices[i0 + 1], vertices[i0 + 2])
        const v1 = new Vector3(vertices[i1], vertices[i1 + 1], vertices[i1 + 2])
        const v2 = new Vector3(vertices[i2], vertices[i2 + 1], vertices[i2 + 2])
        
        const normal = v1.clone().sub(v0).cross(v2.clone().sub(v0)).normalize()
        
        stl += `  facet normal ${normal.x.toFixed(6)} ${normal.y.toFixed(6)} ${normal.z.toFixed(6)}\n`
        stl += `    outer loop\n`
        stl += `      vertex ${v0.x.toFixed(6)} ${v0.y.toFixed(6)} ${v0.z.toFixed(6)}\n`
        stl += `      vertex ${v1.x.toFixed(6)} ${v1.y.toFixed(6)} ${v1.z.toFixed(6)}\n`
        stl += `      vertex ${v2.x.toFixed(6)} ${v2.y.toFixed(6)} ${v2.z.toFixed(6)}\n`
        stl += `    endloop\n`
        stl += `  endfacet\n`
      }
    } else {
      // If no indices, assume vertices are already in triangle format
      const vertexCount = vertices.length / 3
      for (let i = 0; i < vertexCount; i += 3) {
        if (i + 2 < vertexCount) {
          const i0 = i * 3
          const i1 = (i + 1) * 3
          const i2 = (i + 2) * 3
          
          const v0 = new Vector3(vertices[i0], vertices[i0 + 1], vertices[i0 + 2])
          const v1 = new Vector3(vertices[i1], vertices[i1 + 1], vertices[i1 + 2])
          const v2 = new Vector3(vertices[i2], vertices[i2 + 1], vertices[i2 + 2])
          
          const normal = v1.clone().sub(v0).cross(v2.clone().sub(v0)).normalize()
          
          stl += `  facet normal ${normal.x.toFixed(6)} ${normal.y.toFixed(6)} ${normal.z.toFixed(6)}\n`
          stl += `    outer loop\n`
          stl += `      vertex ${v0.x.toFixed(6)} ${v0.y.toFixed(6)} ${v0.z.toFixed(6)}\n`
          stl += `      vertex ${v1.x.toFixed(6)} ${v1.y.toFixed(6)} ${v1.z.toFixed(6)}\n`
          stl += `      vertex ${v2.x.toFixed(6)} ${v2.y.toFixed(6)} ${v2.z.toFixed(6)}\n`
          stl += `    endloop\n`
          stl += `  endfacet\n`
        }
      }
    }
  })
  
  stl += `endsolid ${spec.metadata?.name || 'cad_model'}\n`
  return stl
}

/**
 * Convert CAD spec to STEP format
 */
export function exportToSTEP(spec: CADSpec): string {
  let step = `ISO-10303-21;\n`
  step += `HEADER;\n`
  step += `FILE_DESCRIPTION(('${spec.metadata?.description || 'CAD Model'}'), '2;1');\n`
  step += `FILE_NAME('${spec.metadata?.name || 'model'}.step', '${new Date().toISOString()}', ('AI CAD Generator'), ('AI CAD Generator'), 'CAD Export', 'AI CAD Generator', '');\n`
  step += `FILE_SCHEMA(('AUTOMOTIVE_DESIGN'));\n`
  step += `ENDSEC;\n\n`
  step += `DATA;\n`
  
  let entityId = 1
  
  spec.components.forEach((comp, idx) => {
    const pos = comp.position
    
    step += `#${entityId} = CARTESIAN_POINT('', (${pos.x.toFixed(6)}, ${pos.y.toFixed(6)}, ${pos.z.toFixed(6)}));\n`
    entityId++
    
    if (comp.type === 'box' && comp.dimensions) {
      const dims = comp.dimensions
      step += `#${entityId} = DIRECTION('', (1.0, 0.0, 0.0));\n`
      entityId++
      step += `#${entityId} = DIRECTION('', (0.0, 1.0, 0.0));\n`
      entityId++
      step += `#${entityId} = AXIS2_PLACEMENT_3D('', #${entityId - 3}, #${entityId - 2}, #${entityId - 1});\n`
      entityId++
      step += `#${entityId} = BOX('part_${idx}', #${entityId - 1}, ${dims.width.toFixed(6)}, ${dims.height.toFixed(6)}, ${dims.depth.toFixed(6)});\n`
      entityId++
    } else if (comp.type === 'cylinder' && comp.radius) {
      step += `#${entityId} = DIRECTION('', (0.0, 0.0, 1.0));\n`
      entityId++
      step += `#${entityId} = AXIS2_PLACEMENT_3D('', #${entityId - 2}, #${entityId - 1});\n`
      entityId++
      step += `#${entityId} = CYLINDRICAL_SURFACE('part_${idx}', #${entityId - 1}, ${comp.radius.toFixed(6)});\n`
      entityId++
    } else if (comp.type === 'sphere' && comp.radius) {
      step += `#${entityId} = SPHERICAL_SURFACE('part_${idx}', #${entityId - 1}, ${comp.radius.toFixed(6)});\n`
      entityId++
    }
  })
  
  step += `ENDSEC;\n`
  step += `END-ISO-10303-21;\n`
  
  return step
}

/**
 * Convert CAD spec to F3D format (Fusion 360 JSON)
 */
export function exportToF3D(spec: CADSpec): string {
  const f3d = {
    version: '1.0',
    metadata: spec.metadata || {
      name: 'generated_model',
      description: 'AI-generated CAD model',
      units: 'mm'
    },
    bodies: spec.components.map((comp, idx) => ({
      id: `body_${idx}`,
      type: comp.type,
      position: comp.position,
      rotation: comp.rotation || { x: 0, y: 0, z: 0 },
      scale: comp.scale || { x: 1, y: 1, z: 1 },
      dimensions: comp.dimensions,
      radius: comp.radius,
      color: comp.color || '#808080'
    })),
    features: spec.components.map((comp, idx) => ({
      type: comp.type === 'box' ? 'extrude' : comp.type === 'cylinder' ? 'revolve' : 'sphere',
      bodyId: `body_${idx}`,
      parameters: comp.dimensions || { radius: comp.radius }
    }))
  }
  
  return JSON.stringify(f3d, null, 2)
}

/**
 * Convert component to Three.js geometry
 */
function componentToGeometry(comp: CADSpec['components'][0]): BufferGeometry | null {
  const pos = comp.position
  const rot = comp.rotation || { x: 0, y: 0, z: 0 }
  const scl = comp.scale || { x: 1, y: 1, z: 1 }
  
  let geometry: BufferGeometry | null = null
  
  switch (comp.type) {
    case 'box':
      if (!comp.dimensions) return null
      geometry = new BoxGeometry(
        comp.dimensions.width * scl.x,
        comp.dimensions.height * scl.y,
        comp.dimensions.depth * scl.z
      )
      break
    case 'cylinder':
      if (!comp.radius) return null
      const height = comp.dimensions?.height || comp.radius * 2
      geometry = new CylinderGeometry(
        comp.radius * scl.x,
        comp.radius * scl.x,
        height * scl.y,
        32
      )
      break
    case 'sphere':
      if (!comp.radius) return null
      geometry = new SphereGeometry(comp.radius * scl.x, 32, 32)
      break
    default:
      return null
  }
  
  // Apply rotation
  geometry.rotateX(rot.x)
  geometry.rotateY(rot.y)
  geometry.rotateZ(rot.z)
  
  // Apply position
  const position = geometry.attributes.position
  const vertices = position.array as Float32Array
  for (let i = 0; i < vertices.length; i += 3) {
    vertices[i] += pos.x
    vertices[i + 1] += pos.y
    vertices[i + 2] += pos.z
  }
  position.needsUpdate = true
  
  geometry.computeVertexNormals()
  
  return geometry
}

/**
 * Convert existing CAD file (STL/STEP) to different format
 */
export async function convertCADFile(
  fileContent: string,
  fromFormat: CADFormat,
  toFormat: CADFormat
): Promise<string> {
  // Parse the input file
  const spec = await parseCADFile(fileContent, fromFormat)
  
  // Export to target format
  switch (toFormat) {
    case 'stl':
      return exportToSTL(spec)
    case 'step':
      return exportToSTEP(spec)
    case 'f3d':
      return exportToF3D(spec)
    default:
      throw new Error(`Unsupported target format: ${toFormat}`)
  }
}

/**
 * Parse CAD file into specification
 */
async function parseCADFile(content: string, format: CADFormat): Promise<CADSpec> {
  // This is a simplified parser - in production, use proper CAD file parsers
  if (format === 'f3d') {
    try {
      const parsed = JSON.parse(content)
      return {
        components: parsed.bodies?.map((body: any) => ({
          type: body.type || 'box',
          position: body.position || { x: 0, y: 0, z: 0 },
          rotation: body.rotation || { x: 0, y: 0, z: 0 },
          scale: body.scale || { x: 1, y: 1, z: 1 },
          dimensions: body.dimensions,
          radius: body.radius,
          color: body.color
        })) || [],
        metadata: parsed.metadata || {
          name: 'imported_model',
          description: 'Imported CAD model',
          units: 'mm'
        }
      }
    } catch (error) {
      throw new Error(`Failed to parse F3D file: ${error instanceof Error ? error.message : 'Invalid JSON'}`)
    }
  }
  
  // For STL/STEP, we'd need proper parsers
  // This is a placeholder - in production, use libraries like opencascade or similar
  // For now, return a basic spec that can be converted
  if (format === 'stl' || format === 'step') {
    console.warn(`Parsing ${format} files is limited. Full parsing requires additional libraries.`)
    // Return a basic spec - in production, parse the actual geometry
    return {
      components: [{
        type: 'box',
        position: { x: 0, y: 0, z: 0 },
        dimensions: { width: 50, height: 50, depth: 50 }
      }],
      metadata: {
        name: 'imported_model',
        description: `Imported ${format.toUpperCase()} file (basic conversion)`,
        units: 'mm'
      }
    }
  }
  
  throw new Error(`Unsupported format for parsing: ${format}`)
}

/**
 * Edit CAD file by modifying components
 */
export function editCADSpec(
  spec: CADSpec,
  edits: Array<{
    componentIndex: number
    modifications: Partial<CADSpec['components'][0]>
  }>
): CADSpec {
  const edited = { ...spec }
  edited.components = [...spec.components]
  
  edits.forEach(edit => {
    if (edit.componentIndex >= 0 && edit.componentIndex < edited.components.length) {
      edited.components[edit.componentIndex] = {
        ...edited.components[edit.componentIndex],
        ...edit.modifications
      }
    }
  })
  
  return edited
}

