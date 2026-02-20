import { useState, useRef, useEffect } from 'react'
import { Clock, TrendingUp, BarChart3, LogOut, CheckCircle2, User, ArrowLeft } from 'lucide-react'
import { FaUser } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'
import { useAuth } from '../context/AuthContext'
import { getFirstImageUrl } from '../utils/imageUtils'

const AuctionDashboard = ({ onBack, onEndAuction, onProfileClick, onLogout }) => {
  const { user } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)
  const [endedAuctions, setEndedAuctions] = useState(new Set())
  const [showEndConfirm, setShowEndConfirm] = useState(null)
  const [showSuccessMessage, setShowSuccessMessage] = useState(null)
  const [auctionProducts, setAuctionProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [auctionStats, setAuctionStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [recentAuctions, setRecentAuctions] = useState([])
  const [recentAuctionsLoading, setRecentAuctionsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('active') // 'active' or 'history'
  const [totalSales, setTotalSales] = useState(0)
  const [salesLoading, setSalesLoading] = useState(true)
  const [salesData, setSalesData] = useState([]) // Array of { date, amount } for chart
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  // Fetch auction products and stats from API
  useEffect(() => {
    fetchAuctionProducts()
    fetchAuctionStats()
    fetchRecentAuctions()
    fetchTotalSales()
    // Poll for updates every 30 seconds
    const interval = setInterval(() => {
      fetchAuctionProducts()
      fetchAuctionStats()
      fetchRecentAuctions()
      fetchTotalSales()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchAuctionProducts = async () => {
    try {
      setLoading(true)
      setError('')
      
      // Fetch auction products with current bids from the seller's perspective
      const response = await apiService.getSellerAuctionProducts()
      
      if (response.success && response.data) {
        const products = response.data.products || []
        
        // Fetch bids for each product
        const productsWithBids = await Promise.all(products.map(async (product) => {
          try {
            const bidsResponse = await apiService.getProductBids(product._id)
            const bids = bidsResponse.success ? (bidsResponse.data?.bids || []) : []
            return {
              ...product,
              bidCount: bids.length,
              currentBid: product.auction?.currentBid || product.auction?.startPrice || 0
            }
          } catch (err) {
            console.error(`Failed to fetch bids for product ${product._id}:`, err)
            return {
              ...product,
              bidCount: 0,
              currentBid: product.auction?.currentBid || product.auction?.startPrice || 0
            }
          }
        }))
        
        setAuctionProducts(productsWithBids)
      }
    } catch (err) {
      console.error('Failed to fetch auction products:', err)
      setError('Failed to load auction products. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const fetchAuctionStats = async () => {
    try {
      setStatsLoading(true)
      const response = await apiService.getAuctionStats()
      
      if (response.success && response.data) {
        // The response.data contains the stats directly
        setAuctionStats({
          totalAuctions: response.data.totalAuctions || 0,
          activeAuctions: response.data.activeAuctions || 0,
          totalBids: response.data.totalBids || 0,
          averageBidAmount: response.data.averageBidAmount || 0,
          weeklyBids: response.data.weeklyBids || [0, 0, 0, 0, 0, 0, 0],
          weeklyAverageBids: response.data.weeklyAverageBids || [0, 0, 0, 0, 0, 0, 0]
        })
      } else {
        // Set default values if API fails
        setAuctionStats({
          totalAuctions: 0,
          activeAuctions: 0,
          totalBids: 0,
          averageBidAmount: 0,
          weeklyBids: [0, 0, 0, 0, 0, 0, 0],
          weeklyAverageBids: [0, 0, 0, 0, 0, 0, 0]
        })
      }
    } catch (err) {
      console.error('Failed to fetch auction stats:', err)
      // Set default values on error
      setAuctionStats({
        totalAuctions: 0,
        activeAuctions: 0,
        totalBids: 0,
        averageBidAmount: 0,
        weeklyBids: [0, 0, 0, 0, 0, 0, 0],
        weeklyAverageBids: [0, 0, 0, 0, 0, 0, 0]
      })
    } finally {
      setStatsLoading(false)
    }
  }

  const fetchRecentAuctions = async () => {
    try {
      setRecentAuctionsLoading(true)
      const response = await apiService.getSellerRecentAuctions(100) // Fetch more for history
      
      if (response.success && response.data) {
        setRecentAuctions(response.data.auctions || [])
      } else {
        setRecentAuctions([])
      }
    } catch (err) {
      console.error('Failed to fetch recent auctions:', err)
      setRecentAuctions([])
    } finally {
      setRecentAuctionsLoading(false)
    }
  }

  const fetchTotalSales = async () => {
    try {
      setSalesLoading(true)
      const response = await apiService.getSellerTotalSales()
      
      if (response.success && response.data) {
        const sales = response.data.totalSales || 0
        setTotalSales(sales)
        
        // Generate chart data for last 7 days (for visualization)
        // In a real scenario, you'd fetch historical data from API
        const now = new Date()
        const salesDataPoints = []
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now)
          date.setDate(date.getDate() - i)
          // For demo: distribute sales across last 7 days (you'd get real data from API)
          const daySales = i === 6 ? sales * 0.3 : (sales * 0.1) // Rough distribution
          salesDataPoints.push({
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            amount: daySales
          })
        }
        setSalesData(salesDataPoints)
      } else {
        setTotalSales(0)
        setSalesData([])
      }
    } catch (err) {
      console.error('Failed to fetch total sales:', err)
      setTotalSales(0)
      setSalesData([])
    } finally {
      setSalesLoading(false)
    }
  }
  
  const handleEndAuction = (productName, auctionId) => {
    setShowEndConfirm({ productName, auctionId })
  }

  const confirmEndAuction = async () => {
    if (showEndConfirm) {
      try {
        const response = await apiService.endAuction(showEndConfirm.auctionId)
        
        if (response.success) {
          setEndedAuctions(prev => new Set(prev).add(showEndConfirm.auctionId))
          if (onEndAuction) {
            onEndAuction(showEndConfirm.auctionId, showEndConfirm.productName)
          }
          setShowSuccessMessage({ productName: showEndConfirm.productName })
          setShowEndConfirm(null)
          
          // Refresh auction products and stats
          await fetchAuctionProducts()
          await fetchAuctionStats()
          
          // Hide success message after 3 seconds
          setTimeout(() => {
            setShowSuccessMessage(null)
          }, 3000)
        } else {
          alert(response.error || 'Failed to end auction')
        }
      } catch (err) {
        console.error('Failed to end auction:', err)
        alert(err.response?.data?.error || 'Failed to end auction. Please try again.')
      }
    }
  }

  const cancelEndAuction = () => {
    setShowEndConfirm(null)
  }
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <button
                aria-label="Back"
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onBack) {
                    onBack()
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Back</span>
              </button>
              <div 
                onClick={onBack}
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain transition-opacity duration-200"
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
                      fallback.className = 'logo-fallback text-3xl font-bold'
                      fallback.textContent = 'SPORTIFY'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
            </div>
            <div className="flex items-center gap-3 relative" ref={dropdownRef}>
              <button
                onClick={() => setShowDropdown(!showDropdown)}
                className="w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}
                onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.3)'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'rgba(34, 197, 94, 0.2)'}
              >
                <FaUser className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
              </button>

              {/* Dropdown Menu */}
              {showDropdown && (
                <div className="absolute top-12 right-0 bg-white border border-gray-200 rounded-lg shadow-lg py-2 min-w-[160px] z-50">
                  <button
                    onClick={() => {
                      setShowDropdown(false)
                      onProfileClick?.()
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                    style={{ color: 'rgb(34, 197, 94)' }}
                  >
                    <User className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                    Profile
                  </button>
                  <button
                    onClick={() => {
                      setShowDropdown(false)
                      onLogout?.()
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Title Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Seller Auction Dashboard</h1>
          <p className="text-gray-600">
            {activeTab === 'active' 
              ? (loading ? 'Loading...' : `${auctionProducts.length} Active Auctions`)
              : (recentAuctionsLoading ? 'Loading...' : `${recentAuctions.length} Completed Auctions`)
            }
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('active')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'active'
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              style={activeTab === 'active' ? { borderBottomColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' } : {}}
            >
              Active Auctions
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              style={activeTab === 'history' ? { borderBottomColor: 'rgb(34, 197, 94)', color: 'rgb(34, 197, 94)' } : {}}
            >
              Auction History
            </button>
          </nav>
        </div>

        {/* Error State */}
        {error && activeTab === 'active' && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <p>{error}</p>
          </div>
        )}

        {/* Active Auctions Tab */}
        {activeTab === 'active' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Active Auctions</h2>
          </div>
          {loading ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">Loading auction products...</p>
            </div>
          ) : auctionProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">No active auctions found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Bid</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bids Count</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time Left</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {auctionProducts.map((product, index) => {
                    // Get product image URL using utility function
                    const imageUrl = getFirstImageUrl(product.productImages, null, '/placeholder-image.png')
                    
                    // Calculate time remaining from endTime
                    let timeLeft = 'N/A'
                    if (product.auction?.endTime) {
                      const endTime = new Date(product.auction.endTime)
                      const now = new Date()
                      const diffMs = endTime.getTime() - now.getTime()
                      
                      if (diffMs <= 0 || product.auction?.status === 'ended') {
                        timeLeft = 'Ended'
                      } else {
                        const totalMinutes = Math.floor(diffMs / 60000)
                        const hoursLeft = Math.floor(totalMinutes / 60)
                        const minutesLeft = totalMinutes % 60
                        const daysLeft = Math.floor(totalMinutes / (60 * 24))
                        
                        if (daysLeft > 0) {
                          timeLeft = `${daysLeft}d ${hoursLeft % 24}h`
                        } else if (hoursLeft > 0) {
                          timeLeft = `${hoursLeft}h ${minutesLeft}m`
                        } else {
                          timeLeft = `${minutesLeft}m`
                        }
                      }
                    }
                    
                    return (
                      <tr key={product._id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <img
                              src={imageUrl}
                              alt={product.productTitle}
                              className="w-10 h-10 object-cover rounded"
                              onError={(e) => {
                                e.target.src = '/placeholder-image.png'
                                e.target.onerror = null
                              }}
                            />
                            <span className="text-sm font-medium text-gray-900">{product.productTitle}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          ${(product.currentBid || product.auction?.currentBid || product.auction?.startPrice || 0).toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                            <span className="text-sm text-gray-900">{product.bidCount || 0}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-900">{timeLeft}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button
                            onClick={() => handleEndAuction(product.productTitle, product._id)}
                            disabled={endedAuctions.has(product._id)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              endedAuctions.has(product._id)
                                ? 'bg-gray-400 text-white cursor-not-allowed'
                                : 'text-white hover:bg-green-600'
                            }`}
                            style={!endedAuctions.has(product._id) ? { backgroundColor: 'rgb(34, 197, 94)' } : {}}
                          >
                            {endedAuctions.has(product._id) || product.auction?.status === 'ended' ? 'Auction Ended' : 'End Auction'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}

        {/* Auction History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-8">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Auction History</h2>
            </div>
            {recentAuctionsLoading ? (
              <div className="p-12 text-center">
                <p className="text-gray-500">Loading auction history...</p>
              </div>
            ) : recentAuctions.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-gray-500">No completed auctions found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Final Bid</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total Bids</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Winner</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ended On</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {recentAuctions.map((product) => {
                      // Get product image URL
                      let imageUrl = null
                      if (product.productImages && product.productImages.length > 0) {
                        const firstImage = product.productImages[0]
                        if (firstImage.url) {
                          imageUrl = firstImage.url
                        } else if (firstImage.path) {
                          const baseUrl = apiService.defaults?.baseURL || 'http://localhost:3000'
                          let urlPath = firstImage.path
                          if (!urlPath.startsWith('/')) {
                            urlPath = `/${urlPath}`
                          }
                          imageUrl = `${baseUrl}${urlPath}`
                        }
                      }
                      if (!imageUrl) {
                        imageUrl = '/placeholder-image.png'
                      }

                      const winnerName = product.winner?.name || product.auction?.currentBidder?.fullName || product.auction?.currentBidder?.name || 'N/A'
                      const winnerEmail = product.winner?.email || product.auction?.currentBidder?.email || 'N/A'
                      const finalBid = product.finalBid || product.auction?.currentBid || product.auction?.startPrice || 0
                      const endedDate = product.endedAt ? new Date(product.endedAt).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'N/A'

                      const getStatusBadge = (status) => {
                        switch (status) {
                          case 'ended':
                            return (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                Ended
                              </span>
                            )
                          case 'sold':
                            return (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}>
                                Sold
                              </span>
                            )
                          case 'cancelled':
                            return (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                Cancelled
                              </span>
                            )
                          default:
                            return (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                Completed
                              </span>
                            )
                        }
                      }

                      return (
                        <tr key={product._id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <img
                                src={imageUrl}
                                alt={product.productTitle}
                                className="w-10 h-10 object-cover rounded"
                                onError={(e) => {
                                  e.target.src = '/placeholder-image.png'
                                  e.target.onerror = null
                                }}
                              />
                              <span className="text-sm font-medium text-gray-900">{product.productTitle}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            ${finalBid.toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <TrendingUp className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                              <span className="text-sm text-gray-900">{product.bidCount || 0}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            <div className="flex flex-col">
                              <span className="font-medium">{winnerName}</span>
                              <span className="text-xs text-gray-500">{winnerEmail}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {endedDate}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(product.auction?.status || 'ended')}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Charts Section - Only show for active tab */}
        {activeTab === 'active' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Total Bids Overview Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Total Bids Overview</h3>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                <span className="text-lg font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
                  {statsLoading ? '...' : (auctionStats?.totalBids || 0)}
                </span>
              </div>
            </div>
            <div className="h-64 relative">
              {statsLoading ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading chart data...</p>
                </div>
              ) : (
                <>
                  {/* Y-axis labels */}
                  {(() => {
                    const weeklyBids = auctionStats?.weeklyBids || [0, 0, 0, 0, 0, 0, 0]
                    const maxBids = Math.max(...weeklyBids, 1)
                    const yAxisMax = Math.ceil(maxBids / 20) * 20 || 20
                    const yAxisLabels = [yAxisMax, Math.floor(yAxisMax * 0.75), Math.floor(yAxisMax * 0.5), Math.floor(yAxisMax * 0.25), 0]
                    
                    return (
                      <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between text-xs text-gray-500 pr-2">
                        {yAxisLabels.map((label, i) => (
                          <span key={i}>{label}</span>
                        ))}
                      </div>
                    )
                  })()}
                  {/* Chart area */}
                  <div className="ml-8 h-full relative">
                    {/* Grid lines */}
                    <div className="absolute inset-0 flex flex-col justify-between">
                      {[0, 1, 2, 3, 4].map((i) => (
                        <div key={i} className="border-t border-gray-100"></div>
                      ))}
                    </div>
                    {/* Line chart SVG */}
                    {(() => {
                      const weeklyBids = auctionStats?.weeklyBids || [0, 0, 0, 0, 0, 0, 0]
                      const maxBids = Math.max(...weeklyBids, 1)
                      const yAxisMax = Math.ceil(maxBids / 20) * 20 || 20
                      
                      // Normalize values to 0-100 for SVG
                      const normalizedPoints = weeklyBids.map((value, index) => {
                        const x = (index / 6) * 100
                        const y = 100 - (value / yAxisMax) * 100
                        return `${x},${y}`
                      }).join(' ')
                      
                      const points = normalizedPoints || '0,100 14,100 29,100 43,100 57,100 71,100 86,100'
                      
                      return (
                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                          <polyline
                            points={points}
                            fill="none"
                            stroke="rgb(34, 197, 94)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {/* Data points */}
                          {weeklyBids.map((value, index) => {
                            const x = (index / 6) * 100
                            const y = 100 - (value / yAxisMax) * 100
                            return (
                              <circle key={index} cx={x} cy={y} r="2" fill="rgb(34, 197, 94)" />
                            )
                          })}
                        </svg>
                      )
                    })()}
                    {/* X-axis labels */}
                    <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-gray-500 pt-2">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                        <span key={i}>{day}</span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Average Bid Amount Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Average Bid Amount</h3>
              <span className="text-lg font-bold" style={{ color: 'rgb(34, 197, 94)' }}>
                ${statsLoading ? '...' : (auctionStats?.averageBidAmount?.toFixed(2) || '0.00')}
              </span>
            </div>
            <div className="h-64 relative">
              {statsLoading ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading chart data...</p>
                </div>
              ) : (
                <>
                  {/* Y-axis labels */}
                  {(() => {
                    const weeklyAverages = auctionStats?.weeklyAverageBids || [0, 0, 0, 0, 0, 0, 0]
                    const maxAvg = Math.max(...weeklyAverages, 1)
                    const yAxisMax = Math.ceil(maxAvg / 60) * 60 || 60
                    const yAxisLabels = [yAxisMax, Math.floor(yAxisMax * 0.75), Math.floor(yAxisMax * 0.5), Math.floor(yAxisMax * 0.25), 0]
                    
                    return (
                      <div className="absolute left-0 top-0 bottom-8 flex flex-col justify-between text-xs text-gray-500 pr-2">
                        {yAxisLabels.map((label, i) => (
                          <span key={i}>${label}</span>
                        ))}
                      </div>
                    )
                  })()}
                  {/* Chart area */}
                  <div className="ml-8 h-full flex items-end justify-between gap-2">
                    {(() => {
                      const weeklyAverages = auctionStats?.weeklyAverageBids || [0, 0, 0, 0, 0, 0, 0]
                      const maxAvg = Math.max(...weeklyAverages, 1)
                      const yAxisMax = Math.ceil(maxAvg / 60) * 60 || 60
                      
                      return weeklyAverages.map((avg, index) => {
                        const heightPercent = (avg / yAxisMax) * 100
                        return (
                          <div key={index} className="flex-1 flex flex-col items-center h-full">
                            <div 
                              className="w-full rounded-t mt-auto" 
                              style={{ height: `${heightPercent}%`, backgroundColor: 'rgb(34, 197, 94)' }}
                            ></div>
                          </div>
                        )
                      })
                    })()}
                  </div>
                  {/* X-axis labels */}
                  <div className="absolute bottom-0 left-8 right-0 flex justify-between text-xs text-gray-500 pt-2">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
                      <span key={i}>{day}</span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        )}
      </main>

      {/* End Auction Confirmation Modal */}
      {showEndConfirm && (
        <>
          <div 
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
            onClick={cancelEndAuction}
          />
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div 
              className="bg-white rounded-lg shadow-xl max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">End Auction?</h2>
                <p className="text-gray-600 mb-6">
                  Are you sure you want to end the auction for <strong>"{showEndConfirm.productName}"</strong>? This action cannot be undone and the auction will be closed immediately. The winning bidder will be notified.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={confirmEndAuction}
                    className="flex-1 text-white py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  >
                    Yes, End Auction
                  </button>
                  <button
                    onClick={cancelEndAuction}
                    className="flex-1 bg-gray-200 text-gray-700 py-2 px-4 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Success Message Toast */}
      {showSuccessMessage && (
        <div className="fixed bottom-4 right-4 text-white px-6 py-4 rounded-lg shadow-lg z-50 flex items-center gap-3 animate-slide-up" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
          <CheckCircle2 className="w-5 h-5" />
          <span>Auction for "{showSuccessMessage.productName}" ended successfully!</span>
        </div>
      )}
    </div>
  )
}

export default AuctionDashboard

