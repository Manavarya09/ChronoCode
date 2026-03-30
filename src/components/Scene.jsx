import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { 
  EffectComposer, 
  Bloom, 
  Vignette,
  ChromaticAberration,
  DepthOfField,
  Noise,
  Scanline,
  Grid
} from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import Corridor from './Corridor'
import RepoStructure from './RepoStructure'
import CommitParticles from './CommitParticles'
import StarField from './StarField'
import VolumetricLights from './VolumetricLights'
import CameraController from './CameraController'
import TimeController from './TimeController'
import useStore from '../store/useStore'
import { mapDateToPosition } from '../utils/timeMapper'

function Scene() {
  const { repositories, commits, timelineDuration } = useStore()
  const groupRef = useRef()
  const { camera } = useThree()
  
  const { minDate, maxDate } = useMemo(() => {
    if (!repositories.length && !commits.length) {
      return {
        minDate: new Date('2020-01-01'),
        maxDate: new Date()
      }
    }
    
    let min = new Date()
    let max = new Date(0)
    
    repositories.forEach(repo => {
      const created = new Date(repo.created_at)
      if (created < min) min = created
      if (created > max) max = created
    })
    
    commits.forEach(commit => {
      const date = new Date(commit.date)
      if (date < min) min = date
      if (date > max) max = date
    })
    
    min.setMonth(0, 1)
    max.setMonth(11, 31)
    
    return { minDate: min, maxDate: max }
  }, [repositories, commits])

  const repoStructures = useMemo(() => {
    if (!repositories.length) return []
    
    return repositories.map((repo, index) => {
      const position = mapDateToPosition(
        repo.created_at,
        minDate,
        maxDate,
        timelineDuration
      )
      
      const angle = (index * 0.5) % (Math.PI * 2)
      const radius = 8 + Math.sin(index * 0.3) * 3
      
      return {
        ...repo,
        position: [
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 2,
          -position
        ],
        rotation: [0, angle, 0]
      }
    })
  }, [repositories, minDate, maxDate, timelineDuration])

  const commitParticles = useMemo(() => {
    if (!commits.length) return []
    
    return commits.map((commit, index) => {
      const position = mapDateToPosition(
        commit.date,
        minDate,
        maxDate,
        timelineDuration
      )
      
      const angle = Math.random() * Math.PI * 2
      const radius = 3 + Math.random() * 5
      
      return {
        ...commit,
        position: [
          Math.cos(angle) * radius,
          (Math.random() - 0.5) * 4,
          -position
        ],
        intensity: 0.3 + Math.random() * 0.7
      }
    })
  }, [commits, minDate, maxDate, timelineDuration])
  
  const chromaticOffset = useMemo(() => new THREE.Vector2(0.002, 0.002), [])

  return (
    <>
      {/* Atmospheric fog */}
      <fog attach="fog" args={['#050510', 10, 120]} />
      
      {/* Ambient and dramatic lighting */}
      <ambientLight intensity={0.05} color="#1a1a2e" />
      <directionalLight 
        position={[0, 20, 10]} 
        intensity={0.3} 
        color="#00f5ff"
        castShadow
      />
      <pointLight position={[0, 10, 10]} intensity={1} color="#00f5ff" distance={50} decay={2} />
      <pointLight position={[0, -5, -20]} intensity={0.8} color="#ff00ff" distance={40} decay={2} />
      <pointLight position={[10, 5, -40]} intensity={0.5} color="#0066ff" distance={30} decay={2} />
      <pointLight position={[-10, -5, -60]} intensity={0.5} color="#8b5cf6" distance={30} decay={2} />
      
      {/* Hemisphere light for natural feel */}
      <hemisphereLight 
        skyColor="#0a0a1a" 
        groundColor="#1a0a2e" 
        intensity={0.2} 
      />
      
      <CameraController />
      <TimeController />
      
      {/* Star field background */}
      <StarField count={3000} />
      
      <group ref={groupRef}>
        <Corridor length={timelineDuration} />
        
        {/* Volumetric light beams */}
        <VolumetricLights />
        
        {repoStructures.map((repo, index) => (
          <RepoStructure
            key={repo.id || index}
            repo={repo}
            index={index}
          />
        ))}
        
        <CommitParticles commits={commitParticles} />
      </group>
      
      {/* Advanced Post-processing */}
      <EffectComposer multisampling={0}>
        {/* Cinematic bloom */}
        <Bloom 
          intensity={2.5}
          luminanceThreshold={0.1}
          luminanceSmoothing={0.9}
          radius={0.9}
          mipmapBlur
        />
        
        {/* Chromatic aberration for sci-fi look */}
        <ChromaticAberration
          blendFunction={BlendFunction.NORMAL}
          offset={chromaticOffset}
          radialModulation={true}
          modulationOffset={0.5}
        />
        
        {/* Depth of field for cinematic focus */}
        <DepthOfField
          focusDistance={0}
          focalLength={0.05}
          bokehScale={8}
          height={480}
        />
        
        {/* Film grain for texture */}
        <Noise
          premultiply
          blendFunction={BlendFunction.ADD}
          opacity={0.15}
        />
        
        {/* Subtle scanlines */}
        <Scanline
          blendFunction={BlendFunction.OVERLAY}
          density={1.5}
          opacity={0.05}
        />
        
        {/* Vignette for cinematic framing */}
        <Vignette
          offset={0.3}
          darkness={0.7}
          blendFunction={BlendFunction.NORMAL}
        />
      </EffectComposer>
    </>
  )
}

export default Scene
