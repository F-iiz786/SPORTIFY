import { useState, useRef, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { 
  FaFutbol, FaBasketballBall, FaBaseballBall, FaVolleyballBall,
  FaFootballBall, FaHockeyPuck, FaGolfBall,
  FaSwimmer, FaRunning, FaBicycle, FaDumbbell,
  FaBiking, FaSkiing, FaSkating,
  FaCar, FaGamepad, FaChess, FaDice,
  FaBell, FaShoppingCart, FaUser,
  FaCheckCircle, FaSignOutAlt, FaCalendarAlt,
  FaMapMarkerAlt, FaClock, FaExternalLinkAlt,
  FaExclamationCircle, FaSpinner
} from 'react-icons/fa'
import { FaArrowLeft } from 'react-icons/fa'
import { GiSkateboard, GiTennisRacket } from 'react-icons/gi'
import NotificationPanel from './NotificationPanel'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const LiveEventsPage = ({ 
  onNavigateToHome, 
  onNavigateToCart, 
  onNavigateToAccountSettings,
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
  const [selectedCategory, setSelectedCategory] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [categories, setCategories] = useState([])
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [featuredEvents, setFeaturedEvents] = useState([])

  // Icon mapping for categories
  const iconMap = {
    FaFutbol,
    FaBasketballBall,
    FaBaseballBall,
    FaVolleyballBall,
    FaFootballBall,
    FaHockeyPuck,
    GiTennisRacket,
    FaGolfBall,
    FaSwimmer,
    FaRunning,
    FaBicycle,
    FaDumbbell,
    FaBiking,
    FaSkiing,
    FaSkating,
    GiSkateboard,
    FaCar,
    FaGamepad,
    FaChess,
    FaDice
  }

  // Close dropdown when clicking outside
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

  // Fetch categories on mount
  useEffect(() => {
    fetchCategories()
    fetchFeaturedEvents()
  }, [])

  // Fetch events when category is selected
  useEffect(() => {
    if (selectedCategory) {
      fetchTicketmasterEvents(selectedCategory)
    } else {
      setEvents([])
    }
  }, [selectedCategory])

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true)
      const response = await apiService.getCategories()
      if (response.success && response.data?.categories) {
        setCategories(response.data.categories)
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error)
    } finally {
      setLoadingCategories(false)
    }
  }

  const fetchFeaturedEvents = async () => {
    try {
      const response = await apiService.getFeaturedEvents()
      if (response.success && response.data?.events) {
        setFeaturedEvents(response.data.events)
      }
    } catch (error) {
      console.error('Failed to fetch featured events:', error)
    }
  }

  const fetchTicketmasterEvents = async (categorySlug) => {
    try {
      setLoading(true)
      setError(null)

      const response = await apiService.getTicketmasterEvents(categorySlug)
      
      if (response.success && response.data?.events) {
        setEvents(response.data.events)
        } else {
          setEvents([])
        setError(response.data?.message || 'No events found for this category')
      }
    } catch (err) {
      console.error('Failed to fetch Ticketmaster events:', err)
      setError(err.response?.data?.error || 'Failed to load events. Please try again.')
      setEvents([])
    } finally {
      setLoading(false)
    }
  }

  const handleCategoryClick = (category) => {
    setSelectedCategory(category.slug)
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-gray-200 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            {/* Back + Logo */}
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-6 w-6" />
              </button>
              <div 
                onClick={onNavigateToHome}
                className="cursor-pointer flex items-center justify-center flex-shrink-0"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain hover:opacity-80 transition-opacity duration-200"
                  style={{ 
                    height: '180px',
                    maxHeight: '190px',
                    maxWidth: '220px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    marginTop: '-60px',
                    marginBottom: '-60px',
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

            {/* Right Icons */}
            <div className="flex items-center gap-4">
              {/* Shopping Cart */}
              <div 
                className="relative cursor-pointer hover:opacity-80 transition-opacity"
                onClick={onNavigateToCart}
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaShoppingCart className="h-7 w-7" />
                {getCartCount() > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                    {getCartCount()}
                  </span>
                )}
              </div>

              {/* Notifications */}
              <div className="relative">
                <div 
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                  style={{ color: 'rgb(34, 197, 94)' }}
                >
                  <FaBell className="h-7 w-7" />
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

              {/* Profile */}
              <div className="relative" ref={profileDropdownRef}>
                <div 
                  className="cursor-pointer"
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                >
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ 
                      backgroundColor: 'rgba(34, 197, 94, 0.2)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'
                    }}
                  >
                    <FaUser 
                      className="h-7 w-7"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    />
                  </div>
                </div>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onNavigateToAccountSettings) {
                          onNavigateToAccountSettings()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors"
                      style={{ color: 'rgb(34, 197, 94)' }}
                    >
                      <FaUser className="w-4 h-4" />
                      Profile
                    </button>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false)
                        if (onLogout) {
                          onLogout()
                        }
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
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

      {/* Main Content */}
      <div className="bg-white">
        {/* Featured Event Hero Section */}
        {featuredEvents.length > 0 && featuredEvents[0] && (
          <section className="relative w-full h-[500px] overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent z-10"></div>
            <img
              src={featuredEvents[0].image || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=2000&auto=format&fit=crop&q=80'}
              alt={featuredEvents[0].name}
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=2000&auto=format&fit=crop&q=80'
              }}
            />
            <div className="relative z-20 container mx-auto px-4 h-full flex flex-col justify-center">
              <span 
                className="text-white px-4 py-1.5 rounded-full text-sm font-bold uppercase tracking-wide w-fit mb-4"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                  Featured Event
                </span>
              <h1 className="text-5xl font-bold text-white mb-4">{featuredEvents[0].name}</h1>
              <p className="text-xl text-white mb-6 flex items-center gap-4">
                <span>{featuredEvents[0].date}</span>
                <span>•</span>
                <span>{featuredEvents[0].venue}</span>
              </p>
              <a
                href={featuredEvents[0].bookingUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white px-8 py-3 rounded-lg font-semibold hover:opacity-90 transition-opacity w-fit"
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Book Now
              </a>
            </div>
          </section>
        )}

        {/* Select a Sport Category Section */}
        <section className="container mx-auto px-4 py-8 bg-gray-50">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Select a Sport Category</h2>
          
          {loadingCategories ? (
            <div className="flex justify-center py-8">
              <FaSpinner 
                className="animate-spin h-8 w-8"
                style={{ color: 'rgb(34, 197, 94)' }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {categories.map((category) => {
                const Icon = category.iconKey ? iconMap[category.iconKey] : null
                const isSelected = selectedCategory === category.slug
                return (
                  <button
                    key={category.slug}
                    onClick={() => handleCategoryClick(category)}
                    className="p-4 rounded-xl border-2 transition-all transform hover:scale-105 bg-white"
                    style={{
                      borderColor: isSelected ? 'rgb(34, 197, 94)' : '#e5e7eb',
                      backgroundColor: isSelected ? 'rgba(34, 197, 94, 0.1)' : 'white',
                      boxShadow: isSelected ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none'
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = 'rgba(34, 197, 94, 0.5)'
                        e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }
                    }}
                  >
                    <div className="text-center">
                      <div className="mb-2 flex justify-center">
                        {Icon ? (
                          <Icon className="text-3xl" style={{ color: 'rgb(34, 197, 94)' }} />
                        ) : (
                          <div 
                            className="w-12 h-12 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                          >
                            <span className="text-2xl">🏅</span>
                          </div>
                        )}
                      </div>
                      <div className="text-sm font-medium text-gray-900">{category.name}</div>
                    </div>
              </button>
                )
          })}
        </div>
          )}
        </section>

        {/* Events Section */}
        {selectedCategory && (
          <section className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-gray-900">
                Upcoming Events
              </h2>
            {events.length > 0 && (
                <span className="text-sm text-gray-600">
                  {events.length} {events.length === 1 ? 'event' : 'events'} found
                </span>
            )}
          </div>

          {/* Loading State */}
          {loading && (
              <div className="text-center py-16">
                <FaSpinner 
                  className="animate-spin h-12 w-12 mx-auto mb-4"
                  style={{ color: 'rgb(34, 197, 94)' }}
                />
                <p className="text-gray-600">Loading events from Ticketmaster...</p>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
              <div className="text-center py-16 bg-red-50 rounded-xl border border-red-200">
                <div className="text-red-600 mb-4">
                  <FaExclamationCircle className="w-16 h-16 mx-auto mb-4" />
                  <p className="text-lg font-medium">{error}</p>
                </div>
              <button
                  onClick={() => fetchTicketmasterEvents(selectedCategory)}
                  className="text-white px-6 py-3 rounded-lg font-medium hover:opacity-90 transition-opacity mt-4 shadow-md hover:shadow-lg flex items-center gap-2 mx-auto"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
              >
                <FaSpinner className="w-4 h-4" />
                Try Again
              </button>
            </div>
          )}

          {/* Events Grid */}
            {!loading && !error && events.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((event) => (
              <div
                key={event.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2"
              >
                {/* Event Image */}
                    <div 
                      className="relative h-56 overflow-hidden"
                      style={{
                        background: 'linear-gradient(to bottom right, rgba(34, 197, 94, 0.2), rgba(34, 197, 94, 0.4))'
                      }}
                    >
                      {event.image ? (
                  <img
                          src={event.image}
                          alt={event.name}
                    className="w-full h-full object-cover"
                          onError={(e) => {
                            e.target.style.display = 'none'
                            e.target.parentElement.classList.add('bg-gradient-to-br', 'from-sportify-green', 'to-green-600')
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FaCalendarAlt className="w-16 h-16 text-white opacity-50" />
                        </div>
                      )}
                      <div className="absolute top-4 right-4">
                        <span 
                          className="bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase"
                          style={{ color: 'rgb(34, 197, 94)' }}
                        >
                          Live
                        </span>
                  </div>
                </div>

                {/* Event Details */}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 min-h-[3rem]">
                        {event.name}
                      </h3>
                  
                  {/* Event Info */}
                      <div className="space-y-3 mb-6">
                        <div className="flex items-start gap-3">
                          <FaCalendarAlt className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'rgb(34, 197, 94)' }} />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{event.date}</p>
                            {event.time && event.time !== 'Time TBA' && (
                              <div className="flex items-center gap-2 mt-1">
                                <FaClock className="w-4 h-4 text-gray-400" />
                                <p className="text-sm text-gray-600">{event.time}</p>
                    </div>
                      )}
                    </div>
                  </div>

                        <div className="flex items-start gap-3">
                          <FaMapMarkerAlt className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: 'rgb(34, 197, 94)' }} />
                    <div>
                            <p className="text-sm font-medium text-gray-900">{event.venue}</p>
                            <p className="text-sm text-gray-600">{event.city}{event.state ? `, ${event.state}` : ''}</p>
                          </div>
                        </div>
                    </div>

                      {/* Book Ticket Button */}
                      <a
                        href={event.bookingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full text-white px-6 py-3 rounded-xl font-semibold hover:opacity-90 transition-all duration-200 flex items-center justify-center gap-2 shadow-md hover:shadow-lg transform hover:scale-105"
                        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      >
                        <span>Book Ticket</span>
                        <FaExternalLinkAlt className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                ))}
            </div>
          )}

            {/* Empty State */}
            {!loading && !error && events.length === 0 && (
              <div className="text-center py-16 bg-gray-50 rounded-xl">
                <FaCalendarAlt className="w-20 h-20 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Events Available</h3>
                <p className="text-gray-600">There are no upcoming events for this category at the moment.</p>
                <p className="text-sm text-gray-500 mt-2">Check back soon for new events!</p>
          </div>
            )}
          </section>
        )}

        {/* No Category Selected State */}
        {!selectedCategory && !loadingCategories && (
          <section className="container mx-auto px-4 py-16 text-center">
            <FaCalendarAlt className="w-24 h-24 text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">Select a Category</h3>
            <p className="text-gray-600">Choose a sport category above to view upcoming events</p>
          </section>
        )}
      </div>
    </div>
  )
}

export default LiveEventsPage
