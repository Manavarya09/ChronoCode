import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store/useStore'

const volumetricVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;
  
  void main() {
    vUv = uv;
    vPosition = position;
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const volumetricFragmentShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;
  
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uIntensity;
  uniform float uLength;
  
  void main() {
    float z = -vPosition.z;
    float normalizedZ = z / uLength;
    
    // Gradient from center
    float gradient = 1.0 - length(vUv - 0.5) * 2.0;
    gradient = pow(gradient, 2.0);
    
    // Animated glow
    float pulse = sin(normalizedZ * 20.0 - uTime * 2.0) * 0.3 + 0.7;
    float wave = sin(normalizedZ * 50.0 + uTime * 3.0) * 0.1;
    
    // Edge fade
    float edgeFade = smoothstep(0.0, 0.3, gradient);
    
    // Random noise
    float noise = fract(sin(dot(vUv + uTime * 0.1, vec2(12.9898, 78.233))) * 43758.5453);
    
    vec3 color = uColor * (1.0 + pulse * 0.5 + wave);
    color += noise * 0.05;
    
    float alpha = gradient * pulse * uIntensity * edgeFade;
    
    // Fade at ends
    float endFade = smoothstep(0.0, 0.15, normalizedZ) * smoothstep(1.0, 0.85, normalizedZ);
    alpha *= endFade;
    
    gl_FragColor = vec4(color, alpha * 0.4);
  }
`

function VolumetricLights() {
  const groupRef = useRef()
  const { timelineDuration, timelinePosition } = useStore()
  
  const lightBeams = useMemo(() => {
    const beams = []
    const count = 15
    
    for (let i = 0; i < count; i++) {
      const z = -(i / count) * timelineDuration
      const color = i % 3 === 0 ? '#00f5ff' : i % 3 === 1 ? '#ff00ff' : '#0066ff'
      
      beams.push({
        position: [0, 8, z],
        scale: [12 + Math.random() * 5, 15 + Math.random() * 10, 1],
        color: new THREE.Color(color),
        intensity: 0.3 + Math.random() * 0.4
      })
    }
    
    return beams
  }, [timelineDuration])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uColor: { value: new THREE.Color('#00f5ff') },
    uIntensity: { value: 1 },
    uLength: { value: timelineDuration }
  }), [timelineDuration])
  
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        if (child.material && child.material.uniforms) {
          child.material.uniforms.uTime.value = state.clock.elapsedTime + i * 0.5
        }
      })
    }
  })
  
  return (
    <group ref={groupRef}>
      {lightBeams.map((beam, i) => (
        <mesh
          key={i}
          position={beam.position}
          rotation={[0, 0, 0]}
        >
          <planeGeometry args={[beam.scale[0], beam.scale[1], 1, 1]} />
          <shaderMaterial
            vertexShader={volumetricVertexShader}
            fragmentShader={volumetricFragmentShader}
            uniforms={{
              uTime: { value: i * 0.5 },
              uColor: { value: beam.color },
              uIntensity: { value: beam.intensity },
              uLength: { value: timelineDuration }
            }}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
      
      {/* Floating light orbs */}
      {Array.from({ length: 20 }).map((_, i) => {
        const z = -(Math.random()) * timelineDuration
        const angle = Math.random() * Math.PI * 2
        const radius = 3 + Math.random() * 8
        const x = Math.cos(angle) * radius
        const y = (Math.random() - 0.5) * 10
        
        return (
          <mesh
            key={`orb-${i}`}
            position={[x, y, z]}
          >
            <sphereGeometry args={[0.2 + Math.random() * 0.3, 16, 16]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? '#00f5ff' : '#ff00ff'}
              transparent
              opacity={0.6}
            />
          </mesh>
        )
      })}
      
      {/* Light trails */}
      {Array.from({ length: 8 }).map((_, i) => {
        const z = -(i / 8) * timelineDuration
        const speed = 0.5 + Math.random() * 0.5
        
        return (
          <pointLight
            key={`light-${i}`}
            position={[
              Math.sin(i * 1.5) * 5,
              Math.cos(i * 2) * 3,
              z
            ]}
            color={i % 2 === 0 ? '#00f5ff' : '#ff00ff'}
            intensity={2}
            distance={20}
            decay={2}
          />
        )
      })}
    </group>
  )
}

export default VolumetricLights
