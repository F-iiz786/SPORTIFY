/**
 * Mock sports events data for fallback when API is unavailable
 * These are realistic sports events that can be displayed
 */

const mockEvents = {
  'football-soccer': [
    {
      id: 'mock-football-1',
      name: 'Premier League Final 2024',
      date: 'June 15, 2024',
      time: '19:30',
      venue: 'Wembley Stadium',
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    },
    {
      id: 'mock-football-2',
      name: 'Champions League Semi-Final',
      date: 'May 28, 2024',
      time: '21:00',
      venue: 'Signal Iduna Park',
      city: 'Dortmund',
      state: 'Germany',
      image: 'https://images.unsplash.com/photo-1575361204480-cade98164682?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    },
    {
      id: 'mock-football-3',
      name: 'UEFA Champions League Final 2024',
      date: 'May 25, 2024',
      time: '20:00',
      venue: 'Stadium of Light',
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ],
  'basketball': [
    {
      id: 'mock-basketball-1',
      name: 'NBA Playoffs 2024',
      date: 'May 30, 2024',
      time: '20:00',
      venue: 'Madison Square Garden',
      city: 'New York',
      state: 'NY',
      image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    },
    {
      id: 'mock-basketball-2',
      name: 'NBA All-Star Game',
      date: 'June 10, 2024',
      time: '19:30',
      venue: 'Crypto.com Arena',
      city: 'Los Angeles',
      state: 'CA',
      image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ],
  'cricket': [
    {
      id: 'mock-cricket-1',
      name: 'ICC World Cup 2024',
      date: 'July 20, 2024',
      time: '14:00',
      venue: "Lord's Cricket Ground",
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    },
    {
      id: 'mock-cricket-2',
      name: 'Test Match Series',
      date: 'August 5, 2024',
      time: '10:00',
      venue: 'Old Trafford',
      city: 'Manchester',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1535131749006-b7f58c99034b?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ],
  'tennis': [
    {
      id: 'mock-tennis-1',
      name: 'Wimbledon Championships 2024',
      date: 'July 1, 2024',
      time: '13:00',
      venue: 'All England Club',
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1622163642992-6b9f378a7591?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ],
  'baseball-softball': [
    {
      id: 'mock-baseball-1',
      name: 'MLB World Series 2024',
      date: 'October 25, 2024',
      time: '19:00',
      venue: 'Yankee Stadium',
      city: 'New York',
      state: 'NY',
      image: 'https://images.unsplash.com/photo-1566577739112-5180d4bf9390?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ],
  'volleyball': [
    {
      id: 'mock-volleyball-1',
      name: 'FIVB World Championship 2024',
      date: 'September 15, 2024',
      time: '18:00',
      venue: 'Earls Court',
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=800&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com'
    }
  ]
}

/**
 * Get mock events for a category
 */
const getMockEvents = (categorySlug) => {
  return mockEvents[categorySlug] || []
}

/**
 * Get featured events (mix of popular sports)
 */
const getFeaturedEvents = () => {
  return [
    {
      id: 'featured-1',
      name: 'UEFA Champions League Final 2024',
      date: 'May 25, 2024',
      time: '20:00',
      venue: 'Stadium of Light',
      city: 'London',
      state: 'England',
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1200&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com',
      category: 'Football'
    },
    {
      id: 'featured-2',
      name: 'NBA Finals 2024',
      date: 'June 5, 2024',
      time: '20:30',
      venue: 'TD Garden',
      city: 'Boston',
      state: 'MA',
      image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=1200&auto=format&fit=crop&q=60',
      bookingUrl: 'https://www.ticketmaster.com',
      category: 'Basketball'
    }
  ]
}

/**
 * Get all upcoming events (mixed categories)
 */
const getAllUpcomingEvents = () => {
  const allEvents = []
  Object.values(mockEvents).forEach(categoryEvents => {
    allEvents.push(...categoryEvents)
  })
  // Sort by date
  return allEvents.sort((a, b) => new Date(a.date) - new Date(b.date)).slice(0, 12)
}

module.exports = {
  getMockEvents,
  getFeaturedEvents,
  getAllUpcomingEvents,
  mockEvents
}

