import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const starVertexShader = `
  attribute float size;
  attribute float brightness;
  attribute vec3 customColor;
  
  varying float vBrightness;
  varying vec3 vColor;
  
  uniform float uTime;
  
  void main() {
    vBrightness = brightness;
    vColor = customColor;
    
    vec3 pos = position;
    
    // Subtle twinkling
    float twinkle = sin(uTime * 2.0 + position.x * 10.0) * 0.2 + 0.8;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    gl_PointSize = size * (200.0 / -mvPosition.z) * twinkle;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const starFragmentShader = `
  varying float vBrightness;
  varying vec3 vColor;
  
  uniform float uTime;
  
  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    
    if (dist > 0.5) discard;
    
    // Soft glow falloff
    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
    alpha = pow(alpha, 1.5);
    
    // Core brightness
    float core = 1.0 - smoothstep(0.0, 0.15, dist);
    
    // Pulse effect
    float pulse = sin(uTime * 3.0) * 0.1 + 0.9;
    
    vec3 color = vColor * (1.0 + core * 2.0);
    color += vec3(1.0) * core * 0.5;
    
    gl_FragColor = vec4(color * vBrightness * pulse, alpha * vBrightness);
  }
`

function StarField({ count = 3000 }) {
  const pointsRef = useRef()
  const materialRef = useRef()
  
  const { geometry, colors } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const brightness = new Float32Array(count)
    const colors = new Float32Array(count * 3)
    
    // Star colors
    const starColors = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#aaccff'),
      new THREE.Color('#ffddaa'),
      new THREE.Color('#00f5ff'),
      new THREE.Color('#ff00ff'),
    ]
    
    for (let i = 0; i < count; i++) {
      // Distribute stars in a sphere around the scene
      const radius = 100 + Math.random() * 200
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = radius * Math.cos(phi) - 50
      
      sizes[i] = 0.5 + Math.random() * 2
      brightness[i] = 0.3 + Math.random() * 0.7
      
      const colorChoice = starColors[Math.floor(Math.random() * starColors.length)]
      colors[i * 3] = colorChoice.r
      colors[i * 3 + 1] = colorChoice.g
      colors[i * 3 + 2] = colorChoice.b
    }
    
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('brightness', new THREE.BufferAttribute(brightness, 1))
    geo.setAttribute('customColor', new THREE.BufferAttribute(colors, 3))
    
    return { geometry: geo, colors }
  }, [count])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), [])
  
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
      
      // Slow rotation of star field
      if (pointsRef.current) {
        pointsRef.current.rotation.y = state.clock.elapsedTime * 0.01
        pointsRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.005) * 0.05
      }
    }
  })
  
  return (
    <points ref={pointsRef} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={starVertexShader}
        fragmentShader={starFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export default StarField
