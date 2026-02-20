const Event = require('../models/Event')
const { ok, created, error } = require('../utils/response')
const { getEventsByCategory, isValidCategory } = require('../utils/ticketmaster')
const { getFeaturedEvents, getAllUpcomingEvents } = require('../utils/mockEvents')
const list = async (req, res) => {
  const { category, status, search, featured, page = 1, limit = 20, sortBy = 'date', sortOrder = 'asc' } = req.query
  const q = {}
  if (category) q.category = category
  if (status) q.status = status
  if (featured) q.featured = String(featured) === 'true'
  if (search) q.$or = [{ title: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }]
  const skip = (Number(page) - 1) * Number(limit)
  const sort = { [sortBy]: sortOrder === 'asc' ? 1 : -1 }
  const [events, total] = await Promise.all([
    Event.find(q).sort(sort).skip(skip).limit(Number(limit)).lean(),
    Event.countDocuments(q)
  ])
  ok(res, { events, pagination: { page: Number(page), pages: Math.ceil(total / Number(limit)), total } })
}
const getById = async (req, res) => {
  const idOrUrl = decodeURIComponent(req.params.id)
  let event = null
  event = await Event.findById(idOrUrl).lean().catch(() => null)
  if (!event) {
    event = await Event.findOne({ externalUrl: idOrUrl }).lean()
  }
  if (!event) return error(res, 404, 'Not found')
  ok(res, { event })
}
const featured = async (req, res) => {
  const events = await Event.find({ featured: true }).sort({ date: 1 }).limit(10).lean()
  ok(res, { events })
}
const create = async (req, res) => {
  const event = await Event.create(req.body)
  created(res, { event })
}
const update = async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true }).lean()
  if (!event) return error(res, 404, 'Not found')
  ok(res, { event })
}
const remove = async (req, res) => {
  const event = await Event.findByIdAndDelete(req.params.id).lean()
  if (!event) return error(res, 404, 'Not found')
  ok(res, { deleted: true })
}
const syncLive = async (req, res) => {
  const { category, limit = 10, source = 'local' } = req.query
  const q = {}
  if (category) q.category = category
  const events = await Event.find(q).sort({ createdAt: -1 }).limit(Number(limit)).lean()
  ok(res, { events, source })
}

/**
 * Get Ticketmaster events by category slug
 * GET /api/events/ticketmaster/:categorySlug
 */
const getTicketmasterEvents = async (req, res) => {
  try {
    const { categorySlug } = req.params
    
    // Sanitize category slug
    const sanitizedSlug = categorySlug.toLowerCase().trim()
    
    // Validate category
    if (!isValidCategory(sanitizedSlug)) {
      const { ticketmasterCategoryMap } = require('../utils/ticketmaster')
      return error(res, 400, `Invalid category: ${categorySlug}. Available categories: ${Object.keys(ticketmasterCategoryMap).join(', ')}`)
    }
    
    // Fetch events with caching
    const events = await getEventsByCategory(sanitizedSlug)
    
    // Handle empty results
    if (!events || events.length === 0) {
      return ok(res, { 
        events: [],
        message: `No upcoming events found for ${categorySlug}`,
        category: sanitizedSlug
      })
    }
    
    ok(res, { 
      events,
      count: events.length,
      category: sanitizedSlug
    })
  } catch (err) {
    console.error('Error fetching Ticketmaster events:', err)
    return error(res, 500, err.message || 'Failed to fetch events from Ticketmaster')
  }
}

/**
 * Get featured events (for homepage)
 * GET /api/events/featured/list
 */
const getFeaturedEventsList = async (req, res) => {
  try {
    const featured = getFeaturedEvents()
    ok(res, { events: featured })
  } catch (err) {
    console.error('Error fetching featured events:', err)
    return error(res, 500, err.message || 'Failed to fetch featured events')
  }
}

/**
 * Get all upcoming events (for homepage)
 * GET /api/events/upcoming/list
 */
const getUpcomingEventsList = async (req, res) => {
  try {
    const { limit = 12 } = req.query
    const events = getAllUpcomingEvents().slice(0, Number(limit))
    ok(res, { events, count: events.length })
  } catch (err) {
    console.error('Error fetching upcoming events:', err)
    return error(res, 500, err.message || 'Failed to fetch upcoming events')
  }
}

module.exports = { list, getById, featured, create, update, remove, syncLive, getTicketmasterEvents, getFeaturedEventsList, getUpcomingEventsList }
