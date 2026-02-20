const express = require('express')
const { auth, allowRoles } = require('../middlewares/auth')
const c = require('../controllers/eventsController')
const r = express.Router()
r.get('/', c.list)
r.get('/featured', c.featured)
r.get('/featured/list', c.getFeaturedEventsList) // Public endpoint for homepage
r.get('/upcoming/list', c.getUpcomingEventsList) // Public endpoint for homepage
r.get('/sync/live', c.syncLive)
r.get('/ticketmaster/:categorySlug', c.getTicketmasterEvents) // Public endpoint - no auth required
r.get('/:id', c.getById)
r.post('/', auth, allowRoles('admin', 'seller'), c.create)
r.put('/:id', auth, allowRoles('admin', 'seller'), c.update)
r.delete('/:id', auth, allowRoles('admin', 'seller'), c.remove)
module.exports = r
