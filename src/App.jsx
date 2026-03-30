import { Canvas } from '@react-three/fiber'
import { Suspense, useState, useCallback, useEffect } from 'react'
import Scene from './components/Scene'
import UI from './components/UI'
import { fetchAllGitHubData } from './utils/api'
import useStore from './store/useStore'

function App() {
  const [inputUsername, setInputUsername] = useState('')
  const {
    username,
    userData,
    repositories,
    commits,
    loading,
    error,
    setUsername,
    setUserData,
    setRepositories,
    setCommits,
    setLoading,
    setError,
    timelineDuration,
    setTimelineDuration,
    getTimelineBounds
  } = useStore()

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault()
    
    if (!inputUsername.trim()) return
    
    setLoading(true)
    setError(null)
    setUsername(inputUsername.trim())
    
    try {
      const data = await fetchAllGitHubData(inputUsername.trim())
      
      setUserData(data.user)
      setRepositories(data.repositories)
      setCommits(data.commits)
      
      const { minDate, maxDate } = useStore.getState().getTimelineBounds()
      const diffYears = (maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
      setTimelineDuration(Math.max(diffYears * 100, 100))
      
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [inputUsername, setLoading, setError, setUsername, setUserData, setRepositories, setCommits, setTimelineDuration])

  return (
    <div className="app-container">
      <div className="canvas-container">
        <Canvas
          camera={{ position: [0, 2, 10], fov: 75 }}
          gl={{ antialias: true, alpha: false }}
          dpr={[1, 2]}
        >
          <color attach="background" args={['#050510']} />
          <fog attach="fog" args={['#050510', 10, 150]} />
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </Canvas>
      </div>
      
      <UI 
        inputUsername={inputUsername}
        setInputUsername={setInputUsername}
        onSubmit={handleSubmit}
      />
    </div>
  )
}

export default App
