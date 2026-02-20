import { useState, useEffect } from 'react'
import { 
  FaArrowLeft,
  FaImage,
  FaVideo,
  FaUpload,
  FaTimes,
  FaSave,
  FaTrash,
  FaEye,
  FaSpinner,
  FaFilm,
  FaTag,
  FaSearch,
  FaHeart
} from 'react-icons/fa'
import appLogo from '../../assets/app-logo.png'
import apiService from '../services/api'

// Material Design Icons
import {
  MdSports,
  MdSportsBaseball,
  MdSportsBasketball,
  MdSportsCricket,
  MdSportsEsports,
  MdSportsFootball,
  MdSportsGolf,
  MdSportsGymnastics,
  MdSportsHandball,
  MdSportsHockey,
  MdSportsKabaddi,
  MdSportsMartialArts,
  MdSportsMma,
  MdSportsMotorsports,
  MdSportsRugby,
  MdSportsSoccer,
  MdSportsTennis,
  MdSportsVolleyball,
  MdSportsScore
} from 'react-icons/md'

// Font Awesome Icons
import {
  FaFutbol,
  FaBasketballBall,
  FaVolleyballBall,
  FaBaseballBall,
  FaFootballBall,
  FaHockeyPuck,
  FaTableTennis,
  FaGolfBall,
  FaBowlingBall,
  FaRunning,
  FaWalking,
  FaSwimmer,
  FaDumbbell,
  FaBicycle,
  FaMotorcycle,
  FaCarSide,
  FaFlagCheckered,
  FaSkating,
  FaSkiing,
  FaHiking,
  FaMountain,
  FaParachuteBox,
  FaBullseye,
  FaChess,
  FaChessKnight,
  FaGamepad,
  FaMedal,
  FaTrophy,
  FaStopwatch
} from 'react-icons/fa'

// Game Icons
import {
  GiCricketBat,
  GiSoccerKick,
  GiBasketballBasket,
  GiAmericanFootballBall,
  GiBaseballBat,
  GiHockey,
  GiRugbyConversion,
  GiTennisBall,
  GiTennisRacket,
  GiShuttlecock,
  GiWaterPolo,
  GiBowlingStrike,
  GiPoolTriangle,
  GiDart,
  GiArcheryTarget,
  GiBoxingGlove,
  GiPunch,
  GiMuscleUp,
  GiWeightLiftingUp,
  GiStrong,
  GiSprint,
  GiFinishLine,
  GiSurfBoard,
  GiSailboat,
  GiWaterSplash,
  GiIceSkate,
  GiCurlingStone,
  GiSkateboard,
  GiSnowboard,
  GiSkiBoot,
  GiRaceCar,
  GiMountainClimbing,
  GiBodyBalance
} from 'react-icons/gi'

// Ionicons
import {
  IoFootball,
  IoBasketball,
  IoTennisball
} from 'react-icons/io5'

// Tabler Icons
import {
  TbRun,
  TbBike,
  TbSwimming,
  TbBarbell,
  TbKarate,
  TbSoccerField,
  TbTarget
} from 'react-icons/tb'

const AdminDynamicStore = ({ onBack, currentUser }) => {
  const [storeImages, setStoreImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState({})
  const [error, setError] = useState(null)
  const [previewMedia, setPreviewMedia] = useState(null)
  const [previewMediaType, setPreviewMediaType] = useState(null)
  
  // Category Management State
  const [showAddCategory, setShowAddCategory] = useState(false)
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    group: 'other',
    description: '',
    iconKey: ''
  })
  const [categoryLoading, setCategoryLoading] = useState(false)
  const [categoryError, setCategoryError] = useState('')
  const [categorySuccess, setCategorySuccess] = useState('')
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [iconSearchQuery, setIconSearchQuery] = useState('')
  
  const [showDeleteCategory, setShowDeleteCategory] = useState(false)
  const [availableCategories, setAvailableCategories] = useState([])
  const [selectedCategoriesToDelete, setSelectedCategoriesToDelete] = useState([])
  const [deleteCategoryLoading, setDeleteCategoryLoading] = useState(false)
  const [deleteCategoryError, setDeleteCategoryError] = useState('')
  const [deleteCategorySuccess, setDeleteCategorySuccess] = useState('')
  const [loadingCategoriesForDelete, setLoadingCategoriesForDelete] = useState(false)

  // Charity Management State
  const [showAddCharity, setShowAddCharity] = useState(false)
  const [showEditCharity, setShowEditCharity] = useState(false)
  const [editingCharity, setEditingCharity] = useState(null)
  const [charityForm, setCharityForm] = useState({
    name: '',
    description: '',
    website: '',
    contactEmail: '',
    image: null,
    imagePreview: null
  })
  const [charities, setCharities] = useState([])
  const [loadingCharities, setLoadingCharities] = useState(false)
  const [charityLoading, setCharityLoading] = useState(false)
  const [charityError, setCharityError] = useState('')
  const [charitySuccess, setCharitySuccess] = useState('')

  // AI Training State
  const [showAITraining, setShowAITraining] = useState(false)
  const [trainingData, setTrainingData] = useState([])
  const [loadingTrainingData, setLoadingTrainingData] = useState(false)
  const [trainingImageLabel, setTrainingImageLabel] = useState('sports')
  const [uploadingTrainingImage, setUploadingTrainingImage] = useState(false)
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 })
  const [trainingError, setTrainingError] = useState('')
  const [trainingSuccess, setTrainingSuccess] = useState('')
  const [retrainingModel, setRetrainingModel] = useState(false)
  const [retrainError, setRetrainError] = useState('')
  const [retrainSuccess, setRetrainSuccess] = useState('')
  const [modelInfo, setModelInfo] = useState(null)
  const [filterLabel, setFilterLabel] = useState('all') // 'all', 'sports', 'non-sports'
  const [filterStatus, setFilterStatus] = useState('approved') // Default to 'approved' since we auto-approve
  const [showUsedForTraining, setShowUsedForTraining] = useState(false) // Hide used_for_training items by default
  const [incorrectVerifications, setIncorrectVerifications] = useState([])
  const [loadingIncorrectVerifications, setLoadingIncorrectVerifications] = useState(false)

  const sections = [
    { id: 'hero', name: 'Hero Banner', description: 'Main promotional banner at the top' },
    { id: 'login', name: 'Login Screen', description: 'Login screen background image/video' },
    { id: 'signup', name: 'SignUp Screen', description: 'SignUp screen background image/video' },
    { id: 'admin-login', name: 'Admin Login Screen', description: 'Admin login screen background image/video' },
    { id: 'live-auctions', name: 'Live Auctions', description: 'Live Auctions card background' },
    { id: 'vr-experience', name: 'VR Experience', description: 'VR Experience card background' },
    { id: 'swap-products', name: 'Swap Products', description: 'Swap Products card background' },
    { id: 'live-events', name: 'Live Events', description: 'Live Events card background' },
    { id: 'charity', name: 'Charity Sports Gear', description: 'Charity Sports Gear card background' },
    { id: 'donation-hero', name: 'Donation Hero', description: 'Donation Screen hero section background' },
  ]

  useEffect(() => {
    fetchStoreImages()
  }, [])

  const fetchStoreImages = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiService.getStoreImages()
      console.log('Store images response:', response)
      
      // Handle response structure
      // Backend returns: ok(res, { images: [...] }) which becomes { success: true, data: { images: [...] } }
      // Axios interceptor returns response.data directly, so response = { success: true, data: { images: [...] } }
      let images = []
      if (response && response.success && response.data && response.data.images) {
        // Standard structure: { success: true, data: { images: [...] } }
        images = response.data.images
      } else if (response && response.data && Array.isArray(response.data.images)) {
        // Alternative: { data: { images: [...] } }
        images = response.data.images
      } else if (response && response.data && Array.isArray(response.data)) {
        // Direct array in data: { data: [...] }
        images = response.data
      } else if (response && Array.isArray(response.images)) {
        // Direct images property: { images: [...] }
        images = response.images
      } else if (Array.isArray(response)) {
        // Direct array response
        images = response
      } else {
        console.warn('Unexpected response structure:', response)
        images = []
      }
      
      console.log(`Loaded ${images.length} store media items`)
      
      // Process media URLs to ensure they're properly formatted
      const processedImages = images.map(img => {
        const mediaType = img.mediaType || (img.videoUrl ? 'video' : 'image')
        let imageUrl = img.imageUrl
        let videoUrl = img.videoUrl
        
        const processUrl = (url) => {
          if (!url) return null
        
        // If it's already a full URL (Cloudinary or external), use as-is
          if (url.startsWith('http://') || url.startsWith('https://')) {
            return url
        }
        
        // If it's a local path starting with /uploads, construct full URL
          if (url.startsWith('/uploads')) {
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
            return `${apiBaseUrl}${url}`
        }
        
        // If it's a relative path without leading slash
          if (!url.startsWith('/')) {
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
            return `${apiBaseUrl}/uploads/store-images/${url}`
        }
        
        // Default: assume it's a path and construct URL
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
          return `${apiBaseUrl}${url}`
        }
        
        return {
          ...img,
          mediaType,
          imageUrl: processUrl(imageUrl),
          videoUrl: processUrl(videoUrl)
        }
      })
      
      setStoreImages(processedImages)
    } catch (err) {
      console.error('Error fetching store images:', err)
      setError(err.message || 'Failed to load store images')
      setStoreImages([])
    } finally {
      setLoading(false)
    }
  }

  const getImageForSection = (sectionId) => {
    return storeImages.find(img => img.sectionId === sectionId)
  }

  const handleMediaUpload = async (sectionId, file) => {
    if (!file) return

    // Validate file type (images or videos)
    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    
    if (!isImage && !isVideo) {
      alert('Please select an image or video file')
      return
    }

    // Validate file size (max 50MB for videos, 5MB for images)
    const maxSize = isVideo ? 50 * 1024 * 1024 : 5 * 1024 * 1024
    if (file.size > maxSize) {
      alert(`${isVideo ? 'Video' : 'Image'} size must be less than ${isVideo ? '50MB' : '5MB'}`)
      return
    }

    setUploading(prev => ({ ...prev, [sectionId]: true }))
    setError(null)

    try {
      const formData = new FormData()
      formData.append('media', file) // Changed from 'image' to 'media'
      formData.append('sectionId', sectionId)

      const response = await apiService.uploadStoreImage(formData)
      console.log('Upload response:', response)
      
      if (response.success || response.image) {
        await fetchStoreImages()
        const mediaType = isVideo ? 'Video' : 'Image'
        alert(`${mediaType} uploaded successfully!`)
      } else {
        throw new Error(response.error || response.message || 'Failed to upload media')
      }
    } catch (err) {
      console.error('Error uploading media:', err)
      setError(err.message || 'Failed to upload media')
      alert(err.message || 'Failed to upload media')
    } finally {
      setUploading(prev => ({ ...prev, [sectionId]: false }))
    }
  }

  const handleDeleteMedia = async (sectionId) => {
    if (!confirm('Are you sure you want to delete this media?')) return

    setUploading(prev => ({ ...prev, [sectionId]: true }))
    setError(null)

    try {
      const response = await apiService.deleteStoreImage(sectionId)
      
      if (response.success) {
        await fetchStoreImages()
        alert('Media deleted successfully!')
      } else {
        throw new Error(response.error || 'Failed to delete media')
      }
    } catch (err) {
      console.error('Error deleting media:', err)
      setError(err.message || 'Failed to delete media')
      alert(err.message || 'Failed to delete media')
    } finally {
      setUploading(prev => ({ ...prev, [sectionId]: false }))
    }
  }

  const handleFileChange = (sectionId, event) => {
    const file = event.target.files?.[0]
    if (file) {
      handleMediaUpload(sectionId, file)
    }
  }

  const handlePreview = (media) => {
    if (media.mediaType === 'video' && media.videoUrl) {
      setPreviewMedia(media.videoUrl)
      setPreviewMediaType('video')
    } else if (media.imageUrl) {
      setPreviewMedia(media.imageUrl)
      setPreviewMediaType('image')
    }
  }

  // Category Management Functions
  const generateSlug = (name) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  }

  const handleCategoryNameChange = (name) => {
    setCategoryForm({
      ...categoryForm,
      name,
      slug: categoryForm.slug || generateSlug(name)
    })
  }

  // Icon mapping - all available icons
  const iconMap = {
    // Material Design
    MdSports, MdSportsBaseball, MdSportsBasketball, MdSportsCricket, MdSportsEsports,
    MdSportsFootball, MdSportsGolf, MdSportsGymnastics, MdSportsHandball, MdSportsHockey,
    MdSportsKabaddi, MdSportsMartialArts, MdSportsMma, MdSportsMotorsports, MdSportsRugby,
    MdSportsSoccer, MdSportsTennis, MdSportsVolleyball, MdSportsScore,
    // Font Awesome
    FaFutbol, FaBasketballBall, FaVolleyballBall, FaBaseballBall, FaFootballBall,
    FaHockeyPuck, FaTableTennis, FaGolfBall, FaBowlingBall, FaRunning, FaWalking,
    FaSwimmer, FaDumbbell, FaBicycle, FaMotorcycle, FaCarSide, FaFlagCheckered,
    FaSkating, FaSkiing, FaHiking, FaMountain, FaParachuteBox, FaBullseye,
    FaChess, FaChessKnight, FaGamepad, FaMedal, FaTrophy, FaStopwatch,
    // Game Icons
    GiCricketBat, GiSoccerKick, GiBasketballBasket, GiAmericanFootballBall,
    GiBaseballBat, GiHockey, GiRugbyConversion, GiTennisBall, GiTennisRacket,
    GiShuttlecock, GiWaterPolo, GiBowlingStrike, GiPoolTriangle,
    GiDart, GiArcheryTarget, GiBoxingGlove, GiPunch,
    GiMuscleUp, GiWeightLiftingUp, GiStrong, GiSprint, GiFinishLine,
    GiSurfBoard,  GiSailboat, GiWaterSplash, GiIceSkate,
    GiCurlingStone, GiSkateboard, GiSnowboard, GiSkiBoot, GiRaceCar, GiMountainClimbing,
    GiBodyBalance,
    // Ionicons
    IoFootball, IoBasketball, IoTennisball,
    // Tabler Icons
    TbRun, TbBike, TbSwimming, TbBarbell, TbKarate, TbSoccerField, TbTarget
  }

  // Get filtered icons based on search
  const getFilteredIcons = () => {
    const query = iconSearchQuery.toLowerCase()
    return Object.keys(iconMap).filter(key => 
      key.toLowerCase().includes(query)
    )
  }

  const handleIconSelect = (iconKey) => {
    setCategoryForm({
      ...categoryForm,
      iconKey
    })
    setShowIconPicker(false)
    setIconSearchQuery('')
  }

  const handleAddCategory = async (e) => {
    e.preventDefault()
    setCategoryError('')
    setCategorySuccess('')
    
    if (!categoryForm.name.trim()) {
      setCategoryError('Category name is required')
      return
    }

    setCategoryLoading(true)
    try {
      const response = await apiService.createCategory({
        name: categoryForm.name.trim(),
        slug: categoryForm.slug.trim() || generateSlug(categoryForm.name),
        group: categoryForm.group,
        description: categoryForm.description.trim(),
        iconKey: categoryForm.iconKey || null
      })

      if (response.success) {
        setCategorySuccess('Category added successfully!')
        setCategoryForm({
          name: '',
          slug: '',
          group: 'other',
          description: '',
          iconKey: ''
        })
        setTimeout(() => {
          setShowAddCategory(false)
          setCategorySuccess('')
        }, 2000)
      } else {
        setCategoryError(response.error || response.data?.error || 'Failed to create category')
      }
    } catch (error) {
      console.error('Failed to create category:', error)
      setCategoryError(error.response?.data?.error || error.message || 'Failed to create category. Please try again.')
    } finally {
      setCategoryLoading(false)
    }
  }

  const fetchCategoriesForDelete = async () => {
    try {
      setLoadingCategoriesForDelete(true)
      // Fetch all categories (hardcoded + database) for deletion
      const response = await apiService.getCategories(false, true)
      
      console.log('Categories fetch response:', response)
      
      let categoryList = []
      if (response && response.success && response.data) {
        categoryList = response.data.categories || []
      } else if (response && response.data && Array.isArray(response.data.categories)) {
        categoryList = response.data.categories
      } else if (Array.isArray(response)) {
        categoryList = response
      } else if (response && response.categories && Array.isArray(response.categories)) {
        categoryList = response.categories
      }
      
      // Remove duplicates based on slug (in case a category exists in both hardcoded and database)
      // Prefer database categories over hardcoded ones if duplicate exists
      const uniqueCategories = []
      const seenSlugs = new Set()
      
      // Sort: database categories first, then hardcoded
      const sortedList = [...categoryList].sort((a, b) => {
        if (a.inDatabase && !b.inDatabase) return -1
        if (!a.inDatabase && b.inDatabase) return 1
        return 0
      })
      
      sortedList.forEach(cat => {
        if (cat && cat.slug && !seenSlugs.has(cat.slug)) {
          seenSlugs.add(cat.slug)
          uniqueCategories.push(cat)
        }
      })
      
      console.log(`Loaded ${uniqueCategories.length} unique categories for deletion (from ${categoryList.length} total)`)
      console.log('Categories:', uniqueCategories.map(c => ({ name: c.name, slug: c.slug, isHardcoded: c.isHardcoded, inDatabase: c.inDatabase })))
      setAvailableCategories(uniqueCategories)
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      console.error('Error details:', error.response?.data || error.message)
      setAvailableCategories([])
    } finally {
      setLoadingCategoriesForDelete(false)
    }
  }

  useEffect(() => {
    if (showDeleteCategory) {
      fetchCategoriesForDelete()
    }
  }, [showDeleteCategory])

  // Helper function to process charity image URL (simplified version)
  const processCharityImageUrl = (url) => {
    if (!url || !url.trim()) return ''
    
    const trimmedUrl = url.trim()
    
    // If it's already a full URL (Cloudinary or external), return as-is
    if (trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://')) {
      return trimmedUrl
    }
    
    // Handle Windows absolute paths (C:\path\to\file)
    if (trimmedUrl.match(/^[A-Za-z]:[\\/]/)) {
      // Extract the relative path from uploads directory
      const uploadsMatch = trimmedUrl.match(/uploads[\\/](.+)$/i)
      if (uploadsMatch) {
        const relativePath = uploadsMatch[1].replace(/\\/g, '/')
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        return `${apiBaseUrl}/uploads/${relativePath}`
      }
      return ''
    }
    
    // Handle Unix-style paths starting with /
    if (trimmedUrl.startsWith('/')) {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      return `${apiBaseUrl}${trimmedUrl}`
    }
    
    // Handle relative paths
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    return `${apiBaseUrl}/${trimmedUrl.startsWith('/') ? trimmedUrl.substring(1) : trimmedUrl}`
  }

  // Charity Management Functions
  const fetchCharities = async () => {
    setLoadingCharities(true)
    try {
      const response = await apiService.getAdminCharities()
      if (response.success && response.data) {
        const charitiesList = response.data.charities || []
        // Process image URLs
        const processedCharities = charitiesList.map(charity => {
          const originalImageUrl = charity.imageUrl || ''
          const processedImageUrl = processCharityImageUrl(originalImageUrl)
          console.log('Charity image processing:', {
            name: charity.name,
            originalImageUrl,
            processedImageUrl
          })
          return {
            ...charity,
            imageUrl: processedImageUrl
          }
        })
        console.log('Processed charities:', processedCharities)
        setCharities(processedCharities)
      }
    } catch (error) {
      console.error('Failed to fetch charities:', error)
      setCharities([])
    } finally {
      setLoadingCharities(false)
    }
  }

  useEffect(() => {
    fetchCharities()
  }, [])

  const handleCharityImageChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setCharityForm({
        ...charityForm,
        image: file,
        imagePreview: URL.createObjectURL(file)
      })
    }
  }

  const handleCharitySubmit = async (e) => {
    e.preventDefault()
    setCharityLoading(true)
    setCharityError('')
    setCharitySuccess('')

    try {
      const formData = new FormData()
      formData.append('name', charityForm.name)
      formData.append('description', charityForm.description || '')
      formData.append('website', charityForm.website || '')
      formData.append('contactEmail', charityForm.contactEmail || '')
      if (charityForm.image) {
        formData.append('image', charityForm.image)
      }

      let response
      if (editingCharity) {
        response = await apiService.updateCharity(editingCharity._id, formData)
      } else {
        response = await apiService.createCharity(formData)
      }

      if (response.success) {
        setCharitySuccess(editingCharity ? 'Charity updated successfully!' : 'Charity created successfully!')
        setCharityForm({
          name: '',
          description: '',
          website: '',
          contactEmail: '',
          image: null,
          imagePreview: null
        })
        setEditingCharity(null)
        setShowAddCharity(false)
        setShowEditCharity(false)
        await fetchCharities()
        setTimeout(() => setCharitySuccess(''), 3000)
      } else {
        setCharityError(response.error || 'Failed to save charity')
      }
    } catch (error) {
      console.error('Failed to save charity:', error)
      setCharityError(error.response?.data?.error || error.message || 'Failed to save charity')
    } finally {
      setCharityLoading(false)
    }
  }

  const handleEditCharity = (charity) => {
    setEditingCharity(charity)
    setCharityForm({
      name: charity.name || '',
      description: charity.description || '',
      website: charity.website || '',
      contactEmail: charity.contactEmail || '',
      image: null,
      imagePreview: charity.imageUrl || null
    })
    setShowEditCharity(true)
    setShowAddCharity(false)
  }

  const handleDeleteCharity = async (charityId) => {
    if (!confirm('Are you sure you want to delete this charity? This action cannot be undone.')) {
      return
    }

    setCharityLoading(true)
    setCharityError('')
    setCharitySuccess('')

    try {
      const response = await apiService.deleteCharity(charityId)
      if (response.success) {
        setCharitySuccess('Charity deleted successfully!')
        await fetchCharities()
        setTimeout(() => setCharitySuccess(''), 3000)
      } else {
        setCharityError(response.error || 'Failed to delete charity')
      }
    } catch (error) {
      console.error('Failed to delete charity:', error)
      setCharityError(error.response?.data?.error || error.message || 'Failed to delete charity')
    } finally {
      setCharityLoading(false)
    }
  }

  const handleCategoryToggle = (categorySlug) => {
    setSelectedCategoriesToDelete(prev => {
      if (prev.includes(categorySlug)) {
        return prev.filter(slug => slug !== categorySlug)
      } else {
        return [...prev, categorySlug]
      }
    })
  }

  const handleSelectAll = () => {
    if (selectedCategoriesToDelete.length === availableCategories.length) {
      setSelectedCategoriesToDelete([])
    } else {
      setSelectedCategoriesToDelete(availableCategories.map(cat => cat.slug).filter(slug => slug))
    }
  }

  const handleDeleteCategory = async () => {
    if (selectedCategoriesToDelete.length === 0) {
      setDeleteCategoryError('Please select at least one category to delete')
      return
    }

    setDeleteCategoryError('')
    setDeleteCategorySuccess('')

    setDeleteCategoryLoading(true)
    try {
      const deletePromises = selectedCategoriesToDelete.map(slug => 
        apiService.deleteCategory(slug).catch(err => {
          console.error(`Failed to delete category ${slug}:`, err)
          return { success: false, error: err.response?.data?.error || err.message }
        })
      )

      const results = await Promise.all(deletePromises)
      const successCount = results.filter(r => r.success).length
      const failedCount = results.length - successCount

      if (successCount > 0) {
        setDeleteCategorySuccess(`Successfully deleted ${successCount} category(ies)${failedCount > 0 ? `. ${failedCount} failed.` : ''}`)
        setSelectedCategoriesToDelete([])
        await fetchCategoriesForDelete()
        setTimeout(() => {
          setDeleteCategorySuccess('')
          if (failedCount === 0) {
            setShowDeleteCategory(false)
          }
        }, 3000)
      } else {
        setDeleteCategoryError('Failed to delete categories. Please try again.')
      }
    } catch (error) {
      console.error('Failed to delete categories:', error)
      setDeleteCategoryError(error.message || 'Failed to delete categories. Please try again.')
    } finally {
      setDeleteCategoryLoading(false)
    }
  }

  // Process image URL to ensure it's a full URL
  const processImageUrl = (url) => {
    if (!url) return null
    
    // Check if URL contains Windows absolute path (even if it starts with http://)
    // This handles cases like: http://localhost:3000/C:/path/to/uploads/...
    const windowsPathMatch = url.match(/([A-Za-z]:[\\/].*?uploads[\\/](.+?))(?:\?|$)/i)
    if (windowsPathMatch) {
      const relativePath = windowsPathMatch[2].replace(/\\/g, '/')
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      return `${apiBaseUrl}/uploads/${relativePath}`
    }
    
    // If it's already a full URL (Cloudinary or external), check if it's valid
    if (url.startsWith('http://') || url.startsWith('https://')) {
      // Check if it contains a Windows drive letter path (invalid)
      if (url.match(/[A-Za-z]:[\\/]/)) {
        // Extract the relative path from uploads directory
        const uploadsMatch = url.match(/uploads[\\/](.+?)(?:\?|$)/i)
        if (uploadsMatch) {
          const relativePath = uploadsMatch[1].replace(/\\/g, '/')
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
          return `${apiBaseUrl}/uploads/${relativePath}`
        }
        console.warn('Invalid URL with Windows path:', url)
        return null
      }
      return url
    }
    
    // Handle Windows absolute paths (C:\path\to\file)
    if (url.match(/^[A-Za-z]:[\\/]/)) {
      // Extract the relative path from uploads directory
      const uploadsMatch = url.match(/uploads[\\/](.+)$/i)
      if (uploadsMatch) {
        const relativePath = uploadsMatch[1].replace(/\\/g, '/') // Convert backslashes to forward slashes
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        return `${apiBaseUrl}/uploads/${relativePath}`
      }
      // If no uploads directory found, return null (invalid path)
      console.warn('Invalid Windows path format:', url)
      return null
    }
    
    // Handle Unix-style absolute paths starting with /
    if (url.startsWith('/') && !url.startsWith('//')) {
      // If it starts with /uploads, use as-is
      if (url.startsWith('/uploads')) {
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        return `${apiBaseUrl}${url}`
      }
      // Other absolute paths - try to extract uploads part
      const uploadsMatch = url.match(/\/uploads\/(.+)$/i)
      if (uploadsMatch) {
        const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
        return `${apiBaseUrl}/uploads/${uploadsMatch[1]}`
      }
    }
    
    // If it's a relative path without leading slash, assume it's in uploads/training
    if (!url.startsWith('/') && !url.startsWith('http')) {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
      // Check if it already contains uploads path
      if (url.includes('uploads')) {
        const cleanPath = url.replace(/^.*uploads[\\/]/i, '')
        return `${apiBaseUrl}/uploads/${cleanPath.replace(/\\/g, '/')}`
      }
      return `${apiBaseUrl}/uploads/training/${url}`
    }
    
    // Default: try to construct URL
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
    const cleanUrl = url.replace(/\\/g, '/') // Convert backslashes to forward slashes
    if (cleanUrl.startsWith('/')) {
      return `${apiBaseUrl}${cleanUrl}`
    }
    return `${apiBaseUrl}/${cleanUrl}`
  }

  // AI Training Functions
  const fetchTrainingData = async () => {
    setLoadingTrainingData(true)
    try {
      const params = {}
      if (filterLabel !== 'all') params.label = filterLabel
      if (filterStatus !== 'all') params.status = filterStatus
      
      const response = await apiService.getTrainingData(params)
      let data = []
      if (response && response.success && response.data) {
        data = response.data.trainingData || []
      } else if (response && response.data && Array.isArray(response.data.trainingData)) {
        data = response.data.trainingData
      }
      
      // Filter out 'used_for_training' and 'pending' items when "All Status" is selected
      // Only show 'approved' and 'rejected' items by default
      // Users can explicitly select 'pending' or check 'Show Used' to see those items
      if (filterStatus === 'all') {
        if (!showUsedForTraining) {
          // Hide both pending and used_for_training when showing all statuses
          data = data.filter(item => 
            item.status !== 'used_for_training' && item.status !== 'pending'
          )
        } else {
          // If "Show Used" is checked, only hide pending
          data = data.filter(item => item.status !== 'pending')
        }
      } else if (!showUsedForTraining) {
        // When a specific status is selected, only hide used_for_training if not showing used
        data = data.filter(item => item.status !== 'used_for_training')
      }
      
      // Process image URLs to ensure they're full URLs
      const processedData = data.map(item => ({
        ...item,
        imageUrl: processImageUrl(item.imageUrl)
      }))
      
      setTrainingData(processedData)
    } catch (error) {
      console.error('Failed to fetch training data:', error)
      setTrainingError('Failed to load training data')
      setTrainingData([])
    } finally {
      setLoadingTrainingData(false)
    }
  }

  const handleTrainingImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    setUploadingTrainingImage(true)
    setTrainingError('')
    setTrainingSuccess('')
    setUploadProgress({ current: 0, total: files.length })

    let successCount = 0
    let errorCount = 0
    const errors = []

    try {
      // Upload files one by one
      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        setUploadProgress({ current: i + 1, total: files.length })

        try {
          const formData = new FormData()
          formData.append('image', file)
          formData.append('label', trainingImageLabel)

          const response = await apiService.uploadTrainingImage(formData)
          
          if (response && response.success) {
            successCount++
          } else {
            errorCount++
            errors.push(`${file.name}: ${response?.error || response?.data?.error || 'Upload failed'}`)
          }
        } catch (error) {
          errorCount++
          errors.push(`${file.name}: ${error.response?.data?.error || error.message || 'Upload failed'}`)
          console.error(`Failed to upload ${file.name}:`, error)
        }
      }

      // Show success/error messages
      if (successCount > 0) {
        const successMsg = errorCount > 0
          ? `Successfully uploaded ${successCount} image(s). ${errorCount} failed.`
          : `Successfully uploaded ${successCount} image(s)!`
        setTrainingSuccess(successMsg)
        await fetchTrainingData()
        setTimeout(() => setTrainingSuccess(''), 5000)
      }

      if (errorCount > 0) {
        const errorMsg = errors.length > 0 
          ? `Failed to upload ${errorCount} image(s): ${errors.slice(0, 3).join('; ')}${errors.length > 3 ? '...' : ''}`
          : `Failed to upload ${errorCount} image(s)`
        setTrainingError(errorMsg)
      }
    } catch (error) {
      console.error('Failed to upload training images:', error)
      setTrainingError(error.message || 'Failed to upload training images')
    } finally {
      setUploadingTrainingImage(false)
      setUploadProgress({ current: 0, total: 0 })
      e.target.value = '' // Reset file input
    }
  }

  const handleReviewTrainingData = async (id, action) => {
    try {
      const response = await apiService.reviewTrainingData(id, action)
      if (response && response.success) {
        setTrainingSuccess(`Training data ${action}d successfully`)
        await fetchTrainingData()
        setTimeout(() => setTrainingSuccess(''), 3000)
      } else {
        setTrainingError(response?.error || `Failed to ${action} training data`)
      }
    } catch (error) {
      console.error(`Failed to ${action} training data:`, error)
      setTrainingError(error.response?.data?.error || error.message || `Failed to ${action} training data`)
    }
  }

  const handleRetrainModel = async () => {
    // Check if we have approved training data
    const approvedCount = trainingData.filter(t => t.status === 'approved').length
    if (approvedCount === 0) {
      setRetrainError('No approved training images found. Please upload and approve training images first.')
      return
    }

    if (!confirm(`Are you sure you want to retrain the model with ${approvedCount} approved training images? This may take several minutes.`)) {
      return
    }

    setRetrainingModel(true)
    setRetrainError('')
    setRetrainSuccess('')
    setTrainingError('')
    setTrainingSuccess('')

    try {
      const response = await apiService.retrainModel()
      if (response && response.success) {
        const successMsg = `Model retrained successfully! Processed ${response.data?.sportsImages || response.sportsImages || 0} sports and ${response.data?.nonSportsImages || response.nonSportsImages || 0} non-sports images.`
        setRetrainSuccess(successMsg)
        setModelInfo({
          version: response.data?.modelVersion || response.modelVersion || 'pre-trained-yolo11n',
          hasCustomModel: response.data?.hasCustomModel || response.hasCustomModel || false,
          modelPath: response.data?.modelPath || response.modelPath || 'yolo11n.pt (pre-trained)',
          totalImages: response.data?.totalImages || response.totalImages || 0
        })
        // Refresh training data to hide items marked as used_for_training
        await fetchTrainingData()
        setTimeout(() => setRetrainSuccess(''), 5000)
      } else {
        const errorMsg = response?.error || response?.data?.error || 'Failed to retrain model'
        setRetrainError(errorMsg)
        console.error('Retrain model error:', errorMsg)
      }
    } catch (error) {
      console.error('Failed to retrain model:', error)
      const errorMsg = error.response?.data?.error || error.message || 'Failed to retrain model'
      setRetrainError(errorMsg)
    } finally {
      setRetrainingModel(false)
    }
  }

  // Fetch incorrect verifications (AI mistakes)
  const fetchIncorrectVerifications = async () => {
    setLoadingIncorrectVerifications(true)
    try {
      const response = await apiService.getIncorrectVerifications()
      if (response && response.success && response.data) {
        const data = response.data.incorrectVerifications || []
        const processedData = data.map(item => ({
          ...item,
          imageUrl: processImageUrl(item.imageUrl)
        }))
        setIncorrectVerifications(processedData)
      } else {
        setIncorrectVerifications([])
      }
    } catch (error) {
      console.error('Failed to fetch incorrect verifications:', error)
      setIncorrectVerifications([])
    } finally {
      setLoadingIncorrectVerifications(false)
    }
  }

  useEffect(() => {
    if (showAITraining) {
      fetchTrainingData()
      fetchIncorrectVerifications()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAITraining, filterLabel, filterStatus, showUsedForTraining])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: 'rgb(34, 197, 94)' }}></div>
          <p className="text-gray-600">Loading store images...</p>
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
                  } else {
                    onBack && onBack()
                  }
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                style={{ color: 'rgb(34, 197, 94)' }}
              >
                <FaArrowLeft className="w-5 h-5" />
              </button>
              <img
                src={appLogo}
                alt="SPORTIFY"
                style={{
                  height: '180px',
                  marginTop: '-60px',
                  marginBottom: '-60px',
                  filter: 'brightness(0) saturate(100%) invert(67%) sepia(93%) saturate(1352%) hue-rotate(95deg) brightness(96%) contrast(88%)'
                }}
              />
              <div>
                <p className="text-sm text-gray-500">Manage store media and categories</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sections.map((section) => {
            const currentImage = getImageForSection(section.id)
            const isUploading = uploading[section.id]

            return (
              <div
                key={section.id}
                className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden"
              >
                {/* Media Preview */}
                <div className="relative h-48 bg-gray-100 overflow-hidden group">
                  {currentImage?.videoUrl ? (
                    <>
                      <video
                        src={currentImage.videoUrl}
                        className="w-full h-full object-cover"
                        muted
                        loop
                        playsInline
                        onError={(e) => {
                          console.error('Video load error for section', section.id)
                          e.target.style.display = 'none'
                        }}
                      />
                      <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
                        <FaFilm className="w-3 h-3" />
                        Video
                      </div>
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center gap-2">
                        <button
                          onClick={() => handlePreview(currentImage)}
                          className="opacity-0 group-hover:opacity-100 bg-white text-gray-900 p-2 rounded-lg hover:bg-gray-100 transition-all"
                        >
                          <FaEye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMedia(section.id)}
                          disabled={isUploading}
                          className="opacity-0 group-hover:opacity-100 bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition-all disabled:opacity-50"
                        >
                          <FaTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : currentImage?.imageUrl ? (
                    <>
                      <img
                        src={currentImage.imageUrl}
                        alt={section.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error('Image load error for section', section.id)
                          e.target.style.display = 'none'
                        }}
                      />
                      <div className="absolute top-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
                        <FaImage className="w-3 h-3" />
                        Image
                      </div>
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center gap-2">
                        <button
                          onClick={() => handlePreview(currentImage)}
                          className="opacity-0 group-hover:opacity-100 bg-white text-gray-900 p-2 rounded-lg hover:bg-gray-100 transition-all"
                        >
                          <FaEye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMedia(section.id)}
                          disabled={isUploading}
                          className="opacity-0 group-hover:opacity-100 bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition-all disabled:opacity-50"
                        >
                          <FaTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                      <FaImage className="w-12 h-12 mb-2" />
                      <span className="text-xs">No media uploaded</span>
                    </div>
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                      <FaSpinner className="w-8 h-8 text-white animate-spin" />
                    </div>
                  )}
                </div>

                {/* Section Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 mb-1">{section.name}</h3>
                  <p className="text-sm text-gray-500 mb-4">{section.description}</p>

                  {/* Upload Button */}
                  <label className="block">
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => handleFileChange(section.id, e)}
                      disabled={isUploading}
                      className="hidden"
                    />
                    <div className={`w-full px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity text-center cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}`} style={{ backgroundColor: 'rgb(34, 197, 94)' }}>
                      {isUploading ? (
                        <>
                          <FaSpinner className="w-4 h-4 animate-spin" />
                          Uploading...
                        </>
                      ) : currentImage ? (
                        <>
                          <FaUpload className="w-4 h-4" />
                          Replace Media
                        </>
                      ) : (
                        <>
                          <FaUpload className="w-4 h-4" />
                          Upload Image/Video
                        </>
                      )}
                    </div>
                  </label>
                  <p className="text-xs text-gray-400 mt-2 text-center">
                    Images: max 5MB • Videos: max 50MB
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Category Management Section */}
        <div className="mt-8 space-y-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Category Management</h2>
          
          {/* Add Category Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                  <FaTag className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Add Category</h3>
                  <p className="text-sm text-gray-500">Create a new product category</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAddCategory(!showAddCategory)
                  setCategoryError('')
                  setCategorySuccess('')
                }}
                style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                className="px-6 py-2 text-white rounded-lg hover:bg-green-600 transition-colors font-medium"
              >
                {showAddCategory ? 'Cancel' : 'Add New Category'}
              </button>
            </div>

            {showAddCategory && (
              <div className="px-6 pb-6 border-t border-gray-200">
                <form onSubmit={handleAddCategory} className="space-y-4 mt-6">
                  <div>
                    <label htmlFor="categoryName" className="block text-sm font-medium text-gray-700 mb-2">
                      Category Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="categoryName"
                      value={categoryForm.name}
                      onChange={(e) => handleCategoryNameChange(e.target.value)}
                      placeholder="e.g., Badminton, Cricket"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                      style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="categorySlug" className="block text-sm font-medium text-gray-700 mb-2">
                      Slug (URL-friendly identifier)
                    </label>
                    <input
                      type="text"
                      id="categorySlug"
                      value={categoryForm.slug}
                      onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                      placeholder="e.g., badminton, cricket"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                      style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                    />
                    <p className="mt-1 text-xs text-gray-500">Leave empty to auto-generate from name</p>
                  </div>

                  <div>
                    <label htmlFor="categoryGroup" className="block text-sm font-medium text-gray-700 mb-2">
                      Category Group
                    </label>
                    <select
                      id="categoryGroup"
                      value={categoryForm.group}
                      onChange={(e) => setCategoryForm({ ...categoryForm, group: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                      style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                    >
                      <option value="other">Other</option>
                      <option value="team-sports">Team Sports</option>
                      <option value="racket-sports">Racket Sports</option>
                      <option value="precision-sports">Precision Sports</option>
                      <option value="aquatic-sports">Aquatic Sports</option>
                      <option value="fitness">Fitness</option>
                      <option value="outdoor">Outdoor</option>
                      <option value="seasonal">Seasonal</option>
                      <option value="action-sports">Action Sports</option>
                      <option value="motorsports">Motorsports</option>
                      <option value="digital">Digital</option>
                      <option value="mind-sports">Mind Sports</option>
                      <option value="martial-arts">Martial Arts</option>
                    </select>
                  </div>

                  {/* Icon Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category Icon
                    </label>
                    <div className="space-y-2">
                      {categoryForm.iconKey ? (
                        <div className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-300 rounded-lg">
                          <div className="w-10 h-10 flex items-center justify-center bg-white rounded-lg border border-gray-200">
                            {(() => {
                              try {
                                const IconComponent = iconMap[categoryForm.iconKey]
                                return IconComponent ? <IconComponent className="w-6 h-6 text-sportify-green" /> : null
                              } catch (error) {
                                console.warn(`Icon ${categoryForm.iconKey} failed to render:`, error)
                                return <FaTag className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                              }
                            })()}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">Selected Icon</p>
                            <p className="text-xs text-gray-500">{categoryForm.iconKey}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setCategoryForm({ ...categoryForm, iconKey: '' })
                              setShowIconPicker(false)
                            }}
                            className="text-red-600 hover:text-red-700"
                          >
                            <FaTimes className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowIconPicker(!showIconPicker)}
                          className="w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg transition-colors text-center"
                          style={{
                            '--hover-border-color': 'rgb(34, 197, 94)',
                            '--hover-bg-color': 'rgba(34, 197, 94, 0.1)'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
                            e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)'
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = ''
                            e.currentTarget.style.backgroundColor = ''
                          }}
                        >
                          <div className="flex items-center justify-center gap-2 text-gray-600">
                            <FaTag className="w-5 h-5" />
                            <span className="text-sm font-medium">Select an Icon</span>
                          </div>
                        </button>
                      )}
                      
                      {showIconPicker && (
                        <div className="border border-gray-300 rounded-lg bg-white p-4 max-h-96 overflow-hidden flex flex-col">
                          {/* Search Bar */}
                          <div className="relative mb-4">
                            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                              type="text"
                              placeholder="Search icons..."
                              value={iconSearchQuery}
                              onChange={(e) => setIconSearchQuery(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                              style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                              onFocus={(e) => {
                                e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                                e.target.style.borderColor = 'transparent'
                              }}
                              onBlur={(e) => {
                                e.target.style.boxShadow = ''
                                e.target.style.borderColor = ''
                              }}
                            />
                          </div>
                          
                          {/* Icons Grid */}
                          <div className="flex-1 overflow-y-auto">
                            <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-12 gap-3">
                              {getFilteredIcons().map((iconKey) => {
                                const IconComponent = iconMap[iconKey]
                                if (!IconComponent) return null
                                
                                try {
                                  return (
                                    <button
                                      key={iconKey}
                                      type="button"
                                      onClick={() => handleIconSelect(iconKey)}
                                      className={`p-2 rounded-lg border-2 transition-all hover:scale-110 ${
                                        categoryForm.iconKey === iconKey
                                          ? 'border-gray-200'
                                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                      }`}
                                      style={
                                        categoryForm.iconKey === iconKey
                                          ? { borderColor: 'rgb(34, 197, 94)', backgroundColor: 'rgba(34, 197, 94, 0.1)' }
                                          : {}
                                      }
                                      title={iconKey}
                                    >
                                      <IconComponent className="w-6 h-6 text-gray-700 mx-auto" />
                                    </button>
                                  )
                                } catch (error) {
                                  console.warn(`Icon ${iconKey} failed to render:`, error)
                                  return null
                                }
                              })}
                            </div>
                            {getFilteredIcons().length === 0 && (
                              <div className="text-center py-8 text-gray-500">
                                <p className="text-sm">No icons found matching "{iconSearchQuery}"</p>
                              </div>
                            )}
                          </div>
                          
                          {/* Close Button */}
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <button
                              type="button"
                              onClick={() => {
                                setShowIconPicker(false)
                                setIconSearchQuery('')
                              }}
                              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                            >
                              Close Icon Picker
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-gray-500">Choose an icon to represent this category</p>
                  </div>

                  <div>
                    <label htmlFor="categoryDescription" className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      id="categoryDescription"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                      placeholder="Brief description of this category..."
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                      style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                      onFocus={(e) => {
                        e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                        e.target.style.borderColor = 'transparent'
                      }}
                      onBlur={(e) => {
                        e.target.style.boxShadow = ''
                        e.target.style.borderColor = ''
                      }}
                    />
                  </div>

                  {categoryError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{categoryError}</p>
                    </div>
                  )}

                  {categorySuccess && (
                    <div className="p-3 rounded-lg border" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgb(34, 197, 94)' }}>
                      <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>{categorySuccess}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={categoryLoading || !categoryForm.name.trim()}
                    style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                    className="w-full px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {categoryLoading ? 'Submitting...' : 'Submit Category'}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Delete Category Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                  <FaTag className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Category</h3>
                  <p className="text-sm text-gray-500">Remove existing categories</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowDeleteCategory(!showDeleteCategory)
                  setDeleteCategoryError('')
                  setDeleteCategorySuccess('')
                  setSelectedCategoriesToDelete([])
                  if (!showDeleteCategory) {
                    fetchCategoriesForDelete()
                  }
                }}
                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
              >
                {showDeleteCategory ? 'Cancel' : 'Delete Category'}
              </button>
            </div>

            {showDeleteCategory && (
              <div className="px-6 pb-6 border-t border-gray-200">
                <div className="space-y-4 mt-6">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Select Categories to Delete <span className="text-red-500">*</span>
                      </label>
                      {availableCategories.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSelectAll}
                          className="text-sm text-sportify-green hover:underline"
                        >
                          {selectedCategoriesToDelete.length === availableCategories.length ? 'Deselect All' : 'Select All'}
                        </button>
                      )}
                    </div>
                    <div className="border border-gray-300 rounded-lg max-h-64 overflow-y-auto">
                      {loadingCategoriesForDelete ? (
                        <div className="p-4 text-center">
                          <FaSpinner className="w-6 h-6 animate-spin mx-auto mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                          <p className="text-sm text-gray-500">Loading categories...</p>
                        </div>
                      ) : availableCategories.length === 0 ? (
                        <div className="p-4 text-center">
                          <p className="text-sm text-gray-500">No categories available to delete</p>
                        </div>
                      ) : (
                        <div className="divide-y divide-gray-200">
                          {availableCategories.map((cat) => {
                            const isSelected = selectedCategoriesToDelete.includes(cat.slug)
                            const isHardcoded = cat.isHardcoded === true
                            return (
                              <label
                                key={cat.slug || cat.name}
                                className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleCategoryToggle(cat.slug)}
                                  className="w-4 h-4 text-red-600 border-gray-300 rounded focus:ring-red-500"
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-gray-900">{cat.name}</span>
                                    {isHardcoded && (
                                      <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full">
                                        System
                                      </span>
                                    )}
                                  </div>
                                  {cat.description && (
                                    <span className="text-xs text-gray-500 block mt-1">{cat.description}</span>
                                  )}
                                </div>
                              </label>
                            )
                          })}
                        </div>
                      )}
                    </div>
                    {selectedCategoriesToDelete.length > 0 && (
                      <p className="mt-2 text-sm text-gray-600">
                        {selectedCategoriesToDelete.length} category(ies) selected
                      </p>
                    )}
                  </div>

                  {deleteCategoryError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{deleteCategoryError}</p>
                    </div>
                  )}

                  {deleteCategorySuccess && (
                    <div className="p-3 rounded-lg border" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgb(34, 197, 94)' }}>
                      <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>{deleteCategorySuccess}</p>
                    </div>
                  )}

                  <button
                    onClick={handleDeleteCategory}
                    disabled={deleteCategoryLoading || selectedCategoriesToDelete.length === 0 || availableCategories.length === 0}
                    className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:opacity-90 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {deleteCategoryLoading 
                      ? `Deleting ${selectedCategoriesToDelete.length} category(ies)...` 
                      : `Delete ${selectedCategoriesToDelete.length > 0 ? `${selectedCategoriesToDelete.length} ` : ''}Category${selectedCategoriesToDelete.length !== 1 ? 'ies' : ''}`}
                  </button>

                  <p className="text-xs text-red-600 text-center">
                    Warning: This action cannot be undone. The category will be permanently removed.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Charity Management Section */}
          <div className="mt-8 space-y-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Charity Management</h2>

            {/* Add Charity Card */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="p-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                    <FaHeart className="w-6 h-6" style={{ color: 'rgb(34, 197, 94)' }} />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Add Charity</h3>
                    <p className="text-sm text-gray-500">Add a new charity organization for donations</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowAddCharity(!showAddCharity)
                    setShowEditCharity(false)
                    setEditingCharity(null)
                    setCharityForm({
                      name: '',
                      description: '',
                      website: '',
                      contactEmail: '',
                      image: null,
                      imagePreview: null
                    })
                    setCharityError('')
                    setCharitySuccess('')
                  }}
                  style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                  className="px-6 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium"
                >
                  {showAddCharity ? 'Cancel' : 'Add Charity'}
                </button>
              </div>

              {showAddCharity && (
                <div className="px-6 pb-6 border-t border-gray-200">
                  <form onSubmit={handleCharitySubmit} className="space-y-4 mt-6">
                    <div>
                      <label htmlFor="charityName" className="block text-sm font-medium text-gray-700 mb-2">
                        Charity Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="charityName"
                        type="text"
                        value={charityForm.name}
                        onChange={(e) => setCharityForm({ ...charityForm, name: e.target.value })}
                        placeholder="e.g., Sports for All Foundation"
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="charityDescription" className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        id="charityDescription"
                        value={charityForm.description}
                        onChange={(e) => setCharityForm({ ...charityForm, description: e.target.value })}
                        placeholder="Brief description of the charity..."
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="charityWebsite" className="block text-sm font-medium text-gray-700 mb-2">
                        Website
                      </label>
                      <input
                        id="charityWebsite"
                        type="url"
                        value={charityForm.website}
                        onChange={(e) => setCharityForm({ ...charityForm, website: e.target.value })}
                        placeholder="https://example.com"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="charityEmail" className="block text-sm font-medium text-gray-700 mb-2">
                        Contact Email
                      </label>
                      <input
                        id="charityEmail"
                        type="email"
                        value={charityForm.contactEmail}
                        onChange={(e) => setCharityForm({ ...charityForm, contactEmail: e.target.value })}
                        placeholder="contact@charity.org"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="charityImage" className="block text-sm font-medium text-gray-700 mb-2">
                        Charity Image
                      </label>
                      <input
                        id="charityImage"
                        type="file"
                        accept="image/*"
                        onChange={handleCharityImageChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                      {charityForm.imagePreview && (
                        <div className="mt-2">
                          <img
                            src={charityForm.imagePreview}
                            alt="Preview"
                            className="w-32 h-32 object-cover rounded-lg border border-gray-300"
                          />
                        </div>
                      )}
                    </div>

                    {charityError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">{charityError}</p>
                      </div>
                    )}

                    {charitySuccess && (
                      <div className="p-3 rounded-lg border" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgb(34, 197, 94)' }}>
                        <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>{charitySuccess}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={charityLoading || !charityForm.name.trim()}
                      style={{ backgroundColor: 'rgb(34, 197, 94)' }}
                      className="w-full px-4 py-2 text-white rounded-lg hover:opacity-90 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {charityLoading ? 'Submitting...' : 'Submit Charity'}
                    </button>
                  </form>
                </div>
              )}

              {/* Edit Charity Form */}
              {showEditCharity && editingCharity && (
                <div className="px-6 pb-6 border-t border-gray-200">
                  <form onSubmit={handleCharitySubmit} className="space-y-4 mt-6">
                    <div>
                      <label htmlFor="editCharityName" className="block text-sm font-medium text-gray-700 mb-2">
                        Charity Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="editCharityName"
                        type="text"
                        value={charityForm.name}
                        onChange={(e) => setCharityForm({ ...charityForm, name: e.target.value })}
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="editCharityDescription" className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                      </label>
                      <textarea
                        id="editCharityDescription"
                        value={charityForm.description}
                        onChange={(e) => setCharityForm({ ...charityForm, description: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="editCharityWebsite" className="block text-sm font-medium text-gray-700 mb-2">
                        Website
                      </label>
                      <input
                        id="editCharityWebsite"
                        type="url"
                        value={charityForm.website}
                        onChange={(e) => setCharityForm({ ...charityForm, website: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="editCharityEmail" className="block text-sm font-medium text-gray-700 mb-2">
                        Contact Email
                      </label>
                      <input
                        id="editCharityEmail"
                        type="email"
                        value={charityForm.contactEmail}
                        onChange={(e) => setCharityForm({ ...charityForm, contactEmail: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                    </div>

                    <div>
                      <label htmlFor="editCharityImage" className="block text-sm font-medium text-gray-700 mb-2">
                        Charity Image (Leave empty to keep current)
                      </label>
                      <input
                        id="editCharityImage"
                        type="file"
                        accept="image/*"
                        onChange={handleCharityImageChange}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:border-transparent"
                        style={{ '--tw-ring-color': 'rgb(34, 197, 94)' }}
                        onFocus={(e) => {
                          e.target.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                          e.target.style.borderColor = 'transparent'
                        }}
                        onBlur={(e) => {
                          e.target.style.boxShadow = ''
                          e.target.style.borderColor = ''
                        }}
                      />
                      {charityForm.imagePreview && (
                        <div className="mt-2">
                          <img
                            src={charityForm.imagePreview}
                            alt="Preview"
                            className="w-32 h-32 object-cover rounded-lg border border-gray-300"
                          />
                        </div>
                      )}
                    </div>

                    {charityError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">{charityError}</p>
                      </div>
                    )}

                    {charitySuccess && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <p className="text-sm text-green-600">{charitySuccess}</p>
                      </div>
                    )}

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditCharity(false)
                          setEditingCharity(null)
                          setCharityForm({
                            name: '',
                            description: '',
                            website: '',
                            contactEmail: '',
                            image: null,
                            imagePreview: null
                          })
                        }}
                        className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={charityLoading || !charityForm.name.trim()}
                        className="flex-1 px-4 py-2 bg-sportify-green text-white rounded-lg hover:opacity-90 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {charityLoading ? 'Updating...' : 'Update Charity'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* List Charities Card */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Manage Charities</h3>
                {loadingCharities ? (
                  <div className="text-center py-8">
                    <FaSpinner className="w-6 h-6 animate-spin mx-auto mb-2" style={{ color: 'rgb(34, 197, 94)' }} />
                    <p className="text-sm text-gray-500">Loading charities...</p>
                  </div>
                ) : charities.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <p>No charities found. Add your first charity above.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {charities.map((charity) => {
                      // Image URL is already processed in fetchCharities
                      const imageUrl = charity.imageUrl || null
                      
                      // Debug logging
                      if (!imageUrl) {
                        console.warn('Charity has no imageUrl:', {
                          name: charity.name,
                          _id: charity._id,
                          charity: charity
                        })
                      }
                      
                      return (
                        <div
                          key={charity._id}
                          className="flex items-start gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                          {/* Charity Image */}
                          <div className="flex-shrink-0 relative">
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={charity.name || 'Charity'}
                                className="w-20 h-20 object-cover rounded-lg border border-gray-300"
                                onLoad={() => {
                                  console.log('Charity image loaded successfully:', imageUrl, charity.name)
                                }}
                                onError={(e) => {
                                  console.error('Failed to load charity image:', {
                                    imageUrl,
                                    charityName: charity.name,
                                    charityId: charity._id,
                                    fullCharity: charity
                                  })
                                  e.target.style.display = 'none'
                                  // Show placeholder if image fails
                                  const placeholder = e.target.parentElement.querySelector('.charity-placeholder')
                                  if (placeholder) placeholder.style.display = 'flex'
                                }}
                              />
                            ) : null}
                            {/* Placeholder if no image or image fails */}
                            <div 
                              className={`charity-placeholder w-20 h-20 rounded-lg border border-gray-300 bg-gray-100 flex items-center justify-center ${imageUrl ? 'hidden' : 'flex'}`}
                            >
                              <FaHeart className="w-8 h-8 text-gray-400" />
                            </div>
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900 mb-1">{charity.name}</h4>
                            {charity.description && (
                              <p className="text-sm text-gray-600 mb-2">{charity.description}</p>
                            )}
                            <div className="flex flex-wrap gap-4 text-xs text-gray-500">
                              {charity.website && (
                                <span>Website: {charity.website}</span>
                              )}
                              {charity.contactEmail && (
                                <span>Email: {charity.contactEmail}</span>
                              )}
                              <span className={`px-2 py-1 rounded-full ${
                                charity.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                              }`}>
                                {charity.status || 'active'}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleEditCharity(charity)}
                              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteCharity(charity._id)}
                              disabled={charityLoading}
                              className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* AI Training Section */}
        <div className="mt-8 space-y-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">AI Model Training</h2>
          
          {/* AI Training Toggle Card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Sports AI Model Training</h3>
                  <p className="text-sm text-gray-500">Train and improve sports-only detection model to verify sports equipment images</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowAITraining(!showAITraining)
                  if (!showAITraining) {
                    fetchTrainingData()
                  }
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                {showAITraining ? 'Hide Training' : 'Open Training'}
              </button>
            </div>
          </div>

          {showAITraining && (
            <div className="space-y-6">
              {/* Upload Training Images */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Training Images</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Image Label *</label>
                    <select
                      value={trainingImageLabel}
                      onChange={(e) => setTrainingImageLabel(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      disabled={uploadingTrainingImage}
                    >
                      <option value="sports">Sports (Correct)</option>
                      <option value="non-sports">Non-Sports (Incorrect)</option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      {trainingImageLabel === 'sports' 
                        ? 'Upload images that contain sports equipment ONLY (cricket bat, tennis racket, football, etc.)' 
                        : 'Upload images that do NOT contain sports items (for training the model to reject them)'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Upload Images * (Multiple files supported)</label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleTrainingImageUpload}
                      disabled={uploadingTrainingImage}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:opacity-50"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Select one or more images to upload. All selected images will be labeled as "{trainingImageLabel}".
                    </p>
                  </div>

                  {uploadingTrainingImage && uploadProgress.total > 0 && (
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-blue-800 font-medium">
                          Uploading {uploadProgress.current} of {uploadProgress.total} images...
                        </p>
                        <span className="text-sm text-blue-600">
                          {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-blue-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {trainingError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{trainingError}</p>
                    </div>
                  )}

                  {trainingSuccess && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-600">{trainingSuccess}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Training Data List */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Training Data</h3>
                  <div className="flex gap-2">
                    <select
                      value={filterLabel}
                      onChange={(e) => setFilterLabel(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="all">All Labels</option>
                      <option value="sports">Sports</option>
                      <option value="non-sports">Non-Sports</option>
                    </select>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="all">All Status</option>
                      <option value="approved">Approved (Auto-approved)</option>
                      <option value="rejected">Rejected</option>
                      <option value="pending">Pending</option>
                      {showUsedForTraining && <option value="used_for_training">Used for Training</option>}
                    </select>
                    <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showUsedForTraining}
                        onChange={(e) => {
                          setShowUsedForTraining(e.target.checked)
                          // Refetch data when toggling
                          setTimeout(() => fetchTrainingData(), 100)
                        }}
                        className="rounded"
                      />
                      <span>Show Used</span>
                    </label>
                    <button
                      onClick={fetchTrainingData}
                      disabled={loadingTrainingData}
                      className="px-4 py-1 bg-purple-600 text-white rounded-lg hover:bg-purple-700 text-sm disabled:opacity-50"
                    >
                      {loadingTrainingData ? 'Loading...' : 'Refresh'}
                    </button>
                  </div>
                </div>

                {loadingTrainingData ? (
                  <div className="text-center py-8">
                    <FaSpinner className="w-8 h-8 animate-spin mx-auto text-purple-600" />
                    <p className="text-gray-500 mt-2">Loading training data...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {trainingData
                      .filter(item => {
                        if (filterLabel !== 'all' && item.label !== filterLabel) return false
                        if (filterStatus !== 'all' && item.status !== filterStatus) return false
                        return true
                      })
                      .map((item) => (
                        <div key={item._id} className="border border-gray-200 rounded-lg p-4">
                          <div className="relative w-full h-32 bg-gray-100 rounded-lg mb-2 overflow-hidden">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt="Training"
                                className="w-full h-32 object-cover rounded-lg"
                                onError={(e) => {
                                  console.error('Image load error:', item.imageUrl)
                                  e.target.style.display = 'none'
                                  e.target.nextSibling.style.display = 'flex'
                                }}
                              />
                            ) : null}
                            <div 
                              className={`w-full h-32 flex items-center justify-center text-gray-400 ${item.imageUrl ? 'hidden' : 'flex'}`}
                            >
                              <FaImage className="w-8 h-8" />
                              <span className="ml-2 text-sm">No image</span>
                            </div>
                          </div>
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                item.label === 'sports' 
                                  ? 'bg-green-100 text-green-700' 
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {item.label === 'sports' ? 'Sports' : 'Non-Sports'}
                              </span>
                              <span className={`px-2 py-1 rounded text-xs ${
                                item.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                                item.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                'bg-yellow-100 text-yellow-700'
                              }`}>
                                {item.status}
                              </span>
                            </div>
                            {item.category && (
                              <p className="text-xs text-gray-500">Category: {item.category}</p>
                            )}
                            {item.detectedObjects && item.detectedObjects.length > 0 && (
                              <p className="text-xs text-gray-500">
                                Detected: {item.detectedObjects.slice(0, 2).map(obj => obj.class).join(', ')}
                              </p>
                            )}
                            {item.isIncorrectVerification && (
                              <p className="text-xs text-orange-600 font-semibold mt-1">
                                ⚠️ AI Mistake - Admin Corrected
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-xs text-gray-400 mt-1 italic">{item.notes}</p>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {trainingData.length === 0 && !loadingTrainingData && (
                  <div className="text-center py-8 text-gray-500">
                    <p>No training data found. Upload images to start training.</p>
                  </div>
                )}
              </div>

              {/* Retrain Model */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Retrain Sports Detection Model</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Retrain the sports-only detection model with all approved training data (including your corrections). This will improve the model's accuracy in detecting and verifying sports equipment images.
                </p>
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800 mb-2">
                    <strong>Auto-Approval:</strong> All training data is automatically approved. When you correct AI mistakes, those corrections are immediately used for training.
                  </p>
                  <p className="text-sm text-blue-800">
                    <strong>Sports Classes:</strong> cricket bat, tennis racket, football, basketball, baseball bat, sports ball, skateboard, surfboard, and other sports equipment.
                  </p>
                </div>
                {retrainError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">{retrainError}</p>
                  </div>
                )}
                {retrainSuccess && (
                  <div className="mb-4 p-3 rounded-lg border" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', borderColor: 'rgb(34, 197, 94)' }}>
                    <p className="text-sm" style={{ color: 'rgb(34, 197, 94)' }}>{retrainSuccess}</p>
                  </div>
                )}
                {modelInfo && (
                  <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm font-semibold text-gray-900 mb-2">Current Model Info:</p>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p><strong>Version:</strong> {modelInfo.version}</p>
                      <p><strong>Type:</strong> {modelInfo.hasCustomModel ? 'Custom Trained' : 'Pre-trained YOLO11n'}</p>
                      <p><strong>Path:</strong> {modelInfo.modelPath}</p>
                      {modelInfo.totalImages > 0 && (
                        <p><strong>Training Images:</strong> {modelInfo.totalImages}</p>
                      )}
                    </div>
                  </div>
                )}
                <button
                  onClick={handleRetrainModel}
                  disabled={retrainingModel || trainingData.filter(t => t.status === 'approved').length === 0}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {retrainingModel ? (
                    <>
                      <FaSpinner className="w-4 h-4 animate-spin inline mr-2" />
                      Retraining...
                    </>
                  ) : (
                    `Retrain Model (${trainingData.filter(t => t.status === 'approved').length} approved images)`
                  )}
                </button>
                <p className="text-xs text-gray-500 mt-2">
                  Note: After retraining, images will be marked as "used_for_training" and hidden from this list by default.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {previewMedia && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"
          onClick={() => {
            setPreviewMedia(null)
            setPreviewMediaType(null)
          }}
        >
          <div className="relative max-w-6xl max-h-[90vh] p-4">
            <button
              onClick={() => {
                setPreviewMedia(null)
                setPreviewMediaType(null)
              }}
              className="absolute top-4 right-4 bg-white text-gray-900 p-2 rounded-lg hover:bg-gray-100 z-10"
            >
              <FaTimes className="w-5 h-5" />
            </button>
            {previewMediaType === 'video' ? (
              <video
                src={previewMedia}
                controls
                autoPlay
                className="max-w-full max-h-[90vh] rounded-lg"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={previewMedia}
              alt="Preview"
              className="max-w-full max-h-[90vh] rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminDynamicStore
