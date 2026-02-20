import { useState, useRef, useEffect, useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { 
  FaCheckCircle, 
  FaUser, 
  FaSignOutAlt, 
  FaShare, 
  FaShoppingCart,
  FaBell,
  FaArrowLeft,
  FaCalendarAlt,
  FaClock,
  FaMapMarkerAlt,
  FaSpinner,
  FaExclamationCircle,
  FaTicketAlt,
  FaPlus,
  FaMinus
} from 'react-icons/fa'
import NotificationPanel from './NotificationPanel'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const EventDetailPage = ({
  eventId,
  category = null, // Optional category for API call
  onNavigateBack,
  onNavigateToEventDetail, // Add this prop to navigate to other events
  onNavigateToCart,
  onNavigateToAccountSettings,
  onNavigateToCheckout,
  notificationCount = 0,
  onNotificationClick,
  notifications = [],
  onMarkAllNotificationsAsRead,
  onLogout
}) => {
  const { user } = useAuth()
  const { getCartCount } = useCart()
  const profileDropdownRef = useRef(null)
  const [showProfileDropdown, setShowProfileDropdown] = useState(false)
  const [showNotificationPanel, setShowNotificationPanel] = useState(false)
  
  // Ticket quantities
  const [ticketQuantities, setTicketQuantities] = useState({
    general: 0,
    premium: 0,
    vip: 0
  })

  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [similarEvents, setSimilarEvents] = useState([])
  const [loadingSimilar, setLoadingSimilar] = useState(false)

  // Close dropdown when clicking outside - MUST be before any early returns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false)
      }
    }

    if (showProfileDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showProfileDropdown])

  // Fetch event data from API
  useEffect(() => {
    if (eventId) {
      fetchEvent()
    }
  }, [eventId])

  // Format event data for display (using useMemo to avoid recalculating)
  const formattedEvent = useMemo(() => {
    if (!event) return null;

    // Get day of week from date string
    const getDayOfWeek = (dateString) => {
      const days = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
      const date = new Date(dateString)
      return days[date.getDay()]
    }

    return {
      id: event.id,
      title: event.title,
      date: event.date,
      day: event.day || getDayOfWeek(event.date),
      time: event.time,
      location: event.location,
      fullAddress: event.fullAddress || `${event.location}, United Kingdom`,
      category: event.category,
      imageUrl: event.imageUrl,
      description: event.description || `Join us for ${event.title}! Experience the excitement of ${event.category} at ${event.location}. Don't miss this incredible event featuring top athletes and teams.`,
      organizer: event.organizer || {
        name: `${event.category} Association`,
        verified: true
      },
      schedule: event.schedule || [
        { time: event.time.replace(/\d+/, match => parseInt(match) - 2), event: 'Gates Open' },
        { time: event.time, event: 'Event Start' }
      ],
      tickets: event.tickets || {
        general: { name: 'General Admission', price: Math.round((event.price || 0) * 0.7) },
        premium: { name: 'Premium Seating', price: event.price || 0 },
        vip: { name: 'VIP Experience', price: Math.round((event.price || 0) * 2) }
      }
    }
  }, [event])

  // Initialize Google Map when event is loaded
  useEffect(() => {
    if (!event || !formattedEvent) return;

    let mapInstance = null;
    let retryCount = 0;
    const maxRetries = 50; // 5 seconds max wait time

    // Wait for Google Maps API to load
    const initMap = () => {
      if (!window.google || !window.google.maps) {
        retryCount++;
        if (retryCount < maxRetries) {
          // Retry after a short delay if API not loaded yet
          setTimeout(initMap, 100);
        } else {
          console.error('Google Maps API failed to load after retries');
          const mapElement = document.getElementById('event-map');
          if (mapElement) {
            mapElement.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - API not loaded</div>';
          }
        }
        return;
      }

      const mapElement = document.getElementById('event-map');
      if (!mapElement) {
        retryCount++;
        if (retryCount < maxRetries) {
          // Retry if element not found yet
          setTimeout(initMap, 100);
        }
        return;
      }

      // Clear any existing content
      mapElement.innerHTML = '';

      // Geocode the address to get coordinates
      const geocoder = new window.google.maps.Geocoder();
      const address = formattedEvent.fullAddress || formattedEvent.location;

      if (!address || address === 'TBA' || address.trim() === '') {
        mapElement.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Location TBA</div>';
        return;
      }

      geocoder.geocode({ address: address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location;
          
          try {
            mapInstance = new window.google.maps.Map(mapElement, {
              center: location,
              zoom: 15,
              mapTypeControl: true,
              streetViewControl: true,
              fullscreenControl: true,
              mapTypeId: window.google.maps.MapTypeId.ROADMAP,
            });

            // Add marker
            new window.google.maps.Marker({
              position: location,
              map: mapInstance,
              title: formattedEvent.title,
              animation: window.google.maps.Animation.DROP,
            });
            
            console.log('✅ Google Map initialized successfully');
          } catch (mapError) {
            console.error('Error creating map:', mapError);
            mapElement.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Error initializing</div>';
          }
        } else {
          // Fallback: show a placeholder message
          console.warn('Geocoding failed:', status, address);
          mapElement.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Address not found</div>';
        }
      });
    };

    // Start initialization with a small delay to ensure DOM is ready
    const timeoutId = setTimeout(initMap, 200);
    
    // Cleanup
    return () => {
      clearTimeout(timeoutId);
      if (mapInstance) {
        // Clean up map instance if needed
        mapInstance = null;
      }
    };
  }, [event, formattedEvent])

  const fetchEvent = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // The eventId can be either a MongoDB ObjectId or an external ID (from Ticketmaster, SERP, etc.)
      // Use category prop if provided, otherwise try to infer from eventId
      let eventCategory = category
      if (!eventCategory && eventId && eventId.includes('http')) {
        // If it's a URL, try to infer category from the URL
        const urlLower = eventId.toLowerCase()
        if (urlLower.includes('cricket') || urlLower.includes('t20') || urlLower.includes('icc') || urlLower.includes('worldcup')) {
          eventCategory = 'Cricket'
        } else if (urlLower.includes('football') || urlLower.includes('soccer') || urlLower.includes('premier') || urlLower.includes('laliga')) {
          eventCategory = 'Football'
        } else {
          // Default to Football for other URLs from SERP API
          eventCategory = 'Football'
        }
      }
      
      const response = await apiService.getEventById(eventId, eventCategory)
      
      if (response.success && response.data) {
        setEvent(response.data)
        console.log('✅ Event loaded:', response.data.title, 'Source:', response.source || 'database')
        
        // Fetch similar events after main event is loaded
        fetchSimilarEvents(response.data)
      } else {
        setError('Event not found')
      }
    } catch (err) {
      console.error('Failed to fetch event:', err)
      // Provide more helpful error message
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load event'
      setError(errorMessage.includes('not found') ? 'Event not found. It may have been removed or the link is invalid.' : 'Failed to load event. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const fetchSimilarEvents = async (currentEvent) => {
    try {
      setLoadingSimilar(true)
      
      // Fetch events from the same category, excluding the current event
      const params = {
        category: currentEvent.category || 'all',
        limit: 5,
        status: 'upcoming'
      }
      
      // Determine source based on category
      if (currentEvent.category === 'Football' || currentEvent.category === 'Cricket') {
        params.source = 'serpapi'
      } else {
        params.source = 'ticketmaster'
      }
      
      const response = await apiService.syncLiveEvents(params)
      
      if (response.success && response.data && response.data.events) {
        // Filter out the current event and limit to 4
        const filtered = response.data.events
          .filter(e => e.id !== currentEvent.id && e.id !== eventId)
          .slice(0, 4)
        
        setSimilarEvents(filtered)
        console.log('✅ Similar events loaded:', filtered.length)
      }
    } catch (err) {
      console.error('Failed to fetch similar events:', err)
      // Don't show error to user, just log it
    } finally {
      setLoadingSimilar(false)
    }
  }

  // If loading or error, show appropriate UI
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <FaSpinner className="inline-block animate-spin rounded-full h-12 w-12 mb-4" style={{ color: 'rgb(34, 197, 94)' }} />
          <p className="mt-4 text-gray-600">Loading event...</p>
        </div>
      </div>
    )
  }

  if (error || !event || !formattedEvent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <FaExclamationCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 mb-4 text-lg font-medium">{error || 'Event not found'}</p>
          <button
            onClick={onNavigateBack}
            className="text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }
  

  const updateTicketQuantity = (type, delta) => {
    setTicketQuantities(prev => ({
      ...prev,
      [type]: Math.max(0, prev[type] + delta)
    }))
  }

  const getTotal = () => {
    return (
      ticketQuantities.general * formattedEvent.tickets.general.price +
      ticketQuantities.premium * formattedEvent.tickets.premium.price +
      ticketQuantities.vip * formattedEvent.tickets.vip.price
    )
  }

  const totalTickets = ticketQuantities.general + ticketQuantities.premium + ticketQuantities.vip

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-5 w-5" />
              </button>
              <div 
                onClick={onNavigateBack}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
                style={{ height: '50px', overflow: 'visible' }}
              >
              <img 
                src={appLogo} 
                alt="SPORTIFY Logo" 
                className="object-contain"
                style={{ 
                  height: '45px',
                  maxHeight: '45px',
                  maxWidth: '150px',
                  width: 'auto',
                  display: 'block',
                  background: 'transparent',
                  filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                  WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                }}
                onError={(e) => {
                  e.target.style.display = 'none'
                  const parent = e.target.parentElement
                  if (!parent.querySelector('.logo-fallback')) {
                    const fallback = document.createElement('h1')
                    fallback.className = 'logo-fallback text-2xl font-bold'
                    fallback.style.color = 'rgb(34, 197, 94)'
                    fallback.textContent = 'SPORTIFY'
                    parent.appendChild(fallback)
                  }
                }}
              />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <button 
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: formattedEvent.title,
                      text: formattedEvent.description,
                      url: window.location.href
                    })
                  } else {
                    navigator.clipboard.writeText(window.location.href).then(() => {
                      alert('Event link copied to clipboard!')
                    })
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaShare className="w-5 h-5" />
                <span>Share</span>
              </button>
              
              <div className="relative cursor-pointer" onClick={onNavigateToCart}>
                <FaShoppingCart className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {getCartCount()}
                  </span>
                )}
              </div>

              <div className="relative">
                <div 
                  className="cursor-pointer"
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                >
                  <FaBell className="h-7 w-7" style={{ color: 'rgb(34, 197, 94)' }} />
                  {notificationCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                      {notificationCount}
                    </span>
                  )}
                </div>
                <NotificationPanel
                  isOpen={showNotificationPanel}
                  onClose={() => setShowNotificationPanel(false)}
                  notifications={notifications}
                  onNotificationClick={onNotificationClick}
                  onMarkAllAsRead={onMarkAllNotificationsAsRead}
                />
              </div>

              <div className="relative" ref={profileDropdownRef}>
                <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowProfileDropdown(!showProfileDropdown)}>
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'
                    }}
                  >
                    <FaUser className="h-6 w-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  </div>
                </div>

                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onNavigateToAccountSettings) {
                          onNavigateToAccountSettings()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onLogout) {
                          onLogout()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <FaSignOutAlt className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Event Banner */}
      <div className="relative h-96 w-full overflow-hidden">
        <button
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back()
            } else if (onNavigateBack) {
              onNavigateBack()
            }
          }}
          className="absolute top-4 left-4 z-10 bg-white/90 hover:bg-white px-4 py-2 rounded-lg flex items-center gap-2 text-gray-700 font-medium transition-colors shadow-md hover:shadow-lg"
        >
          <FaArrowLeft className="w-5 h-5" />
          Back
        </button>
        
        <img
          src={formattedEvent.imageUrl || 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}
          alt={formattedEvent.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.src = 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
          }}
        />
        
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-8">
          <h1 className="text-4xl font-bold text-white mb-3">{formattedEvent.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-white">
            <div className="flex items-center gap-2">
              <FaCalendarAlt className="w-5 h-5" />
              <span>{formattedEvent.day}, {formattedEvent.date}</span>
            </div>
            <div className="flex items-center gap-2">
              <FaClock className="w-5 h-5" />
              <span>{formattedEvent.time}</span>
            </div>
            <div className="flex items-center gap-2">
              <FaMapMarkerAlt className="w-5 h-5" />
              <span>{formattedEvent.location}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Event Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Organizer Info */}
            <div className="flex items-center gap-4 bg-gray-50 rounded-lg p-4 border border-gray-200">
              <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <FaUser className="w-8 h-8" style={{ color: 'rgb(34, 197, 94)' }} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-gray-900">{formattedEvent.organizer.name}</h3>
                  {formattedEvent.organizer.verified && (
                    <FaCheckCircle className="w-5 h-5 text-blue-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600">Verified Organizer</p>
              </div>
            </div>

            {/* About This Event */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Event</h2>
              <p className="text-gray-700 leading-relaxed mb-2">{formattedEvent.description}</p>
              <button 
                className="font-medium hover:underline transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                Read More
              </button>
            </div>

            {/* Location */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaMapMarkerAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Location
              </h2>
              <p className="text-gray-700 font-medium mb-1">{formattedEvent.location.split(',')[0]}</p>
              <p className="text-gray-600 mb-4">{formattedEvent.fullAddress}</p>
              <div className="w-full h-64 bg-gray-200 rounded-lg mb-3 overflow-hidden border-2" id="event-map" style={{ minHeight: '256px', borderColor: 'rgba(34, 197, 94, 0.2)' }}>
                <div className="flex items-center justify-center h-full text-gray-400">
                  <div className="text-center">
                    <FaSpinner className="inline-block animate-spin rounded-full h-8 w-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                    <p className="text-sm">Loading map...</p>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => {
                  const address = encodeURIComponent(formattedEvent.fullAddress || formattedEvent.location);
                  window.open(`https://www.google.com/maps/search/?api=1&query=${address}`, '_blank');
                }}
                className="font-medium hover:underline flex items-center gap-2 transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaMapMarkerAlt className="w-4 h-4" />
                Get Directions
              </button>
            </div>

            {/* Event Schedule */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaClock className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Event Schedule
              </h2>
              <div className="space-y-3">
                {formattedEvent.schedule.map((item, index) => (
                  <div key={index} className="flex items-center gap-3 bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <FaClock className="w-5 h-5 flex-shrink-0" style={{ color: 'rgb(34, 197, 94)' }} />
                    <span className="text-gray-700"><span className="font-medium">{item.time}</span> - {item.event}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Similar Events */}
            {loadingSimilar && (
              <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  Similar Events You Might Like
                </h2>
                <div className="text-center py-8">
                  <FaSpinner className="inline-block animate-spin rounded-full h-8 w-8 mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                  <p className="text-gray-600">Loading similar events...</p>
                </div>
              </div>
            )}
            {!loadingSimilar && similarEvents.length > 0 && (
              <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                    Similar Events You Might Like
                  </h2>
                  <button 
                    onClick={() => {
                      // Navigate back to live events page with the same category filter
                      if (onNavigateBack) {
                        onNavigateBack()
                      }
                    }}
                    className="font-medium hover:underline transition-colors"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  >
                    View All &gt;
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {similarEvents.map((similarEvent) => (
                    <div 
                      key={similarEvent.id}
                      onClick={() => {
                        if (onNavigateToEventDetail) {
                          onNavigateToEventDetail(similarEvent.id, similarEvent.category)
                        }
                      }}
                      className="bg-gray-50 rounded-lg overflow-hidden shadow-md cursor-pointer hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 border border-gray-200"
                    >
                      <div className="h-32 bg-gray-200 overflow-hidden relative">
                        <img 
                          src={similarEvent.imageUrl || similarEvent.image || 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'} 
                          alt={similarEvent.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.src = 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                          }}
                        />
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold uppercase" style={{ color: 'rgb(34, 197, 94)' }}>
                          Event
                        </div>
                      </div>
                      <div className="p-3">
                        <h4 className="font-semibold text-sm text-gray-900 mb-2 line-clamp-2">{similarEvent.title}</h4>
                        <p className="text-xs text-gray-600 mb-1 flex items-center gap-1">
                          <FaCalendarAlt className="w-3 h-3" />
                          {similarEvent.date || 'Date TBA'}
                        </p>
                        <p className="text-xs text-gray-600 line-clamp-1 flex items-center gap-1">
                          <FaMapMarkerAlt className="w-3 h-3" />
                          {similarEvent.location || similarEvent.venue || 'Location TBA'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Ticket Selection (Sticky) */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 bg-white border border-gray-200 rounded-lg p-6 shadow-xl">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Select Tickets
              </h3>
              
              {/* Ticket Types */}
              <div className="space-y-6 mb-6">
                {/* General Admission */}
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-gray-900">{formattedEvent.tickets.general.name}</span>
                    <span className="font-bold text-gray-900">${formattedEvent.tickets.general.price}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateTicketQuantity('general', -1)}
                      disabled={ticketQuantities.general === 0}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaMinus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center font-medium text-gray-900">{ticketQuantities.general}</span>
                    <button
                      onClick={() => updateTicketQuantity('general', 1)}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaPlus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Premium Seating */}
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-gray-900">{formattedEvent.tickets.premium.name}</span>
                    <span className="font-bold text-gray-900">${formattedEvent.tickets.premium.price}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateTicketQuantity('premium', -1)}
                      disabled={ticketQuantities.premium === 0}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaMinus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center font-medium text-gray-900">{ticketQuantities.premium}</span>
                    <button
                      onClick={() => updateTicketQuantity('premium', 1)}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaPlus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* VIP Experience */}
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-medium text-gray-900">{formattedEvent.tickets.vip.name}</span>
                    <span className="font-bold text-gray-900">${formattedEvent.tickets.vip.price}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateTicketQuantity('vip', -1)}
                      disabled={ticketQuantities.vip === 0}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaMinus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center font-medium text-gray-900">{ticketQuantities.vip}</span>
                    <button
                      onClick={() => updateTicketQuantity('vip', 1)}
                      className="w-8 h-8 rounded border-2 flex items-center justify-center hover:bg-gray-100 transition-colors"
                      style={{ borderColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' }}
                    >
                      <FaPlus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="border-t-2 border-gray-300 pt-4 mb-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-bold text-gray-900">Total</span>
                  <span className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>${getTotal().toFixed(2)}</span>
                </div>
                {totalTickets > 0 && (
                  <p className="text-xs text-red-600 mb-4 font-medium">Tickets are selling fast!</p>
                )}
              </div>

              {/* Add to Cart Button */}
              <button
                onClick={() => {
                  if (totalTickets > 0 && onNavigateToCheckout) {
                    onNavigateToCheckout({
                      event: formattedEvent,
                      tickets: ticketQuantities,
                      total: getTotal()
                    })
                  }
                }}
                disabled={totalTickets === 0}
                className={`w-full py-3 px-4 rounded-lg font-medium transition-opacity shadow-md hover:shadow-lg flex items-center justify-center gap-2 ${
                  totalTickets === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'text-white'
                }`}
                style={totalTickets > 0 ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                onMouseEnter={(e) => {
                  if (totalTickets > 0) e.currentTarget.style.opacity = '0.9'
                }}
                onMouseLeave={(e) => {
                  if (totalTickets > 0) e.currentTarget.style.opacity = '1'
                }}
              >
                <FaTicketAlt className="w-5 h-5" />
                {totalTickets > 0 ? `Add ${totalTickets} Ticket${totalTickets > 1 ? 's' : ''} to Cart` : 'Select Tickets'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventDetailPage

