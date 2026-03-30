import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import useStore from '../store/useStore'

function CameraController() {
  const { camera } = useThree()
  const controlsRef = useRef()
  const keysRef = useRef({})
  
  const { 
    timelinePosition, 
    isPlaying, 
    playbackSpeed,
    cinematicMode,
    timelineDuration
  } = useStore()
  
  const targetPosition = useRef(new THREE.Vector3(0, 2, 10))
  const currentPosition = useRef(new THREE.Vector3(0, 2, 10))
  
  useEffect(() => {
    const handleKeyDown = (e) => {
      keysRef.current[e.code] = true
    }
    
    const handleKeyUp = (e) => {
      keysRef.current[e.code] = false
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])
  
  useFrame((state, delta) => {
    const speed = 15 * delta
    
    if (!cinematicMode) {
      if (keysRef.current['KeyW']) {
        currentPosition.current.z -= speed
      }
      if (keysRef.current['KeyS']) {
        currentPosition.current.z += speed
      }
      if (keysRef.current['KeyA']) {
        currentPosition.current.x -= speed
      }
      if (keysRef.current['KeyD']) {
        currentPosition.current.x += speed
      }
      if (keysRef.current['Space']) {
        currentPosition.current.y += speed
      }
      if (keysRef.current['ShiftLeft']) {
        currentPosition.current.y -= speed
      }
    }
    
    if (isPlaying && !cinematicMode) {
      currentPosition.current.z -= delta * 10 * playbackSpeed
    }
    
    if (cinematicMode) {
      const time = state.clock.elapsedTime
      const t = (time * 0.05) % 1
      const zPos = -t * timelineDuration
      
      currentPosition.current.z = zPos
      currentPosition.current.x = Math.sin(time * 0.3) * 5
      currentPosition.current.y = 2 + Math.sin(time * 0.5) * 1
    }
    
    currentPosition.current.z = THREE.MathUtils.clamp(
      currentPosition.current.z,
      -timelineDuration - 20,
      20
    )
    
    camera.position.lerp(currentPosition.current, 0.1)
    
    const lookAtZ = currentPosition.current.z - 20
    const lookAtTarget = new THREE.Vector3(0, 0, lookAtZ)
    camera.lookAt(lookAtTarget)
  })
  
  return (
    <PointerLockControls
      ref={controlsRef}
      args={[camera, document.body]}
    />
  )
}

export default CameraController
