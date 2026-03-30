import { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import Corridor from './Corridor'
import RepoStructure from './RepoStructure'
import CommitParticles from './CommitParticles'
import CameraController from './CameraController'
import TimeController from './TimeController'
import useStore from '../store/useStore'
import { mapDateToPosition } from '../utils/timeMapper'

function Scene() {
  const { repositories, commits, timelineDuration } = useStore()
  const groupRef = useRef()
  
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

  return (
    <>
      <ambientLight intensity={0.1} />
      <pointLight position={[0, 10, 10]} intensity={0.5} color="#00f5ff" />
      <pointLight position={[0, -5, -20]} intensity={0.3} color="#ff00ff" />
      
      <CameraController />
      <TimeController />
      
      <group ref={groupRef}>
        <Corridor length={timelineDuration} />
        
        {repoStructures.map((repo, index) => (
          <RepoStructure
            key={repo.id || index}
            repo={repo}
            index={index}
          />
        ))}
        
        <CommitParticles commits={commitParticles} />
      </group>
      
      <EffectComposer>
        <Bloom
          intensity={1.5}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          radius={0.8}
        />
        <Vignette darkness={0.5} offset={0.3} />
      </EffectComposer>
    </>
  )
}

export default Scene
