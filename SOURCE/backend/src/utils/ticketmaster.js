const axios = require('axios')
const env = require('../config/env')
const { getMockEvents } = require('./mockEvents')

// Category mapping from SPORTIFY slugs to Ticketmaster classification names
const ticketmasterCategoryMap = {
  'football-soccer': 'Soccer',
  'basketball': 'Basketball',
  'baseball-softball': 'Baseball',
  'volleyball': 'Volleyball',
  'american-football': 'Football',
  'hockey': 'Hockey',
  'tennis': 'Tennis',
  'golf': 'Golf',
  'swimming': 'Swimming',
  'running': 'Running',
  'cycling': 'Cycling',
  'fitness-training': 'Sports',
  'outdoor-adventure': 'Sports',
  'winter-sports': 'Ice Hockey',
  'skateboarding': 'Skateboarding',
  'motorsports': 'Motorsports',
  'esports-gaming': 'eSports',
  'mind-sports': 'Chess',
  'combat-sports': 'Martial Arts',
  'water-sports': 'Water Sports'
}

// In-memory cache with TTL (10-15 minutes)
const cache = new Map()
const CACHE_TTL = 12 * 60 * 1000 // 12 minutes in milliseconds

/**
 * Get cached data or fetch from API
 */
const getCachedOrFetch = async (cacheKey, fetchFn) => {
  const cached = cache.get(cacheKey)
  const now = Date.now()
  
  if (cached && (now - cached.timestamp) < CACHE_TTL) {
    return cached.data
  }
  
  const data = await fetchFn()
  cache.set(cacheKey, {
    data,
    timestamp: now
  })
  
  return data
}

/**
 * Normalize Ticketmaster event data to SPORTIFY format
 */
const normalizeEvent = (tmEvent) => {
  const eventDate = tmEvent.dates?.start?.dateTime || tmEvent.dates?.start?.localDate
  const eventTime = tmEvent.dates?.start?.dateTime 
    ? new Date(tmEvent.dates.start.dateTime).toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      })
    : null
  
  const venue = tmEvent._embedded?.venues?.[0]
  const images = tmEvent.images || []
  const image = images.find(img => img.ratio === '16_9' && img.width >= 1024) || 
                images.find(img => img.ratio === '16_9') ||
                images[0]
  
  return {
    id: tmEvent.id,
    name: tmEvent.name || 'Untitled Event',
    date: eventDate ? new Date(eventDate).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }) : 'Date TBA',
    time: eventTime || 'Time TBA',
    venue: venue?.name || 'Venue TBA',
    city: venue?.city?.name || 'City TBA',
    state: venue?.state?.stateCode || venue?.state?.name || '',
    image: image?.url || null,
    bookingUrl: tmEvent.url || `https://www.ticketmaster.com/event/${tmEvent.id}`
  }
}

/**
 * Fetch events from Ticketmaster Discovery API
 */
const fetchTicketmasterEvents = async (categorySlug) => {
  const classificationName = ticketmasterCategoryMap[categorySlug]
  
  if (!classificationName) {
    throw new Error(`Invalid category: ${categorySlug}`)
  }
  
  const apiKey = env.ticketmaster.apiKey
  
  if (!apiKey) {
    throw new Error('Ticketmaster API key is not configured')
  }
  
  console.log('Fetching Ticketmaster events for:', classificationName)
  
  const url = 'https://app.ticketmaster.com/discovery/v2/events.json'
  
  // Build base query parameters
  const baseParams = {
    apikey: apiKey,
    size: 20,
    sort: 'date,asc',
    startDateTime: new Date().toISOString() // Only future events
  }
  
  // Try classificationName first, fallback to keyword if it fails
  let params = { ...baseParams, classificationName: classificationName }
  
  try {
    let response = await axios.get(url, {
      params,
      timeout: 15000 // 15 second timeout
    })
    
    // Check if we got events
    if (!response.data || !response.data._embedded || !response.data._embedded.events) {
      console.log('No events found with classificationName, trying keyword search...')
      // Fallback to keyword search
      params = { ...baseParams, keyword: classificationName }
      response = await axios.get(url, {
        params,
        timeout: 15000
      })
    }
    
    if (!response.data || !response.data._embedded || !response.data._embedded.events) {
      console.log('No events found in response')
      return []
    }
    
    const events = response.data._embedded.events
    console.log(`Found ${events.length} events for ${classificationName}`)
    return events.map(normalizeEvent)
  } catch (error) {
    // If classificationName fails with 400, try keyword search as fallback
    if (error.response && error.response.status === 400 && params.classificationName) {
      console.log('classificationName failed, trying keyword search as fallback...')
      try {
        params = { ...baseParams, keyword: classificationName }
        const fallbackResponse = await axios.get(url, {
          params,
          timeout: 15000
        })
        
        if (fallbackResponse.data && fallbackResponse.data._embedded && fallbackResponse.data._embedded.events) {
          const events = fallbackResponse.data._embedded.events
          console.log(`Found ${events.length} events using keyword search for ${classificationName}`)
          return events.map(normalizeEvent)
        }
      } catch (fallbackError) {
        console.error('Fallback keyword search also failed:', fallbackError.message)
        // Use mock data as final fallback
        console.log('Using mock events data as fallback...')
        const mockEvents = getMockEvents(categorySlug)
        if (mockEvents.length > 0) {
          console.log(`Returning ${mockEvents.length} mock events for ${categorySlug}`)
          return mockEvents
        }
      }
    }
    
    // If all API calls fail, use mock data
    if (error.response && (error.response.status === 400 || error.response.status === 500)) {
      console.log('API failed, using mock events data...')
      const mockEvents = getMockEvents(categorySlug)
      if (mockEvents.length > 0) {
        console.log(`Returning ${mockEvents.length} mock events for ${categorySlug}`)
        return mockEvents
      }
    }
    
    console.error('Ticketmaster API Error:', error.message)
    if (error.response) {
      console.error('Response status:', error.response.status)
      console.error('Response data:', JSON.stringify(error.response.data, null, 2))
      console.error('Request URL:', url)
      console.error('Request params:', {
        apikey: apiKey ? `${apiKey.substring(0, 10)}...` : 'MISSING',
        classificationName: params.classificationName || params.keyword,
        size: 20,
        sort: 'date,asc'
      })
      
      // Provide more specific error messages
      if (error.response.status === 401) {
        throw new Error('Ticketmaster API authentication failed. Please check your API key.')
      } else if (error.response.status === 400) {
        // 400 usually means invalid parameters
        const errorMsg = error.response.data?.fault?.faultstring || error.response.data?.message || 'Invalid request parameters'
        throw new Error(`Ticketmaster API request error: ${errorMsg}`)
      } else if (error.response.status === 403) {
        throw new Error('Ticketmaster API access forbidden. API key may be invalid or expired.')
      } else if (error.response.status === 429) {
        throw new Error('Ticketmaster API rate limit exceeded. Please try again later.')
      }
    }
    throw new Error(`Failed to fetch events from Ticketmaster: ${error.message}`)
  }
}

/**
 * Get events for a category (with caching)
 */
const getEventsByCategory = async (categorySlug) => {
  const cacheKey = `events:${categorySlug}`
  
  return getCachedOrFetch(cacheKey, async () => {
    return await fetchTicketmasterEvents(categorySlug)
  })
}

/**
 * Validate category slug
 */
const isValidCategory = (categorySlug) => {
  return categorySlug in ticketmasterCategoryMap
}

/**
 * Get all available category slugs
 */
const getAvailableCategories = () => {
  return Object.keys(ticketmasterCategoryMap)
}

module.exports = {
  getEventsByCategory,
  isValidCategory,
  getAvailableCategories,
  ticketmasterCategoryMap
}

