import { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, RoundedBox, MeshTransmissionMaterial } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../store/useStore'

const languageColors = {
  JavaScript: '#f7df1e',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  Go: '#00ADD8',
  Rust: '#dea584',
  'C++': '#f34b7d',
  C: '#555555',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Vue: '#41b883',
  Scala: '#c22d40',
  Shell: '#89e051',
  Dart: '#00B4AB',
  Elixir: '#6e4a7e',
  CSharp: '#178600',
}

// Advanced building shader
const buildingVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;
  
  uniform float uTime;
  uniform float uHovered;
  
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    
    vec3 pos = position;
    
    // Subtle breathing animation
    float breathe = sin(uTime * 2.0) * 0.02 * uHovered;
    pos *= 1.0 + breathe;
    
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPosition = worldPos.xyz;
    
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const buildingFragmentShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;
  
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uHovered;
  uniform float uSelected;
  uniform vec3 uCameraPosition;
  
  void main() {
    // Fresnel effect
    vec3 viewDir = normalize(uCameraPosition - vWorldPosition);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 3.0);
    
    // Base color with lighting
    vec3 color = uColor;
    
    // Add scan lines
    float scanLine = sin(vPosition.y * 20.0 + uTime * 2.0) * 0.1 + 0.9;
    
    // Edge glow
    float edge = 1.0 - abs(dot(viewDir, vNormal));
    edge = pow(edge, 2.0);
    
    // Animated pulse
    float pulse = sin(uTime * 3.0) * 0.15 + 0.85;
    
    // Combine effects
    color *= scanLine;
    color += fresnel * uColor * 0.8;
    color += edge * uColor * 0.5;
    color *= pulse;
    
    // Hover/select boost
    color *= 1.0 + uHovered * 0.5 + uSelected * 0.8;
    
    // Add emissive glow
    float emissive = (uHovered + uSelected) * 0.5;
    color += uColor * emissive;
    
    // Height-based gradient
    float gradient = vPosition.y * 0.1;
    color += gradient * uColor * 0.3;
    
    gl_FragColor = vec4(color, 1.0);
  }
`

function RepoStructure({ repo, index }) {
  const meshRef = useRef()
  const glowRef = useRef()
  const particleRef = useRef()
  const [hovered, setHovered] = useState(false)
  
  const { selectedRepo, setSelectedRepo, setHoveredRepo, timelinePosition } = useStore()
  
  const isSelected = selectedRepo?.id === repo.id
  
  const dimensions = useMemo(() => {
    const stars = repo.stargazers_count || 0
    const size = repo.size || 1000
    
    const height = Math.max(1.5, Math.min(15, Math.log10(stars + 1) * 2.5))
    const width = Math.max(0.8, Math.min(4, Math.log10(size + 1) * 0.9))
    const depth = Math.max(0.8, Math.min(4, Math.log10(size + 1) * 0.7))
    
    return { height, width, depth }
  }, [repo])
  
  const color = useMemo(() => {
    return new THREE.Color(languageColors[repo.language] || '#808080')
  }, [repo.language])
  
  const distance = useMemo(() => {
    return Math.abs(repo.position[2] + timelinePosition)
  }, [repo.position, timelinePosition])
  
  const visible = distance < 60
  
  // Generate particle positions around the building
  const particles = useMemo(() => {
    const count = 30
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      const radius = dimensions.width * 0.8 + Math.random() * 1
      const y = (Math.random() - 0.5) * dimensions.height * 1.5
      
      positions[i * 3] = Math.cos(angle) * radius
      positions[i * 3 + 1] = y
      positions[i * 3 + 2] = Math.sin(angle) * radius
      
      sizes[i] = 0.05 + Math.random() * 0.1
    }
    
    return { positions, sizes }
  }, [dimensions])
  
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uColor: { value: color },
    uHovered: { value: 0 },
    uSelected: { value: 0 },
    uCameraPosition: { value: new THREE.Vector3() }
  }), [color])
  
  useFrame((state) => {
    if (meshRef.current && visible) {
      // Update shader uniforms
      if (meshRef.current.material.uniforms) {
        meshRef.current.material.uniforms.uTime.value = state.clock.elapsedTime
        meshRef.current.material.uniforms.uCameraPosition.value.copy(state.camera.position)
        
        // Smooth hover/select transitions
        const targetHover = hovered || isSelected ? 1 : 0
        meshRef.current.material.uniforms.uHovered.value = THREE.MathUtils.lerp(
          meshRef.current.material.uniforms.uHovered.value,
          targetHover,
          0.1
        )
      }
      
      // Scale animation
      const targetScale = hovered || isSelected ? 1.2 : 1
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1)
      
      // Glow animation
      if (glowRef.current) {
        const glowIntensity = hovered || isSelected ? 0.8 : 0.2
        glowRef.current.material.opacity = THREE.MathUtils.lerp(
          glowRef.current.material.opacity,
          glowIntensity,
          0.1
        )
        
        // Pulse the glow
        const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 1
        glowRef.current.scale.setScalar((hovered || isSelected ? 1.4 : 1.25) * pulse)
      }
      
      // Rotate particles
      if (particleRef.current) {
        particleRef.current.rotation.y += 0.01
      }
    }
  })
  
  const handleClick = (e) => {
    e.stopPropagation()
    setSelectedRepo(isSelected ? null : repo)
  }
  
  const handlePointerOver = (e) => {
    e.stopPropagation()
    setHovered(true)
    setHoveredRepo(repo)
    document.body.style.cursor = 'pointer'
  }
  
  const handlePointerOut = () => {
    setHovered(false)
    setHoveredRepo(null)
    document.body.style.cursor = 'auto'
  }
  
  if (!visible) return null
  
  return (
    <group
      position={repo.position}
      rotation={repo.rotation}
    >
      {/* Main building */}
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[dimensions.width, dimensions.height, dimensions.depth]} />
        <shaderMaterial
          vertexShader={buildingVertexShader}
          fragmentShader={buildingFragmentShader}
          uniforms={uniforms}
        />
      </mesh>
      
      {/* Glow effect */}
      <mesh ref={glowRef} scale={1.25}>
        <boxGeometry args={[dimensions.width, dimensions.height, dimensions.depth]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.2}
          side={THREE.BackSide}
        />
      </mesh>
      
      {/* Edge wireframe */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(dimensions.width, dimensions.height, dimensions.depth)]} />
        <lineBasicMaterial 
          color={color} 
          transparent 
          opacity={hovered || isSelected ? 1 : 0.3} 
        />
      </lineSegments>
      
      {/* Orbiting particles */}
      <points ref={particleRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particles.positions.length / 3}
            array={particles.positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-size"
            count={particles.sizes.length}
            array={particles.sizes}
            itemSize={1}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          color={color}
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
      
      {/* Label */}
      {(hovered || isSelected) && (
        <>
          <Text
            position={[0, dimensions.height / 2 + 1, 0]}
            fontSize={0.5}
            color="#00f5ff"
            anchorX="center"
            anchorY="bottom"
            font="https://fonts.gstatic.com/s/orbitron/v31/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1nyGy6BoWgz.woff2"
          >
            {repo.name}
          </Text>
          
          {/* Stats display */}
          <Text
            position={[0, dimensions.height / 2 + 0.4, 0]}
            fontSize={0.25}
            color="#ffffff"
            anchorX="center"
            anchorY="bottom"
          >
            {`★ ${repo.stargazers_count || 0}  |  ${repo.language || 'N/A'}`}
          </Text>
        </>
      )}
      
      {/* Point light for local illumination */}
      <pointLight
        position={[0, 0, 0]}
        color={color}
        intensity={hovered || isSelected ? 3 : 0.8}
        distance={15}
        decay={2}
      />
      
      {/* Ground reflection plane */}
      <mesh 
        position={[0, -dimensions.height / 2 - 0.1, 0]} 
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[dimensions.width * 2, dimensions.depth * 2]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.15}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

export default RepoStructure
