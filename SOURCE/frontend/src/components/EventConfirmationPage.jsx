import { useState, useRef, useEffect } from 'react'
import { 
  FaDownload, 
  FaCalendarAlt, 
  FaShare, 
  FaCheckCircle,
  FaSpinner,
  FaTicketAlt,
  FaMapMarkerAlt,
  FaClock,
  FaTag,
  FaUser,
  FaExclamationCircle,
  FaArrowLeft,
  FaCreditCard
} from 'react-icons/fa'
import { QRCodeSVG } from 'qrcode.react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const EventConfirmationPage = ({
  orderData,
  onNavigateToHome,
  onNavigateToEvents,
  onNavigateToEventDetail
}) => {
  const ticketRef = useRef(null)
  const mapRef = useRef(null)
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false)
  const [similarEvents, setSimilarEvents] = useState([])
  const [loadingSimilarEvents, setLoadingSimilarEvents] = useState(true)
  const [error, setError] = useState(null)
  const [shareSuccess, setShareSuccess] = useState(false)

  // Generate order ID if not provided
  const generateOrderId = () => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 10000)
    return `EVT-${timestamp}-${random.toString().padStart(4, '0')}`
  }

  // Default order data
  const order = orderData || {
    event: {
      title: 'NBA Finals 2024: Warriors vs Celtics',
      date: 'Saturday, June 15, 2024',
      time: '7:30 PM EST',
      location: 'Chase Center, San Francisco',
      section: 'Block A, Row 12, Seats 15-16'
    },
    orderId: generateOrderId(),
    total: 299.00,
    tickets: {
      general: 1,
      premium: 0,
      vip: 0
    },
    attendees: [{
      fullName: 'John Doe',
      email: 'john@example.com'
    }]
  }

  // Generate QR code data
  const qrData = JSON.stringify({
    orderId: order.orderId || generateOrderId(),
    eventTitle: order.event?.title || 'Event',
    eventDate: order.event?.date || '',
    eventTime: order.event?.time || '',
    venue: order.event?.location || '',
    ticketCount: (order.tickets?.general || 0) + (order.tickets?.premium || 0) + (order.tickets?.vip || 0),
    total: order.total || 0
  })

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'TBA'
    try {
      const date = new Date(dateString)
      if (isNaN(date.getTime())) {
        // If it's already a formatted string, return as is
        return dateString
      }
      return date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })
    } catch (e) {
      return dateString
    }
  }

  // Format time for display
  const formatTime = (timeString) => {
    if (!timeString) return 'TBA'
    return timeString
  }

  // Download PDF ticket
  const handleDownloadTicket = async () => {
    if (!ticketRef.current || isGeneratingPDF) return

    try {
      setIsGeneratingPDF(true)

      // Create canvas from ticket element
      const canvas = await html2canvas(ticketRef.current, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true
      })

      // Create PDF
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const imgWidth = canvas.width
      const imgHeight = canvas.height
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
      const imgScaledWidth = imgWidth * ratio
      const imgScaledHeight = imgHeight * ratio
      const xOffset = (pdfWidth - imgScaledWidth) / 2
      const yOffset = (pdfHeight - imgScaledHeight) / 2

      pdf.addImage(imgData, 'PNG', xOffset, yOffset, imgScaledWidth, imgScaledHeight)
      
      // Generate filename
      const eventTitle = (order.event?.title || 'Event').replace(/[^a-z0-9]/gi, '_').toLowerCase()
      const filename = `ticket_${eventTitle}_${order.orderId || generateOrderId()}.pdf`
      
      // Download PDF
      pdf.save(filename)
    } catch (error) {
      console.error('Error generating PDF:', error)
      alert('Failed to generate PDF. Please try again.')
    } finally {
      setIsGeneratingPDF(false)
    }
  }

  // Add to calendar
  const handleAddToCalendar = () => {
    const event = order.event
    if (!event || !event.date) {
      alert('Event date information is not available')
      return
    }

    try {
      // Parse date and time
      const dateStr = event.date
      const timeStr = event.time || '12:00 PM'
      
      // Try to create a date object
      let eventDate = new Date(dateStr)
      if (isNaN(eventDate.getTime())) {
        // If parsing fails, try to extract date parts
        const dateMatch = dateStr.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
        if (dateMatch) {
          eventDate = new Date(`${dateMatch[3]}-${dateMatch[1]}-${dateMatch[2]}`)
        } else {
          alert('Unable to parse event date')
          return
        }
      }

      // Format for calendar
      const startDate = eventDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
      const endDate = new Date(eventDate.getTime() + 2 * 60 * 60 * 1000).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
      
      const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title || 'Event')}&dates=${startDate}/${endDate}&details=${encodeURIComponent(`Venue: ${event.location || 'TBA'}\nOrder ID: ${order.orderId || ''}`)}&location=${encodeURIComponent(event.location || '')}`
      
      window.open(calendarUrl, '_blank')
    } catch (error) {
      console.error('Error adding to calendar:', error)
      alert('Failed to add event to calendar')
    }
  }

  // Share with friends
  const handleShare = async () => {
    const event = order.event
    const shareData = {
      title: `Check out this event: ${event?.title || 'Event'}`,
      text: `I'm going to ${event?.title || 'this event'} on ${event?.date || 'TBA'} at ${event?.location || 'TBA'}`,
      url: window.location.href
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`)
        setShareSuccess(true)
        setTimeout(() => setShareSuccess(false), 3000)
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`).then(() => {
          setShareSuccess(true)
          setTimeout(() => setShareSuccess(false), 3000)
        }).catch(() => {
          setError('Failed to share event details')
          setTimeout(() => setError(null), 5000)
        })
      }
    }
  }

  // Fetch similar events
  useEffect(() => {
    const fetchSimilarEvents = async () => {
      try {
        setLoadingSimilarEvents(true)
        // Get the category of the current event
        const eventCategory = order.event?.category || orderData?.event?.category || null
        
        // Fetch events from the same category, excluding the current event
        const params = {
          limit: 6,
          sync: 'true',
          source: 'all'
        }
        
        if (eventCategory && eventCategory !== 'all') {
          params.category = eventCategory
        }
        
        const response = await apiService.getEvents(params)
        
        if (response.success && response.data?.events) {
          // Filter out the current event and get up to 3 events
          const currentEventTitle = order.event?.title || orderData?.event?.title || ''
          const filtered = response.data.events
            .filter(event => 
              event.title !== currentEventTitle &&
              event.id !== (orderData?.event?.id || order.event?.id)
            )
            .slice(0, 3)
          
          setSimilarEvents(filtered)
        }
      } catch (error) {
        console.error('Error fetching similar events:', error)
        setSimilarEvents([])
      } finally {
        setLoadingSimilarEvents(false)
      }
    }

    fetchSimilarEvents()
  }, [orderData, order.event])

  // Initialize Google Map for event location
  useEffect(() => {
    if (!order.event?.location || !order.event?.fullAddress) return

    let mapInstance = null
    let retryCount = 0
    const maxRetries = 50

    const initMap = () => {
      if (!window.google || !window.google.maps) {
        retryCount++
        if (retryCount < maxRetries) {
          setTimeout(initMap, 100)
        } else {
          console.error('Google Maps API failed to load after retries')
          if (mapRef.current) {
            mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - API not loaded</div>'
          }
        }
        return
      }

      if (!mapRef.current) {
        retryCount++
        if (retryCount < maxRetries) {
          setTimeout(initMap, 100)
        }
        return
      }

      mapRef.current.innerHTML = ''

      const geocoder = new window.google.maps.Geocoder()
      const address = order.event.fullAddress || order.event.location

      if (!address || address === 'TBA' || address.trim() === '') {
        if (mapRef.current) {
          mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Location TBA</div>'
        }
        return
      }

      geocoder.geocode({ address: address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const location = results[0].geometry.location
          
          try {
            mapInstance = new window.google.maps.Map(mapRef.current, {
              center: location,
              zoom: 15,
              mapTypeControl: true,
              streetViewControl: true,
              fullscreenControl: true,
              mapTypeId: window.google.maps.MapTypeId.ROADMAP,
            })

            new window.google.maps.Marker({
              position: location,
              map: mapInstance,
              title: order.event.title || 'Event Location',
              animation: window.google.maps.Animation.DROP,
            })
            
            console.log('✅ Google Map initialized successfully for confirmation page')
          } catch (mapError) {
            console.error('Error creating map:', mapError)
            if (mapRef.current) {
              mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Error initializing</div>'
            }
          }
        } else {
          console.warn('Geocoding failed:', status, address)
          if (mapRef.current) {
            mapRef.current.innerHTML = '<div class="flex items-center justify-center h-full text-gray-400">Map unavailable - Address not found</div>'
          }
        }
      })
    }

    const timeoutId = setTimeout(initMap, 200)
    
    return () => {
      clearTimeout(timeoutId)
      if (mapInstance) {
        mapInstance = null
      }
    }
  }, [order.event?.location, order.event?.fullAddress])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateToEvents) {
                    onNavigateToEvents()
                  } else if (onNavigateToHome) {
                    onNavigateToHome()
                  }
                }}
                className="flex items-center justify-center h-10 w-10 rounded-full hover:opacity-80 transition-opacity"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="h-5 w-5" />
              </button>
              <div 
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
                onClick={onNavigateToHome}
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
            <button 
              onClick={onNavigateToHome}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium hover:bg-gray-50 transition-colors"
              style={{ color: 'rgb(34, 197, 94)' }}
            >
              <FaUser className="w-5 h-5" />
              <span>Account</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Success Message */}
          <div className="text-center mb-8 animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 shadow-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
              <FaCheckCircle className="w-12 h-12" style={{ color: 'rgb(34, 197, 94)' }} />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Your tickets are booked!</h1>
            <p className="text-lg text-gray-600 mb-1">We've sent your tickets to your email</p>
            {order.orderId && (
              <p className="text-sm text-gray-500 flex items-center justify-center gap-2">
                <FaTag className="w-4 h-4" />
                Order ID: <span className="font-semibold font-mono">{order.orderId}</span>
              </p>
            )}
          </div>

          {/* Ticket Card */}
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 p-8 mb-8 hover:shadow-2xl transition-shadow" ref={ticketRef}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left - Ticket Details */}
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  {order.event?.title || 'Event'}
                </h2>
                
                <div className="space-y-4 mb-6">
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center gap-2 mb-1">
                      <FaCalendarAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Date</p>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">{formatDate(order.event?.date)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center gap-2 mb-1">
                      <FaClock className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Time</p>
                    </div>
                    <p className="text-lg font-semibold text-gray-900">{formatTime(order.event?.time)}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex items-center gap-2 mb-2">
                      <FaMapMarkerAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Venue</p>
                    </div>
                    <p className="text-lg font-semibold text-gray-900 mb-2">{order.event?.location || 'TBA'}</p>
                    {order.event?.fullAddress && (
                      <p className="text-sm text-gray-600 mb-3">{order.event.fullAddress}</p>
                    )}
                    {/* Google Map for location */}
                    <div 
                      ref={mapRef}
                      className="w-full h-48 rounded-lg overflow-hidden border-2 border-gray-300 mt-3"
                      style={{ minHeight: '192px', borderColor: 'rgba(34, 197, 94, 0.2)' }}
                    />
                  </div>
                  {order.event?.section && (
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-1">Section</p>
                      <p className="text-lg font-semibold text-gray-900">{order.event.section}</p>
                    </div>
                  )}
                  {order.orderId && (
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-1">
                        <FaTag className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Order ID</p>
                      </div>
                      <p className="text-lg font-semibold font-mono text-gray-900">{order.orderId}</p>
                    </div>
                  )}
                  {order.attendees && order.attendees.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">
                          Ticket Holder{order.attendees.length > 1 ? 's' : ''} ({order.attendees.length})
                        </p>
                      </div>
                      <div className="space-y-2">
                        {order.attendees.map((attendee, idx) => (
                          <div key={idx} className="flex items-center gap-2 bg-white rounded p-2 border border-gray-200">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                              <FaUser className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-900 truncate">
                                {attendee.fullName || `Ticket ${idx + 1}`}
                              </p>
                              {attendee.email && (
                                <p className="text-xs text-gray-500 truncate">{attendee.email}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {order.total && (
                    <div className="bg-gradient-to-r p-4 rounded-lg border-2" style={{ background: 'linear-gradient(to right, rgba(34, 197, 94, 0.1), rgba(34, 197, 94, 0.05))', borderColor: 'rgb(34, 197, 94)' }}>
                      <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-1">Total Paid</p>
                      <p className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>${order.total.toFixed(2)}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Right - QR Code */}
              <div className="flex flex-col items-center justify-center">
                <div className="bg-white border-4 p-4 rounded-lg mb-4 shadow-lg" style={{ borderColor: 'rgb(34, 197, 94)' }}>
                  <QRCodeSVG
                    value={qrData}
                    size={192}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                <p className="text-sm text-gray-600 text-center mb-6 flex items-center justify-center gap-2">
                  <FaCheckCircle className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                  Show this code at the entrance
                </p>
                
                <button
                  onClick={handleDownloadTicket}
                  disabled={isGeneratingPDF}
                  className="w-full text-white py-3 px-6 rounded-lg font-medium transition-opacity flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  onMouseEnter={(e) => {
                    if (!isGeneratingPDF) e.currentTarget.style.opacity = '0.9'
                  }}
                  onMouseLeave={(e) => {
                    if (!isGeneratingPDF) e.currentTarget.style.opacity = '1'
                  }}
                >
                  {isGeneratingPDF ? (
                    <>
                      <FaSpinner className="w-5 h-5 animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <FaDownload className="w-5 h-5" />
                      Download Ticket (PDF)
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4 justify-center mb-12">
            <button
              onClick={handleAddToCalendar}
              className="flex items-center gap-2 px-6 py-3 border-2 rounded-lg font-medium transition-colors hover:shadow-md"
              style={{ 
                borderColor: 'rgb(34, 197, 94)',
                color: 'rgb(34, 197, 94)',
                backgroundColor: 'white'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white'
              }}
            >
              <FaCalendarAlt className="w-5 h-5" />
              Add to Calendar
            </button>
            <button
              onClick={handleShare}
              className="flex items-center gap-2 px-6 py-3 border-2 rounded-lg font-medium transition-colors hover:shadow-md"
              style={{ 
                borderColor: 'rgb(34, 197, 94)',
                color: 'rgb(34, 197, 94)',
                backgroundColor: 'white'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white'
              }}
            >
              <FaShare className="w-5 h-5" />
              Share with Friends
            </button>
            {shareSuccess && (
              <div className="absolute top-4 right-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2 animate-fade-in">
                <FaCheckCircle className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                <span className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>Copied to clipboard!</span>
              </div>
            )}
          </div>

          {/* More Events Section */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              More Events You Might Like
            </h2>
            
            {loadingSimilarEvents ? (
              <div className="text-center py-12">
                <FaSpinner className="w-8 h-8 animate-spin mx-auto mb-4" style={{ color: 'rgb(34, 197, 94)' }} />
                <p className="text-gray-600">Loading events...</p>
              </div>
            ) : similarEvents.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
                <FaTicketAlt className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600">No similar events found</p>
                <button
                  onClick={onNavigateToEvents || onNavigateToHome}
                  className="mt-4 px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: 'rgb(34, 197, 94)', color: 'white' }}
                >
                  Browse All Events
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {similarEvents.map((event, index) => (
                  <div
                    key={event.id || index}
                    className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 border border-gray-200"
                    onClick={() => {
                      if (onNavigateToEventDetail && event.id && event.category) {
                        onNavigateToEventDetail(event.id, event.category)
                      } else if (onNavigateToEvents) {
                        onNavigateToEvents()
                      }
                    }}
                  >
                    <div className="h-48 bg-gray-200 overflow-hidden relative">
                      <img
                        src={event.imageUrl || event.image || 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}
                        alt={event.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = 'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
                        }}
                      />
                      <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs font-bold uppercase" style={{ color: 'rgb(34, 197, 94)' }}>
                        Event
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-gray-900 mb-2 line-clamp-2">{event.title}</h3>
                      <div className="space-y-1 mb-3">
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <FaCalendarAlt className="w-3 h-3" />
                          {event.date || 'TBA'}
                        </p>
                        <p className="text-sm text-gray-600 flex items-center gap-1">
                          <FaMapMarkerAlt className="w-3 h-3" />
                          {event.location || event.venue || 'TBA'}
                        </p>
                      </div>
                      <button 
                        className="w-full text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
                        style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (onNavigateToEventDetail && event.id && event.category) {
                            onNavigateToEventDetail(event.id, event.category)
                          }
                        }}
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3">
              <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-800">Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default EventConfirmationPage


