import { useState, useRef, useEffect } from 'react'
import { TrendingUp, TrendingDown, ArrowLeft, BarChart3, LogOut, CheckCircle2, Package, User } from 'lucide-react'
import { FaUser } from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import { useAuth } from '../context/AuthContext'
import apiService from '../services/api'

const Analytics = ({ onBack, onLogoClick, onProfileClick, onLogout }) => {
  const { user } = useAuth()
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)
  const [analyticsData, setAnalyticsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [totalProducts, setTotalProducts] = useState(0)
  const [productsLoading, setProductsLoading] = useState(true)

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

  // Fetch analytics data
  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiService.getSellerAnalytics()
        if (response.success && response.data) {
          setAnalyticsData(response.data)
        } else {
          setError('Failed to load analytics data')
        }
      } catch (err) {
        console.error('Error fetching analytics:', err)
        setError(err.message || 'Failed to load analytics data')
      } finally {
        setLoading(false)
      }
    }

    // Initial fetch
    fetchAnalytics()

    // Refresh data every 30 seconds for real-time updates
    const interval = setInterval(fetchAnalytics, 30000)

    return () => clearInterval(interval)
  }, [])

  // Fetch total products count from inventory API
  useEffect(() => {
    const fetchTotalProducts = async () => {
      setProductsLoading(true)
      try {
        // Fetch inventory with limit 1 to get just the total count
        const response = await apiService.getSellerInventory({ limit: 1 })
        if (response.success && response.data) {
          const total = response.data.pagination?.total || 0
          setTotalProducts(total)
        }
      } catch (err) {
        console.error('Error fetching total products:', err)
        // Don't set error state, just log it - this is a secondary metric
      } finally {
        setProductsLoading(false)
      }
    }

    // Initial fetch
    fetchTotalProducts()

    // Refresh every 30 seconds along with analytics
    const interval = setInterval(fetchTotalProducts, 30000)

    return () => clearInterval(interval)
  }, [])

  // Use real data if available, otherwise show loading or empty state
  const categoryData = analyticsData?.categories || []
  const totalSales = analyticsData?.totalSales || 0
  const totalOrders = analyticsData?.totalOrders || 0
  const avgOrderValue = analyticsData?.avgOrderValue || 0
  const salesGrowth = analyticsData?.salesGrowth || 0
  const ordersGrowth = analyticsData?.ordersGrowth || 0
  const avgOrderValueGrowth = analyticsData?.avgOrderValueGrowth || 0
  const monthlySalesData = analyticsData?.monthlySalesData || []

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div 
              onClick={onLogoClick || onBack}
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
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else {
                    onBack && onBack()
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="font-medium">Back to Dashboard</span>
              </button>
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
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Title Section */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <BarChart3 className="w-8 h-8" style={{ color: 'rgb(34, 197, 94)' }} />
            <h1 className="text-3xl font-bold text-gray-900">Product Analytics</h1>
          </div>
          <p className="text-gray-600">Real-time total sales performance overview</p>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{ borderBottomColor: 'rgb(34, 197, 94)' }}></div>
            <span className="ml-3 text-gray-600">Loading analytics...</span>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
            <p className="text-red-600">{error}</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-600">Total Sales</h3>
                  {salesGrowth >= 0 ? (
                    <TrendingUp className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-gray-900">
                    ${totalSales >= 1000 ? (totalSales / 1000).toFixed(0) + 'K' : totalSales.toFixed(0)}
                  </span>
                  <span className={`text-sm font-medium ${salesGrowth >= 0 ? '' : 'text-red-500'}`} style={salesGrowth >= 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                    {salesGrowth >= 0 ? '+' : ''}{salesGrowth.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-600">Total Orders</h3>
                  {ordersGrowth >= 0 ? (
                    <TrendingUp className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-gray-900">{totalOrders}</span>
                  <span className={`text-sm font-medium ${ordersGrowth >= 0 ? '' : 'text-red-500'}`} style={ordersGrowth >= 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                    {ordersGrowth >= 0 ? '+' : ''}{ordersGrowth.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-600">Avg. Order Value</h3>
                  {avgOrderValueGrowth >= 0 ? (
                    <TrendingUp className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-gray-900">${Math.round(avgOrderValue)}</span>
                  <span className={`text-sm font-medium ${avgOrderValueGrowth >= 0 ? '' : 'text-red-500'}`} style={avgOrderValueGrowth >= 0 ? { color: 'rgb(34, 197, 94)' } : {}}>
                    {avgOrderValueGrowth >= 0 ? '+' : ''}{avgOrderValueGrowth.toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-600">Total Products</h3>
                  <Package className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
                </div>
                <div className="flex items-baseline gap-2">
                  {productsLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2" style={{ borderBottomColor: 'rgb(34, 197, 94)' }}></div>
                      <span className="text-sm text-gray-500">Loading...</span>
                    </div>
                  ) : (
                    <>
                      <span className="text-3xl font-bold text-gray-900">{totalProducts}</span>
                      <span className="text-sm font-medium text-gray-500">products</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {!loading && !error && totalSales === 0 && (
          <div className="bg-white rounded-lg p-8 text-center border border-gray-200">
            <p className="text-gray-600">No analytics data available yet. Start selling products to see your performance metrics!</p>
          </div>
        )}

        {/* Total Sales Graph */}
        {!loading && !error && monthlySalesData.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Total Sales Overview</h2>
              <p className="text-gray-600">Real-time sales performance over the last 6 months</p>
            </div>
            
            <div className="h-80 relative bg-white">
              {(() => {
                const maxValue = Math.max(...monthlySalesData.map(m => m.value), 1)
                const roundedMax = Math.ceil(maxValue / 1000) * 1000 || 1000
                const steps = 5
                const stepValue = roundedMax / steps
                const yAxisLabels = []
                for (let i = steps; i >= 0; i--) {
                  yAxisLabels.push(Math.round(stepValue * i))
                }
                
                return (
                  <>
                    {/* Y-axis labels */}
                    <div className="absolute left-0 top-0 bottom-12 flex flex-col justify-between text-xs font-medium text-gray-700 pr-3">
                      {yAxisLabels.map((val, idx) => (
                        <span key={idx}>{val === 0 ? '0' : `$${(val / 1000).toFixed(0)}K`}</span>
                      ))}
                    </div>
                    {/* Chart area */}
                    <div className="ml-12 h-full relative" style={{ height: 'calc(100% - 3rem)' }}>
                      {/* Dashed grid lines - horizontal lines from 0 to max */}
                      <div className="absolute inset-0 flex flex-col justify-between">
                        {yAxisLabels.map((_, idx) => (
                          <div key={idx} className="border-t border-dashed border-gray-300"></div>
                        ))}
                      </div>
                      {/* Bars container - positioned at bottom (0 baseline) */}
                      <div className="absolute bottom-0 left-0 right-0" style={{ height: 'calc(100% - 0.5rem)' }}>
                        <div className="flex items-end justify-between gap-4 px-2 h-full">
                          {monthlySalesData.map((item, index) => {
                            const barHeight = maxValue > 0 ? (item.value / roundedMax) * 100 : 0
                            return (
                              <div key={index} className="flex-1 flex flex-col items-center h-full group">
                                {/* Bar starting from bottom (0) going upwards */}
                                <div className="w-full flex items-end" style={{ height: '100%' }}>
                                  <div
                                    className="w-full rounded-t transition-all duration-500 relative"
                                    style={{ 
                                      height: `${barHeight}%`,
                                      minHeight: barHeight > 0 ? '2px' : '0',
                                      backgroundColor: 'rgb(34, 197, 94)'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'}
                                  >
                                    {/* Tooltip on hover */}
                                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                      ${item.value.toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                                {/* X-axis label below the bar */}
                                <span className="text-xs font-medium text-gray-700 mt-2">{item.month}</span>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default Analytics

