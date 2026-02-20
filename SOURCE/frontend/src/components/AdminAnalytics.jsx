import { useState, useEffect } from 'react'
import { FaArrowLeft, FaChartBar, FaArrowUp, FaUsers, FaShoppingBag, FaDollarSign, FaBox, FaDownload, FaCalendar, FaFilter, FaUserPlus, FaStore, FaUserCheck } from 'react-icons/fa'
import apiService from '../services/api'
import appLogo from '../../assets/app-logo.png'

const AdminAnalytics = ({ onBack, currentUser }) => {
  const [selectedPeriod, setSelectedPeriod] = useState('monthly')
  const [analyticsData, setAnalyticsData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiService.getAdminAnalytics(selectedPeriod)
        console.log('📊 Analytics API Response:', response)
        // The API returns data directly, not wrapped in success/data
        if (response && (response.overview || response.revenue || response.userGrowth)) {
          setAnalyticsData(response)
        } else if (response.success && response.data) {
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

    fetchAnalytics()
  }, [selectedPeriod])


  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
            <p className="text-gray-600">Loading analytics...</p>
          </div>
      </div>
    )
  }

  if (error || !analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600">{error || 'Failed to load analytics data'}</p>
        </div>
      </div>
    )
  }

  // Safely destructure with default values
  const { 
    overview = {
      totalRevenue: 0,
      totalUsers: 0,
      totalOrders: 0,
      totalProducts: 0,
      monthlyGrowth: {
        revenue: 0,
        users: 0,
        orders: 0,
        products: 0
      }
    }, 
    revenue = [], 
    userGrowth = [], 
    categoryPerformance = [], 
    topSellers = [], 
    userEngagement = {}, 
    orderStatus = {} 
  } = analyticsData || {}

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-US').format(num)
  }

  const generateCSVReport = (data, period) => {
    const lines = []
    
    // Header
    lines.push('SPORTIFY ANALYTICS REPORT')
    lines.push(`Generated: ${new Date().toLocaleString()}`)
    lines.push(`Period: ${period === 'monthly' ? 'Monthly' : 'Daily'}`)
    lines.push('')
    
    // Overview Section
    lines.push('=== OVERVIEW ===')
    lines.push('Metric,Value')
    lines.push(`Total Revenue,${formatCurrency(data.overview?.totalRevenue || 0)}`)
    lines.push(`Total Users,${formatNumber(data.overview?.totalUsers || 0)}`)
    lines.push(`Total Orders,${formatNumber(data.overview?.totalOrders || 0)}`)
    lines.push(`Total Products,${formatNumber(data.overview?.totalProducts || 0)}`)
    lines.push(`Average Order Value,${formatCurrency(data.overview?.averageOrderValue || 0)}`)
    lines.push('')
    
    // Revenue Trends
    lines.push('=== REVENUE TRENDS ===')
    if (period === 'monthly') {
      lines.push('Month,Revenue,Orders')
      ;(data.revenue?.monthly || []).forEach(item => {
        lines.push(`${item.month || 'N/A'},${formatCurrency(item.revenue || 0)},${item.orders || 0}`)
      })
    } else {
      lines.push('Date,Revenue,Orders')
      ;(data.revenue?.daily || []).slice(-14).forEach(item => {
        lines.push(`${item.date || 'N/A'},${formatCurrency(item.revenue || 0)},${item.orders || 0}`)
      })
    }
    lines.push('')
    
    // User Growth
    lines.push('=== USER GROWTH ===')
    if (period === 'monthly') {
      lines.push('Month,New Users,New Sellers,New Customers')
      ;(data.userGrowth?.monthly || []).forEach(item => {
        lines.push(`${item.month || 'N/A'},${item.newUsers || 0},${item.newSellers || 0},${item.newCustomers || 0}`)
      })
    } else {
      lines.push('Date,New Users,New Sellers,New Customers')
      ;(data.userGrowth?.daily || []).slice(-14).forEach(item => {
        lines.push(`${item.date || 'N/A'},${item.newUsers || 0},${item.newSellers || 0},${item.newCustomers || 0}`)
      })
    }
    lines.push('')
    
    // Order Status
    lines.push('=== ORDER STATUS ===')
    lines.push('Status,Count')
    lines.push(`All,${formatNumber(data.orderStatus?.all || 0)}`)
    lines.push(`Processing,${formatNumber(data.orderStatus?.processing || 0)}`)
    lines.push(`Shipped,${formatNumber(data.orderStatus?.shipped || 0)}`)
    lines.push(`Delivered,${formatNumber(data.orderStatus?.delivered || 0)}`)
    lines.push('')
    
    // Top Sellers
    lines.push('=== TOP SELLERS ===')
    lines.push('Rank,Seller Name,Revenue,Orders,Products')
    ;(data.topSellers || []).forEach((seller, idx) => {
      lines.push(`${idx + 1},${seller.sellerName || 'Unknown'},${formatCurrency(seller.revenue || 0)},${seller.orders || 0},${seller.products || 0}`)
    })
    lines.push('')
    
    // Category Performance
    lines.push('=== CATEGORY PERFORMANCE ===')
    lines.push('Category,Revenue,Orders')
    ;(data.categoryPerformance || []).forEach(cat => {
      lines.push(`${cat.category || 'Uncategorized'},${formatCurrency(cat.revenue || 0)},${cat.orders || 0}`)
    })
    lines.push('')
    
    // User Engagement
    lines.push('=== USER ENGAGEMENT ===')
    lines.push('Metric,Value')
    lines.push(`Daily Active Users,${formatNumber(data.userEngagement?.dailyActiveUsers || 0)}`)
    lines.push(`Weekly Active Users,${formatNumber(data.userEngagement?.weeklyActiveUsers || 0)}`)
    
    return lines.join('\n')
  }

  const getMaxValue = (data, key) => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return 0
    }
    return Math.max(...data.map(item => item[key] || 0))
  }

  const renderBarChart = (data, maxValue, key, labelKey = 'month', isCurrency = false, colorScheme = 'green') => {
    if (!data || !Array.isArray(data) || data.length === 0) {
      return (
        <div className="relative h-64 flex items-center justify-center">
          <p className="text-gray-500">No data available</p>
        </div>
      )
    }
    
    const colorClasses = {
      green: {
        from: 'from-[rgb(34,197,94)]',
        to: 'to-green-400',
        hoverFrom: 'hover:from-green-600',
        hoverTo: 'hover:to-green-500'
      },
      blue: {
        from: 'from-blue-500',
        to: 'to-purple-500',
        hoverFrom: 'hover:from-blue-600',
        hoverTo: 'hover:to-purple-600'
      }
    }
    
    const colors = colorClasses[colorScheme] || colorClasses.green
    
    return (
      <div className="relative h-64">
        <div className="flex items-end justify-between gap-2 h-full pb-8">
          {data.map((item, index) => {
            const value = item[key] || 0
            const height = maxValue > 0 ? (value / maxValue) * 100 : 0
            const displayValue = isCurrency ? formatCurrency(value) : formatNumber(value)
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center group relative">
                <div className="w-full h-full flex flex-col justify-end">
                  <div className="relative w-full">
                    <div
                      className={`w-full bg-gradient-to-t ${colors.from} ${colors.to} rounded-t-lg transition-all ${colors.hoverFrom} ${colors.hoverTo} cursor-pointer shadow-md hover:shadow-lg transform hover:scale-105`}
                      style={{ height: `${height}%`, minHeight: height > 0 ? '4px' : '0' }}
                      title={`${displayValue}`}
                    >
                      <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg z-10">
                        {displayValue}
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
                          <div className="border-4 border-transparent border-t-gray-900"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-2 w-full">
                  <span className="text-xs text-gray-600 font-medium block text-center">
                    {labelKey === 'month' 
                      ? (item.month ? new Date(item.month + '-01').toLocaleDateString('en-US', { month: 'short' }) : '') 
                      : (item.date ? new Date(item.date).toLocaleDateString('en-US', { day: 'numeric' }) : '')
                    }
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between pr-2 text-xs text-gray-500 font-medium">
          <span>{isCurrency ? formatCurrency(maxValue) : formatNumber(maxValue)}</span>
          <span>{isCurrency ? formatCurrency(maxValue * 0.75) : formatNumber(Math.floor(maxValue * 0.75))}</span>
          <span>{isCurrency ? formatCurrency(maxValue * 0.5) : formatNumber(Math.floor(maxValue * 0.5))}</span>
          <span>{isCurrency ? formatCurrency(maxValue * 0.25) : formatNumber(Math.floor(maxValue * 0.25))}</span>
          <span>0</span>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  if (window.history.length > 1) {
                    window.history.back()
                  } else if (onBack) {
                    onBack()
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FaArrowLeft className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
              </button>
              <div 
                className="cursor-pointer flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
                style={{ height: '60px', overflow: 'visible' }}
              >
                <img 
                  src={appLogo} 
                  alt="SPORTIFY Logo" 
                  className="object-contain transition-opacity duration-200"
                  style={{ 
                    height: '120px',
                    maxHeight: '130px',
                    maxWidth: '150px',
                    width: 'auto',
                    display: 'block',
                    background: 'transparent',
                    marginTop: '-30px',
                    marginBottom: '-30px',
                    filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)',
                    WebkitFilter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none'
                    const parent = e.target.parentElement
                    if (!parent.querySelector('.logo-fallback')) {
                      const fallback = document.createElement('h1')
                      fallback.className = 'logo-fallback text-2xl font-bold'
                      fallback.textContent = 'SPORTIFY'
                      fallback.style.color = 'rgb(34, 197, 94)'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Analytics & Reports</h1>
                <p className="text-sm text-gray-500">Platform performance metrics and insights</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <select
                  value={selectedPeriod}
                  onChange={(e) => {
                    setSelectedPeriod(e.target.value)
                    setLoading(true)
                  }}
                  className="px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:border-transparent bg-white appearance-none cursor-pointer transition-all hover:border-gray-400"
                  disabled={loading}
                  onFocus={(e) => {
                    e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                    e.currentTarget.style.borderColor = 'transparent'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.boxShadow = ''
                    e.currentTarget.style.borderColor = ''
                  }}
                >
                  <option value="daily">Daily</option>
                  <option value="monthly">Monthly</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <FaCalendar className="w-4 h-4" style={{ color: '#6b7280' }} />
                </div>
              </div>
              <button 
                onClick={async () => {
                  if (exporting || !analyticsData) return
                  
                  setExporting(true)
                  try {
                    // Export as CSV (more reliable than PDF)
                    const csvData = generateCSVReport(analyticsData, selectedPeriod)
                    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' })
                    const url = window.URL.createObjectURL(blob)
                    const a = document.createElement('a')
                    a.href = url
                    const timestamp = new Date().toISOString().split('T')[0]
                    a.download = `analytics-report-${selectedPeriod}-${timestamp}.csv`
                    document.body.appendChild(a)
                    a.click()
                    window.URL.revokeObjectURL(url)
                    document.body.removeChild(a)
                  } catch (error) {
                    console.error('Error exporting report:', error)
                    alert('Failed to export report. Please try again.')
                  } finally {
                    setExporting(false)
                  }
                }}
                disabled={exporting || !analyticsData || loading}
                className={`px-4 py-2 text-white rounded-lg transition-all flex items-center gap-2 ${
                  exporting || !analyticsData || loading
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:shadow-md'
                }`}
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                onMouseEnter={(e) => {
                  if (!exporting && analyticsData && !loading) {
                    e.currentTarget.style.backgroundColor = 'rgb(22, 163, 74)'
                  }
                }}
                onMouseLeave={(e) => {
                  if (!exporting && analyticsData && !loading) {
                    e.currentTarget.style.backgroundColor = 'rgb(34, 197, 94)'
                  }
                }}
              >
                {exporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Exporting...
                  </>
                ) : (
                  <>
                    <FaDownload className="w-4 h-4" />
                    Export Report
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 text-sm">Total Revenue</p>
              <FaDollarSign className="w-5 h-5" style={{ color: 'rgb(34, 197, 94)' }} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{formatCurrency(overview?.totalRevenue || 0)}</span>
              <span className="text-sm font-medium flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaArrowUp className="w-4 h-4" />
                +{overview?.monthlyGrowth?.revenue || 0}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Last 30 days</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 text-sm">Total Users</p>
              <FaUsers className="w-5 h-5" style={{ color: '#2563eb' }} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{formatNumber(overview?.totalUsers || 0)}</span>
              <span className="text-sm font-medium flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaArrowUp className="w-4 h-4" />
                +{overview?.monthlyGrowth?.users || 0}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">{overview?.totalSellers || 0} sellers, {overview?.totalCustomers || 0} customers</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 text-sm">Total Orders</p>
              <FaShoppingBag className="w-5 h-5" style={{ color: '#9333ea' }} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{formatNumber(overview?.totalOrders || 0)}</span>
              <span className="text-sm font-medium flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaArrowUp className="w-4 h-4" />
                +{overview?.monthlyGrowth?.orders || 0}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">Avg: {formatCurrency(overview?.averageOrderValue || 0)}</p>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-600 text-sm">Active Products</p>
              <FaBox className="w-5 h-5" style={{ color: '#ea580c' }} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-gray-900">{formatNumber(overview?.totalProducts || 0)}</span>
              <span className="text-sm font-medium flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                <FaArrowUp className="w-4 h-4" />
                +{overview?.monthlyGrowth?.products || 0}%
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">{overview?.activeProducts || 0} active, {overview?.pendingVerifications || 0} pending verification</p>
          </div>
        </div>

        {/* Revenue Chart */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 mb-6 overflow-hidden">
          {/* Header with Summary Cards */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
                  <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
                    <FaDollarSign className="w-5 h-5 text-white" />
                  </div>
                  Revenue Trend
                </h2>
                <p className="text-sm text-gray-500 ml-12">Revenue performance over time</p>
              </div>
            </div>
            
            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-3 mb-6">
              {(() => {
                const revenueData = selectedPeriod === 'monthly' 
                  ? (revenue?.monthly || []) 
                  : (revenue?.daily || []).slice(-14)
                const totalRevenue = revenueData.reduce((sum, item) => sum + (item.revenue || 0), 0)
                const totalOrders = revenueData.reduce((sum, item) => sum + (item.orders || 0), 0)
                const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
                
                return (
                  <>
                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 border border-green-200">
                      <div className="flex items-center gap-2 mb-1">
                        <FaDollarSign className="w-4 h-4" style={{ color: 'rgb(34, 197, 94)' }} />
                        <span className="text-xs font-medium text-green-700">Total Revenue</span>
                      </div>
                      <p className="text-xl font-bold text-green-900">{formatCurrency(totalRevenue)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg p-3 border border-emerald-200">
                      <div className="flex items-center gap-2 mb-1">
                        <FaShoppingBag className="w-4 h-4" style={{ color: '#059669' }} />
                        <span className="text-xs font-medium text-emerald-700">Total Orders</span>
                      </div>
                      <p className="text-xl font-bold text-emerald-900">{formatNumber(totalOrders)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-3 border border-teal-200">
                      <div className="flex items-center gap-2 mb-1">
                        <FaChartBar className="w-4 h-4" style={{ color: '#14b8a6' }} />
                        <span className="text-xs font-medium text-teal-700">Avg Order Value</span>
                      </div>
                      <p className="text-xl font-bold text-teal-900">{formatCurrency(avgOrderValue)}</p>
                    </div>
                  </>
                )
              })()}
            </div>
          </div>

          {/* Enhanced Chart */}
          <div className="relative bg-gradient-to-b from-gray-50 to-white rounded-lg p-4 border border-gray-100">
            <div className="relative">
              {selectedPeriod === 'monthly' 
                ? renderBarChart(revenue?.monthly || [], getMaxValue(revenue?.monthly || [], 'revenue'), 'revenue', 'month', true, 'green')
                : renderBarChart((revenue?.daily || []).slice(-14), getMaxValue((revenue?.daily || []).slice(-14), 'revenue'), 'revenue', 'date', true, 'green')
              }
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* User Growth Chart */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-100 overflow-hidden">
            {/* Header with Summary Cards */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
                    <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                      <FaUserPlus className="w-5 h-5 text-white" />
                    </div>
                    User Growth
                  </h2>
                  <p className="text-sm text-gray-500 ml-12">New user registrations over time</p>
                </div>
              </div>
              
              {/* Summary Cards */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {(() => {
                  const growthData = selectedPeriod === 'monthly' 
                    ? (userGrowth?.monthly || []) 
                    : (userGrowth?.daily || []).slice(-14)
                  const totalUsers = growthData.reduce((sum, item) => sum + (item.newUsers || 0), 0)
                  const totalSellers = growthData.reduce((sum, item) => sum + (item.newSellers || 0), 0)
                  const totalCustomers = growthData.reduce((sum, item) => sum + (item.newCustomers || 0), 0)
                  
                  return (
                    <>
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200">
                        <div className="flex items-center gap-2 mb-1">
                          <FaUsers className="w-4 h-4" style={{ color: '#2563eb' }} />
                          <span className="text-xs font-medium text-blue-700">Total Users</span>
                        </div>
                        <p className="text-xl font-bold text-blue-900">{formatNumber(totalUsers)}</p>
                      </div>
                      <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-lg p-3 border border-indigo-200">
                        <div className="flex items-center gap-2 mb-1">
                          <FaStore className="w-4 h-4" style={{ color: '#4f46e5' }} />
                          <span className="text-xs font-medium text-indigo-700">Sellers</span>
                        </div>
                        <p className="text-xl font-bold text-indigo-900">{formatNumber(totalSellers)}</p>
                      </div>
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 border border-purple-200">
                        <div className="flex items-center gap-2 mb-1">
                          <FaUserCheck className="w-4 h-4" style={{ color: '#9333ea' }} />
                          <span className="text-xs font-medium text-purple-700">Customers</span>
                        </div>
                        <p className="text-xl font-bold text-purple-900">{formatNumber(totalCustomers)}</p>
                      </div>
                    </>
                  )
                })()}
              </div>
            </div>

            {/* Enhanced Chart */}
            <div className="relative bg-gradient-to-b from-gray-50 to-white rounded-lg p-4 border border-gray-100">
              <div className="relative">
                {selectedPeriod === 'monthly'
                  ? renderBarChart(userGrowth?.monthly || [], getMaxValue(userGrowth?.monthly || [], 'newUsers'), 'newUsers', 'month', false, 'blue')
                  : renderBarChart((userGrowth?.daily || []).slice(-14), getMaxValue((userGrowth?.daily || []).slice(-14), 'newUsers'), 'newUsers', 'date', false, 'blue')
                }
              </div>
            </div>
          </div>

          {/* Category Performance */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-1">Category Performance</h2>
              <p className="text-sm text-gray-500">Top performing categories</p>
            </div>
            <div className="space-y-4">
              {(categoryPerformance || []).slice(0, 5).map((category, idx) => {
                const maxRevenue = categoryPerformance && categoryPerformance.length > 0 ? categoryPerformance[0].revenue : 1
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-900">{category.category || 'N/A'}</span>
                      <span className="text-sm font-semibold text-gray-900">{formatCurrency(category.revenue || 0)}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="h-2 rounded-full"
                        style={{ width: `${((category.revenue || 0) / maxRevenue) * 100}%`, backgroundColor: 'rgb(34, 197, 94)' }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-1 text-xs text-gray-500">
                      <span>{category.orders || 0} orders</span>
                      <span className="flex items-center gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                        <FaArrowUp className="w-3 h-3" />
                        +{category.growth || 0}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* User Engagement Metrics */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">User Engagement</h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Daily Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(userEngagement?.dailyActiveUsers || 0)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Weekly Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{formatNumber(userEngagement?.weeklyActiveUsers || 0)}</p>
            </div>
          </div>
        </div>

        {/* Top Sellers and Order Status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Top Sellers */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Top Sellers</h2>
            <div className="space-y-4">
              {(topSellers || []).map((seller, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold" style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                      {idx + 1}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{seller.sellerName || 'N/A'}</p>
                      <p className="text-sm text-gray-500">{seller.orders || 0} orders • {seller.products || 0} products</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(seller.revenue || 0)}</p>
                    <p className="text-xs flex items-center justify-end gap-1" style={{ color: 'rgb(34, 197, 94)' }}>
                      <FaArrowUp className="w-3 h-3" />
                      +{seller.growth || 0}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Status */}
          <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Order Status</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                  <span className="font-medium text-gray-900">All</span>
                </div>
                <span className="font-bold text-gray-900">{formatNumber(orderStatus?.all || 0)}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="font-medium text-gray-900">Processing</span>
                </div>
                <span className="font-bold text-gray-900">{formatNumber(orderStatus?.processing || 0)}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="font-medium text-gray-900">Shipped</span>
                </div>
                <span className="font-bold text-gray-900">{formatNumber(orderStatus?.shipped || 0)}</span>
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'rgb(34, 197, 94)' }}></div>
                  <span className="font-medium text-gray-900">Delivered</span>
                </div>
                <span className="font-bold text-gray-900">{formatNumber(orderStatus?.delivered || 0)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminAnalytics

