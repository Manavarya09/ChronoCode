import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import useStore from '../store/useStore'

function CameraController() {
  const { camera } = useThree()
  const controlsRef = useRef()
  const keysRef = useRef({})
  const mouseRef = useRef({ x: 0, y: 0 })
  const smoothMouseRef = useRef({ x: 0, y: 0 })
  
  const { 
    timelinePosition, 
    isPlaying, 
    playbackSpeed,
    cinematicMode,
    timelineDuration
  } = useStore()
  
  const currentPosition = useRef(new THREE.Vector3(0, 2, 10))
  const currentLookAt = useRef(new THREE.Vector3(0, 0, -10))
  const velocityRef = useRef(new THREE.Vector3())
  const rotationRef = useRef({ x: 0, y: 0 })
  
  useEffect(() => {
    const handleKeyDown = (e) => {
      keysRef.current[e.code] = true
    }
    
    const handleKeyUp = (e) => {
      keysRef.current[e.code] = false
    }
    
    const handleMouseMove = (e) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('mousemove', handleMouseMove)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('mousemove', handleMouseMove)
    }
  }, [])
  
  useFrame((state, delta) => {
    const baseSpeed = 20
    const acceleration = 50
    const friction = 0.92
    const maxSpeed = 30
    
    // Smooth mouse movement
    smoothMouseRef.current.x += (mouseRef.current.x - smoothMouseRef.current.x) * 0.05
    smoothMouseRef.current.y += (mouseRef.current.y - smoothMouseRef.current.y) * 0.05
    
    // Calculate movement direction
    const moveDirection = new THREE.Vector3()
    
    if (!cinematicMode) {
      if (keysRef.current['KeyW']) moveDirection.z -= 1
      if (keysRef.current['KeyS']) moveDirection.z += 1
      if (keysRef.current['KeyA']) moveDirection.x -= 1
      if (keysRef.current['KeyD']) moveDirection.x += 1
      if (keysRef.current['Space']) moveDirection.y += 1
      if (keysRef.current['ShiftLeft']) moveDirection.y -= 1
      if (keysRef.current['KeyQ']) rotationRef.current.y += delta * 2
      if (keysRef.current['KeyE']) rotationRef.current.y -= delta * 2
      
      // Apply acceleration
      if (moveDirection.length() > 0) {
        moveDirection.normalize()
        velocityRef.current.add(moveDirection.multiplyScalar(acceleration * delta))
      }
      
      // Apply friction
      velocityRef.current.multiplyScalar(friction)
      
      // Clamp velocity
      if (velocityRef.current.length() > maxSpeed) {
        velocityRef.current.normalize().multiplyScalar(maxSpeed)
      }
      
      // Apply velocity
      currentPosition.current.add(velocityRef.current.clone().multiplyScalar(delta))
      
      // Auto forward movement
      if (isPlaying) {
        currentPosition.current.z -= delta * 12 * playbackSpeed
      }
    }
    
    // Cinematic mode
    if (cinematicMode) {
      const time = state.clock.elapsedTime
      const t = (time * 0.04) % 1
      const zPos = -t * timelineDuration
      
      // Smooth cinematic path
      currentPosition.current.z = THREE.MathUtils.lerp(
        currentPosition.current.z,
        zPos,
        0.02
      )
      
      // Sinusoidal camera movement
      const cinematicX = Math.sin(time * 0.25) * 6 + Math.sin(time * 0.1) * 3
      const cinematicY = 3 + Math.sin(time * 0.4) * 1.5 + Math.cos(time * 0.15) * 1
      
      currentPosition.current.x = THREE.MathUtils.lerp(
        currentPosition.current.x,
        cinematicX,
        0.02
      )
      currentPosition.current.y = THREE.MathUtils.lerp(
        currentPosition.current.y,
        cinematicY,
        0.02
      )
    }
    
    // Clamp position
    currentPosition.current.z = THREE.MathUtils.clamp(
      currentPosition.current.z,
      -timelineDuration - 30,
      20
    )
    
    currentPosition.current.x = THREE.MathUtils.clamp(
      currentPosition.current.x,
      -15,
      15
    )
    
    currentPosition.current.y = THREE.MathUtils.clamp(
      currentPosition.current.y,
      -5,
      15
    )
    
    // Calculate look at target with mouse influence
    const lookAtOffset = new THREE.Vector3(
      smoothMouseRef.current.x * 5,
      -smoothMouseRef.current.y * 3,
      -20
    )
    
    const targetLookAt = currentPosition.current.clone().add(lookAtOffset)
    
    // Smooth look at
    currentLookAt.current.lerp(targetLookAt, 0.08)
    
    // Apply camera rotation
    camera.position.copy(currentPosition.current)
    camera.lookAt(currentLookAt.current)
    
    // Add subtle camera shake in cinematic mode
    if (cinematicMode) {
      const shake = 0.02
      camera.position.x += (Math.random() - 0.5) * shake
      camera.position.y += (Math.random() - 0.5) * shake
    }
    
    // Store timeline position based on camera
    const newTimelinePos = -currentPosition.current.z
    if (newTimelinePos > 0 && newTimelinePos < timelineDuration) {
      useStore.getState().setTimelinePosition(newTimelinePos)
    }
  })
  
  return null
}

export default CameraController
