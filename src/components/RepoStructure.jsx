import { useRef, useState, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text, RoundedBox } from '@react-three/drei'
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

function RepoStructure({ repo, index }) {
  const meshRef = useRef()
  const glowRef = useRef()
  const [hovered, setHovered] = useState(false)
  
  const { selectedRepo, setSelectedRepo, setHoveredRepo, timelinePosition } = useStore()
  
  const isSelected = selectedRepo?.id === repo.id
  
  const dimensions = useMemo(() => {
    const stars = repo.stargazers_count || 0
    const size = repo.size || 1000
    
    const height = Math.max(1, Math.min(10, Math.log10(stars + 1) * 2))
    const width = Math.max(0.5, Math.min(3, Math.log10(size + 1) * 0.8))
    const depth = Math.max(0.5, Math.min(3, Math.log10(size + 1) * 0.6))
    
    return { height, width, depth }
  }, [repo])
  
  const color = useMemo(() => {
    return languageColors[repo.language] || '#808080'
  }, [repo.language])
  
  const distance = useMemo(() => {
    return Math.abs(repo.position[2] + timelinePosition)
  }, [repo.position, timelinePosition])
  
  const visible = distance < 50
  
  useFrame((state) => {
    if (meshRef.current && visible) {
      const scale = hovered || isSelected ? 1.15 : 1
      meshRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.1)
      
      if (glowRef.current) {
        const glowIntensity = hovered || isSelected ? 2 : 0.5
        glowRef.current.material.opacity = THREE.MathUtils.lerp(
          glowRef.current.material.opacity,
          glowIntensity * 0.3,
          0.1
        )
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
      <mesh
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <boxGeometry args={[dimensions.width, dimensions.height, dimensions.depth]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered || isSelected ? 1 : 0.3}
          metalness={0.8}
          roughness={0.2}
          transparent
          opacity={0.9}
        />
      </mesh>
      
      <mesh ref={glowRef} scale={1.3}>
        <boxGeometry args={[dimensions.width, dimensions.height, dimensions.depth]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.3}
          side={THREE.BackSide}
        />
      </mesh>
      
      {hovered || isSelected ? (
        <Text
          position={[0, dimensions.height / 2 + 0.8, 0]}
          fontSize={0.4}
          color="#00f5ff"
          anchorX="center"
          anchorY="bottom"
          font="https://fonts.gstatic.com/s/orbitron/v31/yMJMMIlzdpvBhQQL_SC3X9yhF25-T1nyGy6BoWgz.woff2"
        >
          {repo.name}
        </Text>
      ) : null}
      
      <pointLight
        position={[0, 0, 0]}
        color={color}
        intensity={hovered || isSelected ? 2 : 0.5}
        distance={10}
        decay={2}
      />
    </group>
  )
}

export default RepoStructure
