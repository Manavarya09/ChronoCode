import { create } from 'zustand'

const useStore = create((set, get) => ({
  username: '',
  userData: null,
  repositories: [],
  commits: [],
  loading: false,
  error: null,
  
  timelinePosition: 0,
  timelineDuration: 100,
  isPlaying: true,
  playbackSpeed: 1,
  
  selectedRepo: null,
  hoveredRepo: null,
  
  showInsights: true,
  cinematicMode: false,

  setUsername: (username) => set({ username }),
  
  setUserData: (userData) => set({ userData }),
  
  setRepositories: (repositories) => set({ repositories }),
  
  setCommits: (commits) => set({ commits }),
  
  setLoading: (loading) => set({ loading }),
  
  setError: (error) => set({ error }),
  
  setTimelinePosition: (timelinePosition) => set({ timelinePosition }),
  
  setTimelineDuration: (timelineDuration) => set({ timelineDuration }),
  
  togglePlay: () => set((state) => ({ isPlaying: !state.isPlaying })),
  
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  
  setSelectedRepo: (selectedRepo) => set({ selectedRepo }),
  
  setHoveredRepo: (hoveredRepo) => set({ hoveredRepo }),
  
  toggleInsights: () => set((state) => ({ showInsights: !state.showInsights })),
  
  toggleCinematicMode: () => set((state) => ({ cinematicMode: !state.cinematicMode, isPlaying: state.cinematicMode ? true : false })),
  
  getLanguageColor: (language) => {
    const colors = {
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
      Rust: '#dea584',
    }
    return colors[language] || '#808080'
  },

  getTimelineBounds: () => {
    const { repositories, commits } = get()
    let minDate = new Date()
    let maxDate = new Date(0)
    
    repositories.forEach(repo => {
      const created = new Date(repo.created_at)
      if (created < minDate) minDate = created
      if (created > maxDate) maxDate = created
    })
    
    commits.forEach(commit => {
      const date = new Date(commit.date)
      if (date < minDate) minDate = date
      if (date > maxDate) maxDate = date
    })
    
    return { minDate, maxDate }
  },

  getInsights: () => {
    const { repositories, commits, getLanguageColor } = get()
    
    if (!repositories.length) return null
    
    const totalStars = repositories.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0)
    const totalForks = repositories.reduce((sum, repo) => sum + (repo.forks_count || 0), 0)
    
    const languageCounts = {}
    repositories.forEach(repo => {
      if (repo.language) {
        languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1
      }
    })
    
    const topLanguages = Object.entries(languageCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([lang, count]) => ({ language: lang, count, color: getLanguageColor(lang) }))
    
    const commitsByMonth = {}
    commits.forEach(commit => {
      const date = new Date(commit.date)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      commitsByMonth[key] = (commitsByMonth[key] || 0) + 1
    })
    
    const peakMonth = Object.entries(commitsByMonth)
      .sort((a, b) => b[1] - a[1])[0]
    
    const mostStarred = [...repositories].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))[0]
    
    return {
      totalRepos: repositories.length,
      totalStars,
      totalForks,
      totalCommits: commits.length,
      topLanguages,
      peakMonth: peakMonth ? `${peakMonth[0]} (${peakMonth[1]} commits)` : 'N/A',
      mostStarred: mostStarred ? mostStarred.name : 'N/A',
    }
  }
}))

export default useStore
