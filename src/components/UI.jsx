import { useState, useEffect } from 'react'
import useStore from '../store/useStore'
import { formatDate } from '../utils/timeMapper'

function UI({ inputUsername, setInputUsername, onSubmit }) {
  const {
    username,
    userData,
    repositories,
    loading,
    error,
    timelinePosition,
    timelineDuration,
    isPlaying,
    playbackSpeed,
    selectedRepo,
    setSelectedRepo,
    togglePlay,
    setPlaybackSpeed,
    toggleCinematicMode,
    cinematicMode,
    getInsights,
    showInsights,
    toggleInsights
  } = useStore()
  
  const [showInput, setShowInput] = useState(true)
  
  useEffect(() => {
    if (username && !loading) {
      setShowInput(false)
    }
  }, [username, loading])
  
  const handleBackToInput = () => {
    setShowInput(true)
    useStore.getState().setSelectedRepo(null)
  }
  
  const getCurrentYear = () => {
    const { minDate, maxDate } = useStore.getState().getTimelineBounds()
    if (!minDate || !maxDate) return '2020'
    
    const ratio = timelinePosition / timelineDuration
    const totalTime = maxDate.getTime() - minDate.getTime()
    const currentTime = minDate.getTime() + ratio * totalTime
    return Math.floor(new Date(currentTime).getFullYear())
  }
  
  const insights = getInsights()
  
  const handleTimeScrub = (e) => {
    const value = parseFloat(e.target.value)
    useStore.getState().setTimelinePosition(value)
  }
  
  if (showInput) {
    return (
      <div className="ui-overlay">
        <form onSubmit={onSubmit} className="username-input">
          <h1>CHRONOCODE</h1>
          <p className="subtitle">Navigate Your GitHub Journey in 3D</p>
          
          {loading ? (
            <div className="loading-spinner" />
          ) : (
            <>
              <div className="input-group">
                <input
                  type="text"
                  value={inputUsername}
                  onChange={(e) => setInputUsername(e.target.value)}
                  placeholder="Enter GitHub username"
                  autoFocus
                />
                <button type="submit">Explore</button>
              </div>
              
              {error && (
                <div className="error-message">{error}</div>
              )}
            </>
          )}
        </form>
      </div>
    )
  }
  
  return (
    <div className="ui-overlay">
      <div className="hud-top">
        <div className="logo">CHRONOCODE</div>
        
        {userData && (
          <div className="user-info">
            <img src={userData.avatar_url} alt={userData.login} />
            <span className="username">{userData.login}</span>
            <button 
              onClick={handleBackToInput}
              style={{
                marginLeft: '10px',
                padding: '5px 10px',
                background: 'transparent',
                border: '1px solid #00f5ff',
                borderRadius: '4px',
                color: '#00f5ff',
                cursor: 'pointer',
                fontFamily: 'Rajdhani',
                fontSize: '0.8rem'
              }}
            >
              New User
            </button>
          </div>
        )}
      </div>
      
      <div className="time-scrubber">
        <div className="current-time">{Math.floor(2020 + (timelinePosition / timelineDuration) * 10)}</div>
        
        <input
          type="range"
          min="0"
          max={timelineDuration}
          value={timelinePosition}
          onChange={handleTimeScrub}
        />
        
        <div className="time-controls">
          <button onClick={togglePlay}>
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          
          <button 
            onClick={() => setPlaybackSpeed(playbackSpeed === 1 ? 2 : 1)}
            className={playbackSpeed === 2 ? 'active' : ''}
          >
            {playbackSpeed === 1 ? '1x' : '2x'}
          </button>
          
          <button 
            onClick={toggleCinematicMode}
            className={cinematicMode ? 'active' : ''}
          >
            Cinematic
          </button>
          
          <button onClick={toggleInsights}>
            {showInsights ? 'Hide Insights' : 'Show Insights'}
          </button>
        </div>
      </div>
      
      {selectedRepo && (
        <div className="info-panel">
          <button className="close-panel" onClick={() => setSelectedRepo(null)}>
            X
          </button>
          
          <h2>{selectedRepo.name}</h2>
          
          <div className="repo-stats">
            <div className="stat">
              <span className="stat-label">Stars</span>
              <span className="stat-value stars">{selectedRepo.stargazers_count || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Forks</span>
              <span className="stat-value">{selectedRepo.forks_count || 0}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Language</span>
              <span className="stat-value language">{selectedRepo.language || 'N/A'}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Created</span>
              <span className="stat-value">{formatDate(selectedRepo.created_at)}</span>
            </div>
          </div>
          
          {selectedRepo.description && (
            <p className="description">{selectedRepo.description}</p>
          )}
          
          <a 
            href={selectedRepo.html_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="repo-link"
          >
            View on GitHub
          </a>
        </div>
      )}
      
      {showInsights && insights && (
        <div className="insights-panel">
          <h3>AI Insights</h3>
          
          <div className="insight-item">
            <div className="insight-label">Total Repositories</div>
            <div className="insight-value">{insights.totalRepos}</div>
          </div>
          
          <div className="insight-item">
            <div className="insight-label">Total Stars</div>
            <div className="insight-value">{insights.totalStars}</div>
          </div>
          
          <div className="insight-item">
            <div className="insight-label">Total Commits</div>
            <div className="insight-value">{insights.totalCommits}</div>
          </div>
          
          <div className="insight-item">
            <div className="insight-label">Peak Activity</div>
            <div className="insight-value">{insights.peakMonth}</div>
          </div>
          
          <div className="insight-item">
            <div className="insight-label">Most Starred</div>
            <div className="insight-value">{insights.mostStarred}</div>
          </div>
          
          <div className="insight-item">
            <div className="insight-label">Top Languages</div>
            <div className="languages-list">
              {insights.topLanguages.map((lang, i) => (
                <span 
                  key={i} 
                  className="language-tag"
                  style={{ borderColor: lang.color, color: lang.color }}
                >
                  {lang.language}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      
      <div className="controls-hint">
        <h4>Controls</h4>
        <p>
          <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> Move<br />
          <kbd>Space</kbd> Up <kbd>Shift</kbd> Down<br />
          Click structures for details
        </p>
      </div>
    </div>
  )
}

export default UI
