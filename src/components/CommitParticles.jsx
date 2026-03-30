import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store/useStore'

const particleVertexShader = `
  attribute float size;
  attribute float intensity;
  attribute vec3 customColor;
  
  varying float vIntensity;
  varying vec3 vColor;
  
  uniform float uTime;
  uniform float uTimelinePosition;
  
  void main() {
    vIntensity = intensity;
    vColor = customColor;
    
    vec3 pos = position;
    
    float distance = abs(pos.z + uTimelinePosition);
    float visibility = smoothstep(80.0, 20.0, distance);
    
    pos.x += sin(uTime * 2.0 + position.z * 0.5) * 0.3;
    pos.y += cos(uTime * 1.5 + position.x * 0.5) * 0.3;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    gl_PointSize = size * (300.0 / -mvPosition.z) * visibility;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const particleFragmentShader = `
  varying float vIntensity;
  varying vec3 vColor;
  
  uniform float uTime;
  
  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    
    if (dist > 0.5) discard;
    
    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
    alpha *= vIntensity;
    
    float pulse = sin(uTime * 3.0) * 0.2 + 0.8;
    
    vec3 color = vColor * (1.0 + pulse * 0.5);
    
    gl_FragColor = vec4(color, alpha * 0.8);
  }
`

function CommitParticles({ commits = [] }) {
  const pointsRef = useRef()
  const materialRef = useRef()
  
  const { timelinePosition } = useStore()
  
  const { geometry, colors } = useMemo(() => {
    if (!commits.length) {
      return {
        geometry: new THREE.BufferGeometry(),
        colors: new Float32Array([])
      }
    }
    
    const positions = new Float32Array(commits.length * 3)
    const sizes = new Float32Array(commits.length)
    const intensities = new Float32Array(commits.length)
    const colors = new Float32Array(commits.length * 3)
    
    const cyan = new THREE.Color('#00f5ff')
    const magenta = new THREE.Color('#ff00ff')
    const blue = new THREE.Color('#0066ff')
    const white = new THREE.Color('#ffffff')
    
    commits.forEach((commit, i) => {
      const pos = commit.position
      positions[i * 3] = pos[0]
      positions[i * 3 + 1] = pos[1]
      positions[i * 3 + 2] = pos[2]
      
      sizes[i] = 0.1 + Math.random() * 0.2
      intensities[i] = commit.intensity || 0.5
      
      const colorChoice = Math.random()
      let color
      if (colorChoice < 0.4) {
        color = cyan
      } else if (colorChoice < 0.7) {
        color = magenta
      } else if (colorChoice < 0.9) {
        color = blue
      } else {
        color = white
      }
      
      colors[i * 3] = color.r
      colors[i * 3 + 1] = color.g
      colors[i * 3 + 2] = color.b
    })
    
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('intensity', new THREE.BufferAttribute(intensities, 1))
    geo.setAttribute('customColor', new THREE.BufferAttribute(colors, 3))
    
    return { geometry: geo, colors }
  }, [commits])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uTimelinePosition: { value: 0 }
  }), [])
  
  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
      materialRef.current.uniforms.uTimelinePosition.value = timelinePosition
    }
  })
  
  if (!commits.length) return null
  
  return (
    <points ref={pointsRef} geometry={geometry}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={particleVertexShader}
        fragmentShader={particleFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

export default CommitParticles
