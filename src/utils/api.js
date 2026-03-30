const GITHUB_API_BASE = 'https://api.github.com'

export async function fetchGitHubUser(username) {
  const response = await fetch(`${GITHUB_API_BASE}/users/${username}`)
  
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('User not found')
    }
    if (response.status === 403) {
      throw new Error('API rate limit exceeded. Please try again later.')
    }
    throw new Error('Failed to fetch user data')
  }
  
  return response.json()
}

export async function fetchUserRepositories(username) {
  const repos = []
  let page = 1
  let hasMore = true
  
  while (hasMore) {
    const response = await fetch(
      `${GITHUB_API_BASE}/users/${username}/repos?per_page=100&page=${page}&sort=created`
    )
    
    if (!response.ok) {
      throw new Error('Failed to fetch repositories')
    }
    
    const data = await response.json()
    
    if (data.length === 0) {
      hasMore = false
    } else {
      repos.push(...data)
      page++
      
      if (data.length < 100) {
        hasMore = false
      }
    }
  }
  
  return repos
}

export async function fetchUserEvents(username) {
  const events = []
  let page = 1
  let hasMore = true
  
  while (hasMore) {
    const response = await fetch(
      `${GITHUB_API_BASE}/users/${username}/events?per_page=100&page=${page}`
    )
    
    if (!response.ok) {
      throw new Error('Failed to fetch events')
    }
    
    const data = await response.json()
    
    if (data.length === 0) {
      hasMore = false
    } else {
      events.push(...data)
      page++
      
      if (data.length < 100) {
        hasMore = false
      }
    }
  }
  
  return events
}

export function extractCommitsFromEvents(events) {
  const commits = []
  
  events.forEach(event => {
    if (event.type === 'PushEvent') {
      event.payload.commits.forEach(commit => {
        commits.push({
          sha: commit.sha,
          message: commit.message,
          date: event.created_at,
          repo: event.repo.name,
          url: `https://github.com/${event.repo.name}/commit/${commit.sha}`
        })
      })
    }
  })
  
  return commits.sort((a, b) => new Date(a.date) - new Date(b.date))
}

export async function fetchAllGitHubData(username) {
  const [user, repos, events] = await Promise.all([
    fetchGitHubUser(username),
    fetchUserRepositories(username),
    fetchUserEvents(username)
  ])
  
  const commits = extractCommitsFromEvents(events)
  
  return {
    user,
    repositories: repos,
    commits
  }
}
