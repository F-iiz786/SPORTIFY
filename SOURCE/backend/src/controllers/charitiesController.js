const { ok, created, error } = require('../utils/response')
const Charity = require('../models/Charity')
const { filesToImages } = require('../utils/upload')

// Get all active charities (public endpoint)
const list = async (req, res) => {
  try {
    const charities = await Charity.find({ status: 'active' })
      .sort({ order: 1, createdAt: -1 })
      .select('name description imageUrl website contactEmail order')
      .lean()
    
    ok(res, { charities })
  } catch (e) {
    console.error('List charities error:', e)
    error(res, 500, 'Failed to fetch charities')
  }
}

// Get all charities (admin only - includes inactive)
const adminList = async (req, res) => {
  try {
    const charities = await Charity.find({ status: { $ne: 'deleted' } })
      .sort({ order: 1, createdAt: -1 })
      .populate('createdBy', 'fullName email')
      .lean()
    
    ok(res, { charities })
  } catch (e) {
    console.error('Admin list charities error:', e)
    error(res, 500, 'Failed to fetch charities')
  }
}

// Create charity (admin only)
const create = async (req, res) => {
  try {
    const { name, description, website, contactEmail, order } = req.body
    
    if (!name || !name.trim()) {
      return error(res, 400, 'Charity name is required')
    }
    
    // Check if charity with this name already exists
    const existing = await Charity.findOne({ 
      name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
      status: { $ne: 'deleted' }
    })
    if (existing) {
      return error(res, 400, 'Charity with this name already exists')
    }
    
    // Get the highest order number and add 1
    const maxOrder = await Charity.findOne().sort({ order: -1 }).select('order').lean()
    const nextOrder = order !== undefined ? Number(order) : ((maxOrder?.order || 0) + 1)
    
    // Handle image upload
    let imageUrl = ''
    if (req.file) {
      console.log('Charity image upload:', {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      })
      const images = filesToImages('charities', [req.file])
      if (images.length > 0) {
        imageUrl = images[0].url || images[0].path || ''
        console.log('Processed charity image URL:', imageUrl)
      }
    } else {
      console.log('No image file provided for charity creation')
    }
    
    const charity = await Charity.create({
      name: name.trim(),
      description: description || '',
      imageUrl,
      website: website || '',
      contactEmail: contactEmail || '',
      order: nextOrder,
      status: 'active',
      createdBy: req.user?.id || null
    })
    
    console.log('Created charity with imageUrl:', charity.imageUrl)
    created(res, { charity })
  } catch (e) {
    console.error('Create charity error:', e)
    error(res, 500, 'Failed to create charity')
  }
}

// Update charity (admin only)
const update = async (req, res) => {
  try {
    const { id } = req.params
    const { name, description, website, contactEmail, status, order } = req.body
    
    const charity = await Charity.findById(id)
    if (!charity) {
      return error(res, 404, 'Charity not found')
    }
    
    // Check if name is being changed and if it conflicts
    if (name && name.trim() !== charity.name) {
      const existing = await Charity.findOne({ 
        name: { $regex: new RegExp(`^${name.trim()}$`, 'i') },
        status: { $ne: 'deleted' },
        _id: { $ne: id }
      })
      if (existing) {
        return error(res, 400, 'Charity with this name already exists')
      }
    }
    
    // Handle image upload
    if (req.file) {
      console.log('Charity image update:', {
        filename: req.file.filename,
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      })
      const images = filesToImages('charities', [req.file])
      if (images.length > 0) {
        charity.imageUrl = images[0].url || images[0].path || charity.imageUrl
        console.log('Updated charity image URL:', charity.imageUrl)
      }
    }
    
    // Update fields
    if (name) charity.name = name.trim()
    if (description !== undefined) charity.description = description
    if (website !== undefined) charity.website = website
    if (contactEmail !== undefined) charity.contactEmail = contactEmail
    if (status && ['active', 'inactive'].includes(status)) charity.status = status
    if (order !== undefined) charity.order = Number(order)
    
    await charity.save()
    
    ok(res, { charity })
  } catch (e) {
    console.error('Update charity error:', e)
    error(res, 500, 'Failed to update charity')
  }
}

// Delete charity (admin only)
const remove = async (req, res) => {
  try {
    const { id } = req.params
    
    const charity = await Charity.findById(id)
    if (!charity) {
      return error(res, 404, 'Charity not found')
    }
    
    // Soft delete - mark as deleted
    charity.status = 'deleted'
    await charity.save()
    
    ok(res, { 
      message: 'Charity deleted successfully',
      charity: {
        _id: charity._id,
        name: charity.name
      }
    })
  } catch (e) {
    console.error('Delete charity error:', e)
    error(res, 500, 'Failed to delete charity')
  }
}

module.exports = {
  list,
  adminList,
  create,
  update,
  remove
}

