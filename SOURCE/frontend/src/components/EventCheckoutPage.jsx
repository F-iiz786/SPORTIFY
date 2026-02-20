import { useState, useEffect } from 'react'
import { 
  FaLock, 
  FaShieldAlt, 
  FaCreditCard, 
  FaArrowLeft,
  FaSpinner,
  FaCheckCircle,
  FaExclamationCircle,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaClock,
  FaTicketAlt,
  FaTag
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

const EventCheckoutPage = ({
  eventData,
  onNavigateBack,
  onConfirmOrder
}) => {
  const [paymentMethod, setPaymentMethod] = useState('card')
  const [formData, setFormData] = useState({
    // Card details
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardholderName: '',
    // Mobile payment details
    jazzcashNumber: '',
    jazzcashPin: '',
    easypaisaNumber: '',
    easypaisaPin: '',
    // Attendee details
    attendees: []
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [promoDiscount, setPromoDiscount] = useState(0)
  const [promoError, setPromoError] = useState('')

  // Default event data
  const event = eventData?.event || {
    title: 'Taylor Swift | The Eras Tour',
    date: 'Saturday, Dec 15, 2023',
    time: '7:00 PM',
    location: 'Wembley Stadium, London',
    tickets: {
      general: { name: 'General Admission', price: 99 },
      premium: { name: 'Premium Seating', price: 199 },
      vip: { name: 'VIP Experience', price: 399 }
    }
  }

  const tickets = eventData?.tickets || {
    general: 2,
    premium: 0,
    vip: 0
  }

  const calculateSubtotal = () => {
    return (
      (tickets.general || 0) * event.tickets.general.price +
      (tickets.premium || 0) * event.tickets.premium.price +
      (tickets.vip || 0) * event.tickets.vip.price
    )
  }

  const serviceFee = 25.00
  const facilityCharge = 10.00
  const tax = calculateSubtotal() * 0.05 // 5% tax
  const subtotalWithFees = calculateSubtotal() + serviceFee + facilityCharge + tax
  const total = Math.max(0, subtotalWithFees - promoDiscount)

  const totalTickets = (tickets.general || 0) + (tickets.premium || 0) + (tickets.vip || 0)

  // Initialize attendee details array
  useEffect(() => {
    const attendees = []
    let ticketIndex = 1
    
    for (let i = 0; i < (tickets.general || 0); i++) {
      attendees.push({
        ticketNumber: ticketIndex++,
        ticketType: 'General Admission',
        fullName: '',
        email: '',
        phone: ''
      })
    }
    for (let i = 0; i < (tickets.premium || 0); i++) {
      attendees.push({
        ticketNumber: ticketIndex++,
        ticketType: 'Premium Seating',
        fullName: '',
        email: '',
        phone: ''
      })
    }
    for (let i = 0; i < (tickets.vip || 0); i++) {
      attendees.push({
        ticketNumber: ticketIndex++,
        ticketType: 'VIP Experience',
        fullName: '',
        email: '',
        phone: ''
      })
    }
    setFormData(prev => ({ ...prev, attendees }))
  }, [tickets])

  const handleInputChange = (field, value, index = null) => {
    if (index !== null && field.startsWith('attendee')) {
      const fieldName = field.replace('attendee', '').toLowerCase()
      setFormData(prev => ({
        ...prev,
        attendees: prev.attendees.map((attendee, i) =>
          i === index ? { ...attendee, [fieldName]: value } : attendee
        )
      }))
    } else {
      // Format card number with spaces
      if (field === 'cardNumber') {
        const digitsOnly = value.replace(/\D/g, '').slice(0, 16)
        const formatted = digitsOnly.replace(/(.{4})/g, '$1 ').trim()
        setFormData(prev => ({ ...prev, [field]: formatted }))
        return
      }
      // Format expiry date as MM/YY
      if (field === 'expiryDate') {
        const digitsOnly = value.replace(/\D/g, '').slice(0, 4)
        let formatted = digitsOnly
        if (digitsOnly.length >= 2) {
          formatted = digitsOnly.slice(0, 2) + '/' + digitsOnly.slice(2, 4)
        }
        setFormData(prev => ({ ...prev, [field]: formatted }))
        return
      }
      // Limit CVV to 3 digits
      if (field === 'cvv') {
        setFormData(prev => ({ ...prev, [field]: value.replace(/\D/g, '').slice(0, 3) }))
        return
      }
      setFormData(prev => ({ ...prev, [field]: value }))
    }
  }

  const validateForm = () => {
    const newErrors = {}
    
    // Validate card payment details (mandatory)
    if (paymentMethod === 'card') {
      if (!formData.cardNumber || formData.cardNumber.replace(/\s/g, '').length < 16) {
        newErrors.cardNumber = 'Please enter a valid 16-digit card number'
      }
      if (!formData.expiryDate || formData.expiryDate.length < 5) {
        newErrors.expiryDate = 'Please enter a valid expiry date (MM/YY)'
      }
      if (!formData.cvv || formData.cvv.length < 3) {
        newErrors.cvv = 'Please enter a valid CVV'
      }
      if (!formData.cardholderName || formData.cardholderName.trim().length < 2) {
        newErrors.cardholderName = 'Please enter the cardholder name'
      }
    }
    
    // Validate attendee names (mandatory for all tickets)
    formData.attendees.forEach((attendee, index) => {
      if (!attendee.fullName || attendee.fullName.trim().length < 2) {
        newErrors[`attendeeName_${index}`] = 'Please enter the ticket holder name'
      }
    })
    
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Validate form before submitting
    if (!validateForm()) {
      // Scroll to first error
      const firstErrorField = document.querySelector('[data-error="true"]')
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' })
        firstErrorField.focus()
      }
      return
    }
    
    try {
      setSubmitting(true)
      
      // TODO: Replace with actual API call when endpoint is available
      // const bookingData = {
      //   eventId: event._id || event.id,
      //   tickets: tickets,
      //   attendees: formData.attendees,
      //   paymentMethod: paymentMethod,
      //   paymentDetails: paymentMethod === 'card' ? {
      //     cardNumber: formData.cardNumber.replace(/\s/g, ''),
      //     expiryDate: formData.expiryDate,
      //     cvv: formData.cvv,
      //     cardholderName: formData.cardholderName
      //   } : null,
      //   total: total,
      //   promoCode: promoCode || undefined
      // }
      // const response = await apiService.bookEvent(bookingData)
      
      // For now, just pass data to parent
      if (onConfirmOrder) {
        onConfirmOrder({
          event: event,
          tickets: tickets,
          attendees: formData.attendees,
          paymentMethod: paymentMethod,
          paymentDetails: paymentMethod === 'card' ? {
            cardNumber: formData.cardNumber.replace(/\s/g, ''),
            expiryDate: formData.expiryDate,
            cvv: formData.cvv,
            cardholderName: formData.cardholderName
          } : null,
          total: total,
          promoCode: promoCode || undefined,
          promoDiscount: promoDiscount
        })
      }
    } catch (err) {
      console.error('Failed to book event:', err)
      setErrors({ 
        submit: err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to complete booking. Please try again.' 
      })
      // Scroll to error
      setTimeout(() => {
        const errorElement = document.querySelector('[data-error="submit"]')
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 100)
    } finally {
      setSubmitting(false)
    }
  }

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) {
      setPromoError('Please enter a promo code')
      return
    }
    
    try {
      setPromoError('')
      // TODO: Replace with actual API call
      // const response = await apiService.validatePromoCode(promoCode)
      // if (response.success && response.data.discount) {
      //   setPromoDiscount(response.data.discount)
      // }
      
      // Mock validation for now
      if (promoCode.toUpperCase() === 'SPORTIFY10' || promoCode.toUpperCase() === 'EVENT10') {
        setPromoDiscount(subtotalWithFees * 0.1) // 10% discount
      } else {
        setPromoError('Invalid promo code')
      }
    } catch (err) {
      console.error('Failed to validate promo code:', err)
      setPromoError('Failed to validate promo code. Please try again.')
    }
  }

  const isFormValid = () => {
    // Check card payment details
    const cardValid = paymentMethod === 'card' && 
      formData.cardNumber.replace(/\s/g, '').length >= 16 &&
      formData.expiryDate.length >= 5 &&
      formData.cvv.length >= 3 &&
      formData.cardholderName.trim().length >= 2
    
    // Check all attendee names
    const attendeesValid = formData.attendees.length > 0 && 
      formData.attendees.every(attendee => attendee.fullName && attendee.fullName.trim().length >= 2)
    
    return cardValid && attendeesValid
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onNavigateBack) {
                    onNavigateBack()
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <div 
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity duration-200"
                onClick={onNavigateBack}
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
            <div className="flex items-center gap-2" style={{ color: 'rgb(34, 197, 94)' }}>
              <FaLock className="w-5 h-5" />
              <span className="font-medium">Secure Checkout</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Order Details & Attendee Info */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Summary */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Order Summary
              </h2>
              
              <div className="space-y-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="font-semibold text-gray-900 text-lg mb-2">{event.title}</h3>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <FaCalendarAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <span>{event.date}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaClock className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <span>{event.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FaMapMarkerAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                      <span>{event.location}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-2">
                  {tickets.general > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <FaTicketAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        {event.tickets.general.name || 'General Admission'} ({tickets.general} {tickets.general === 1 ? 'ticket' : 'tickets'})
                      </span>
                      <span className="font-medium">${(tickets.general * event.tickets.general.price).toFixed(2)}</span>
                    </div>
                  )}
                  {tickets.premium > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <FaTicketAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        {event.tickets.premium.name || 'Premium Seating'} ({tickets.premium} {tickets.premium === 1 ? 'ticket' : 'tickets'})
                      </span>
                      <span className="font-medium">${(tickets.premium * event.tickets.premium.price).toFixed(2)}</span>
                    </div>
                  )}
                  {tickets.vip > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <FaTicketAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        {event.tickets.vip.name || 'VIP Experience'} ({tickets.vip} {tickets.vip === 1 ? 'ticket' : 'tickets'})
                      </span>
                      <span className="font-medium">${(tickets.vip * event.tickets.vip.price).toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Service Fee</span>
                    <span>${serviceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Facility Charge</span>
                    <span>${facilityCharge.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-600">
                    <span>Tax (5%)</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                </div>

                {promoDiscount > 0 && (
                  <div className="flex justify-between text-sm text-green-600 font-medium">
                    <span className="flex items-center gap-1">
                      <FaTag className="w-4 h-4" />
                      Promo Discount ({promoCode})
                    </span>
                    <span>-${promoDiscount.toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t-2 border-gray-300 pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-900">Total</span>
                    <span className="text-2xl font-bold" style={{ color: 'rgb(34, 197, 94)' }}>${total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Promo Code */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaTag className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Promo Code
              </h2>
              <div className="flex gap-3">
                <div className="flex-1">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => {
                      setPromoCode(e.target.value.toUpperCase())
                      setPromoError('')
                    }}
                    placeholder="Enter promo code"
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                      promoError ? 'border-red-500' : 'border-gray-300'
                    }`}
                    style={{
                      '--tw-ring-color': 'rgb(34, 197, 94)',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                      e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      if (!promoError) e.currentTarget.style.borderColor = ''
                    }}
                  />
                  {promoError && (
                    <p className="mt-1 text-sm text-red-600">{promoError}</p>
                  )}
                  {promoDiscount > 0 && (
                    <p className="mt-1 text-sm" style={{ color: 'rgb(34, 197, 94)' }}>
                      <FaCheckCircle className="inline-block w-4 h-4 mr-1" />
                      Promo code applied! ${promoDiscount.toFixed(2)} discount
                    </p>
                  )}
                </div>
                <button 
                  onClick={handleApplyPromo}
                  className="text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Attendee Details */}
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaTicketAlt className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Attendee Details ({totalTickets} {totalTickets === 1 ? 'Ticket' : 'Tickets'})
              </h2>
              
              <div className="space-y-6">
                {formData.attendees.map((attendee, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 bg-gray-50 hover:shadow-md transition-shadow">
                    <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                      <FaTicketAlt className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                      Ticket #{attendee.ticketNumber} - {attendee.ticketType}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={attendee.fullName || ''}
                          onChange={(e) => {
                            const fieldName = 'fullName'
                            setFormData(prev => ({
                              ...prev,
                              attendees: prev.attendees.map((att, i) =>
                                i === index ? { ...att, [fieldName]: e.target.value } : att
                              )
                            }))
                            if (errors[`attendeeName_${index}`]) {
                              setErrors(prev => {
                                const newErrors = { ...prev }
                                delete newErrors[`attendeeName_${index}`]
                                return newErrors
                              })
                            }
                          }}
                          placeholder="Enter ticket holder name"
                          data-error={errors[`attendeeName_${index}`] ? "true" : "false"}
                          className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                            errors[`attendeeName_${index}`]
                              ? 'border-red-500'
                              : 'border-gray-300'
                          }`}
                          style={{
                            '--tw-ring-color': errors[`attendeeName_${index}`] ? '#ef4444' : 'rgb(34, 197, 94)',
                          }}
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = `0 0 0 2px ${errors[`attendeeName_${index}`] ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                            e.currentTarget.style.borderColor = errors[`attendeeName_${index}`] ? '#ef4444' : 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = ''
                            if (!errors[`attendeeName_${index}`]) e.currentTarget.style.borderColor = ''
                          }}
                          required
                        />
                        {errors[`attendeeName_${index}`] && (
                          <p className="mt-1 text-sm text-red-600">{errors[`attendeeName_${index}`]}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                        <input
                          type="email"
                          value={attendee.email || ''}
                          onChange={(e) => {
                            setFormData(prev => ({
                              ...prev,
                              attendees: prev.attendees.map((att, i) =>
                                i === index ? { ...att, email: e.target.value } : att
                              )
                            }))
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none transition-colors"
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = ''
                            e.currentTarget.style.borderColor = ''
                          }}
                          required
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                        <input
                          type="tel"
                          value={attendee.phone || ''}
                          onChange={(e) => {
                            setFormData(prev => ({
                              ...prev,
                              attendees: prev.attendees.map((att, i) =>
                                i === index ? { ...att, phone: e.target.value } : att
                              )
                            }))
                          }}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none transition-colors"
                          onFocus={(e) => {
                            e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                          }}
                          onBlur={(e) => {
                            e.currentTarget.style.boxShadow = ''
                            e.currentTarget.style.borderColor = ''
                          }}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column - Payment Method */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg p-6 shadow-md border border-gray-200 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <FaCreditCard className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                Payment Method
              </h2>

              {/* Payment Options - Card Payment Only */}
              <div className="space-y-3 mb-6">
                <div className="w-full p-4 border-2 rounded-lg shadow-sm" style={{ borderColor: 'rgb(34, 197, 94)', backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full border-2 flex items-center justify-center" style={{ borderColor: 'rgb(34, 197, 94)' }}>
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'rgb(34, 197, 94)' }}></div>
                      </div>
                      <span className="font-medium text-gray-900">Credit/Debit Card</span>
                      <span className="text-xs text-red-600 font-medium">(Required)</span>
                    </div>
                    <FaCreditCard className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  </div>
                </div>
              </div>

              {/* Payment Form - Card Payment Only */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Card Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.cardNumber}
                    onChange={(e) => {
                      handleInputChange('cardNumber', e.target.value)
                      if (errors.cardNumber) {
                        setErrors(prev => ({ ...prev, cardNumber: '' }))
                      }
                    }}
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                    data-error={errors.cardNumber ? "true" : "false"}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                      errors.cardNumber 
                        ? 'border-red-500' 
                        : 'border-gray-300'
                    }`}
                    style={{
                      '--tw-ring-color': errors.cardNumber ? '#ef4444' : 'rgb(34, 197, 94)',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = `0 0 0 2px ${errors.cardNumber ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                      e.currentTarget.style.borderColor = errors.cardNumber ? '#ef4444' : 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      if (!errors.cardNumber) e.currentTarget.style.borderColor = ''
                    }}
                    required
                  />
                  {errors.cardNumber && (
                    <p className="mt-1 text-sm text-red-600">{errors.cardNumber}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      MM/YY <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.expiryDate}
                      onChange={(e) => {
                        handleInputChange('expiryDate', e.target.value)
                        if (errors.expiryDate) {
                          setErrors(prev => ({ ...prev, expiryDate: '' }))
                        }
                      }}
                      placeholder="12/25"
                      maxLength={5}
                      data-error={errors.expiryDate ? "true" : "false"}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                        errors.expiryDate 
                          ? 'border-red-500' 
                          : 'border-gray-300'
                      }`}
                      style={{
                        '--tw-ring-color': errors.expiryDate ? '#ef4444' : 'rgb(34, 197, 94)',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.boxShadow = `0 0 0 2px ${errors.expiryDate ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                        e.currentTarget.style.borderColor = errors.expiryDate ? '#ef4444' : 'rgb(34, 197, 94)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.boxShadow = ''
                        if (!errors.expiryDate) e.currentTarget.style.borderColor = ''
                      }}
                      required
                    />
                    {errors.expiryDate && (
                      <p className="mt-1 text-sm text-red-600">{errors.expiryDate}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      CVV <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.cvv}
                      onChange={(e) => {
                        handleInputChange('cvv', e.target.value)
                        if (errors.cvv) {
                          setErrors(prev => ({ ...prev, cvv: '' }))
                        }
                      }}
                      placeholder="123"
                      maxLength={3}
                      data-error={errors.cvv ? "true" : "false"}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                        errors.cvv 
                          ? 'border-red-500' 
                          : 'border-gray-300'
                      }`}
                      style={{
                        '--tw-ring-color': errors.cvv ? '#ef4444' : 'rgb(34, 197, 94)',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.boxShadow = `0 0 0 2px ${errors.cvv ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                        e.currentTarget.style.borderColor = errors.cvv ? '#ef4444' : 'rgb(34, 197, 94)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.boxShadow = ''
                        if (!errors.cvv) e.currentTarget.style.borderColor = ''
                      }}
                      required
                    />
                    {errors.cvv && (
                      <p className="mt-1 text-sm text-red-600">{errors.cvv}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cardholder Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.cardholderName}
                    onChange={(e) => {
                      handleInputChange('cardholderName', e.target.value)
                      if (errors.cardholderName) {
                        setErrors(prev => ({ ...prev, cardholderName: '' }))
                      }
                    }}
                    placeholder="John Doe"
                    data-error={errors.cardholderName ? "true" : "false"}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none transition-colors ${
                      errors.cardholderName 
                        ? 'border-red-500' 
                        : 'border-gray-300'
                    }`}
                    style={{
                      '--tw-ring-color': errors.cardholderName ? '#ef4444' : 'rgb(34, 197, 94)',
                    }}
                    onFocus={(e) => {
                      e.currentTarget.style.boxShadow = `0 0 0 2px ${errors.cardholderName ? 'rgba(239, 68, 68, 0.5)' : 'rgba(34, 197, 94, 0.5)'}`
                      e.currentTarget.style.borderColor = errors.cardholderName ? '#ef4444' : 'rgb(34, 197, 94)'
                    }}
                    onBlur={(e) => {
                      e.currentTarget.style.boxShadow = ''
                      if (!errors.cardholderName) e.currentTarget.style.borderColor = ''
                    }}
                    required
                  />
                  {errors.cardholderName && (
                    <p className="mt-1 text-sm text-red-600">{errors.cardholderName}</p>
                  )}
                </div>
              </form>

              {errors.submit && (
                <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3" data-error="submit">
                  <FaExclamationCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-red-800">Booking Failed</p>
                    <p className="text-sm text-red-700">{errors.submit}</p>
                  </div>
                </div>
              )}

              {/* Pay Button */}
              <button
                onClick={handleSubmit}
                disabled={!isFormValid() || submitting}
                className={`w-full py-4 px-6 rounded-lg font-semibold text-lg transition-opacity mt-6 shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                  isFormValid() && !submitting
                    ? 'text-white cursor-pointer'
                    : 'bg-gray-300 text-gray-500'
                }`}
                style={isFormValid() && !submitting ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                onMouseEnter={(e) => {
                  if (isFormValid() && !submitting) e.currentTarget.style.opacity = '0.9'
                }}
                onMouseLeave={(e) => {
                  if (isFormValid() && !submitting) e.currentTarget.style.opacity = '1'
                }}
              >
                {submitting ? (
                  <>
                    <FaSpinner className="w-5 h-5 animate-spin" />
                    Processing...
                  </>
                ) : isFormValid() ? (
                  `Pay $${total.toFixed(2)}`
                ) : (
                  'Complete Required Fields'
                )}
              </button>
              {!isFormValid() && !submitting && (
                <p className="mt-2 text-sm text-gray-600 text-center">
                  Please fill in all card details and ticket holder names to proceed
                </p>
              )}

              {/* Security Badges */}
              <div className="flex items-center justify-center gap-4 mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FaLock className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                  <span>SSL Encrypted</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <FaShieldAlt className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                  <span>Secure Payment</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default EventCheckoutPage

