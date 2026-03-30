import { useFrame } from '@react-three/fiber'
import useStore from '../store/useStore'

function TimeController() {
  const { 
    timelinePosition, 
    setTimelinePosition,
    timelineDuration,
    isPlaying,
    playbackSpeed
  } = useStore()
  
  useFrame((state, delta) => {
    if (isPlaying) {
      const newPosition = timelinePosition + delta * 10 * playbackSpeed
      
      if (newPosition >= timelineDuration) {
        setTimelinePosition(0)
      } else {
        setTimelinePosition(newPosition)
      }
    }
  })
  
  return null
}

export default TimeController
