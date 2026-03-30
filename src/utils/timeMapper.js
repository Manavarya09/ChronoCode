export function mapDateToPosition(date, minDate, maxDate, totalDistance = 1000) {
  const totalTime = maxDate.getTime() - minDate.getTime()
  const dateTime = new Date(date).getTime()
  const ratio = (dateTime - minDate.getTime()) / totalTime
  return ratio * totalDistance
}

export function mapPositionToDate(position, minDate, maxDate, totalDistance = 1000) {
  const ratio = position / totalDistance
  const totalTime = maxDate.getTime() - minDate.getTime()
  const dateTime = minDate.getTime() + ratio * totalTime
  return new Date(dateTime)
}

export function getTimelineSegments(minDate, maxDate) {
  const segments = []
  const current = new Date(minDate)
  current.setMonth(0, 1)
  current.setHours(0, 0, 0, 0)
  
  while (current <= maxDate) {
    segments.push({
      year: current.getFullYear(),
      month: current.getMonth(),
      label: current.getFullYear().toString(),
      position: mapDateToPosition(current, minDate, maxDate)
    })
    current.setFullYear(current.getFullYear() + 1)
  }
  
  return segments
}

export function calculateActivityIntensity(dates, windowSize = 30) {
  const intensityMap = {}
  const sortedDates = [...dates].sort((a, b) => new Date(a) - new Date(b))
  
  sortedDates.forEach(date => {
    const dateObj = new Date(date)
    const key = dateObj.toISOString().split('T')[0]
    
    let count = 0
    const windowStart = new Date(dateObj)
    windowStart.setDate(windowStart.getDate() - windowSize)
    
    sortedDates.forEach(d => {
      const compareDate = new Date(d)
      if (compareDate >= windowStart && compareDate <= dateObj) {
        count++
      }
    })
    
    intensityMap[key] = count
  })
  
  return intensityMap
}

export function formatDate(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

export function formatDateShort(dateString) {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit'
  })
}
