const { ok, created, error } = require('../utils/response')
const Category = require('../models/Category')

const categories = [
  { 
    slug: 'football-soccer', 
    name: 'Football & Soccer', 
    group: 'team-sports', 
    icon: 'FaFutbol', 
    order: 1,
    description: 'Cleats, balls, jerseys, and soccer gear'
  },
  { 
    slug: 'basketball', 
    name: 'Basketball', 
    group: 'team-sports', 
    icon: 'FaBasketballBall', 
    order: 2,
    description: 'Basketballs, hoops, shoes, and apparel'
  },
  { 
    slug: 'baseball-softball', 
    name: 'Baseball & Softball', 
    group: 'team-sports', 
    icon: 'FaBaseballBall', 
    order: 3,
    description: 'Bats, gloves, helmets, and equipment'
  },
  { 
    slug: 'volleyball', 
    name: 'Volleyball', 
    group: 'team-sports', 
    icon: 'FaVolleyballBall', 
    order: 4,
    description: 'Volleyballs, nets, knee pads, and shoes'
  },
  { 
    slug: 'american-football', 
    name: 'American Football', 
    group: 'team-sports', 
    icon: 'FaFootballBall', 
    order: 5,
    description: 'Helmets, pads, footballs, and training gear'
  },
  { 
    slug: 'hockey', 
    name: 'Hockey', 
    group: 'team-sports', 
    icon: 'FaHockeyPuck', 
    order: 6,
    description: 'Ice & field hockey sticks, skates, and protective gear'
  },
  { 
    slug: 'tennis', 
    name: 'Tennis', 
    group: 'racket-sports', 
    icon: 'GiTennisRacket', 
    order: 7,
    description: 'Racquets, balls, strings, and tennis apparel'
  },
  { 
    slug: 'golf', 
    name: 'Golf', 
    group: 'precision-sports', 
    icon: 'FaGolfBall', 
    order: 8,
    description: 'Clubs, balls, bags, and golf accessories'
  },
  { 
    slug: 'swimming', 
    name: 'Swimming', 
    group: 'aquatic-sports', 
    icon: 'FaSwimmer', 
    order: 9,
    description: 'Swimwear, goggles, caps, and training equipment'
  },
  { 
    slug: 'running', 
    name: 'Running', 
    group: 'fitness', 
    icon: 'FaRunning', 
    order: 10,
    description: 'Running shoes, apparel, track gear, and accessories'
  },
  { 
    slug: 'cycling', 
    name: 'Cycling', 
    group: 'fitness', 
    icon: 'FaBicycle', 
    order: 11,
    description: 'Bikes, helmets, apparel, and cycling accessories'
  },
  { 
    slug: 'fitness-training', 
    name: 'Fitness & Training', 
    group: 'fitness', 
    icon: 'FaDumbbell', 
    order: 12,
    description: 'Weights, equipment, apparel, and supplements'
  },
  { 
    slug: 'outdoor-adventure', 
    name: 'Outdoor & Adventure', 
    group: 'outdoor', 
    icon: 'FaBiking', 
    order: 13,
    description: 'Hiking, camping, climbing, and outdoor gear'
  },
  { 
    slug: 'winter-sports', 
    name: 'Winter Sports', 
    group: 'seasonal', 
    icon: 'FaSkiing', 
    order: 14,
    description: 'Skiing, snowboarding, ice skating equipment'
  },
  { 
    slug: 'skateboarding', 
    name: 'Skateboarding', 
    group: 'action-sports', 
    icon: 'GiSkateboard', 
    order: 15,
    description: 'Skateboards, protective gear, and apparel'
  },
  { 
    slug: 'motorsports', 
    name: 'Motorsports', 
    group: 'motorsports', 
    icon: 'FaCar', 
    order: 16,
    description: 'Racing gear, helmets, and automotive equipment'
  },
  { 
    slug: 'esports-gaming', 
    name: 'Esports & Gaming', 
    group: 'digital', 
    icon: 'FaGamepad', 
    order: 17,
    description: 'Gaming chairs, peripherals, and team apparel'
  },
  { 
    slug: 'mind-sports', 
    name: 'Mind Sports', 
    group: 'mind-sports', 
    icon: 'FaChess', 
    order: 18,
    description: 'Chess, cards, board games, and accessories'
  },
  { 
    slug: 'combat-sports', 
    name: 'Combat Sports', 
    group: 'martial-arts', 
    icon: 'FaDice', 
    order: 19,
    description: 'Boxing, MMA, martial arts gear and apparel'
  },
  { 
    slug: 'water-sports', 
    name: 'Water Sports', 
    group: 'aquatic-sports', 
    icon: 'FaSkating', 
    order: 20,
    description: 'Surfing, kayaking, paddleboarding equipment'
  }
]

const list = async (req, res) => {
  try {
    const { dbOnly, all } = req.query // Query parameters
    
    // Get approved categories from database
    const dbCategories = await Category.find({ status: 'approved' }).sort({ order: 1 }).lean()
    const dbSlugs = new Set(dbCategories.map(c => c.slug))
    
    // If 'all' is true, return all categories (hardcoded + database) for deletion
    if (all === 'true' || all === true) {
      // Get deleted category slugs to filter them out
      const deletedSlugs = new Set((await Category.find({ status: 'deleted' }).select('slug').lean()).map(c => c.slug))
      
      // Get all hardcoded categories (excluding deleted ones and ones that exist in database)
      // We exclude database ones from hardcoded list to avoid duplicates
      const hardcodedList = categories
        .filter(c => !deletedSlugs.has(c.slug) && !dbSlugs.has(c.slug))
        .map(c => {
          const { icon, ...rest } = c
          return {
            ...rest,
            iconKey: icon,
            isHardcoded: true,
            inDatabase: false
          }
        })
      
      // Get database categories (only approved ones, not deleted)
      const dbCategoriesList = dbCategories.map(c => ({
        slug: c.slug,
        name: c.name,
        group: c.group,
        iconKey: c.iconKey,
        order: c.order,
        description: c.description,
        isHardcoded: false,
        inDatabase: true
      }))
      
      // Combine: database categories first (they override hardcoded), then hardcoded-only categories
      // This ensures all categories are shown without duplicates
      const allCategories = [...dbCategoriesList, ...hardcodedList].sort((a, b) => (a.order || 0) - (b.order || 0))
      
      console.log(`Returning ${allCategories.length} categories for deletion (${dbCategoriesList.length} from DB, ${hardcodedList.length} hardcoded-only)`)
      return ok(res, { categories: allCategories })
    }
    
    // If dbOnly is true, return only database categories (for deletion purposes)
    if (dbOnly === 'true' || dbOnly === true) {
      console.log('Fetching database-only categories. Found:', dbCategories.length)
      const dbCategoriesList = dbCategories.map(c => ({
        slug: c.slug,
        name: c.name,
        group: c.group,
        iconKey: c.iconKey,
        order: c.order,
        description: c.description
      }))
      return ok(res, { categories: dbCategoriesList })
    }
    
    // Merge with hardcoded categories (for backward compatibility)
    // Filter out deleted categories
    const deletedSlugs = new Set((await Category.find({ status: 'deleted' }).select('slug').lean()).map(c => c.slug))
    const hardcodedFiltered = categories.filter(c => !dbSlugs.has(c.slug) && !deletedSlugs.has(c.slug))
    
    // Combine and sort
    const allCategories = [
      ...hardcodedFiltered.map(c => {
        const { icon, ...rest } = c
        return { ...rest, iconKey: icon }
      }),
      ...dbCategories.map(c => ({
        slug: c.slug,
        name: c.name,
        group: c.group,
        iconKey: c.iconKey,
        order: c.order,
        description: c.description
      }))
    ].sort((a, b) => (a.order || 0) - (b.order || 0))
    
    ok(res, { categories: allCategories })
  } catch (e) {
    // Fallback to hardcoded categories on error (only if not dbOnly)
    if (req.query.dbOnly !== 'true') {
      const sorted = categories.slice().sort((a, b) => a.order - b.order)
      const payload = sorted.map((c) => {
        const { icon, ...rest } = c
        return { ...rest, iconKey: icon }
      })
      ok(res, { categories: payload })
    } else {
      ok(res, { categories: [] })
    }
  }
}

const create = async (req, res) => {
  try {
    const { name, slug, group, iconKey, description, order } = req.body
    
    // Validate required fields
    if (!name || !slug) {
      return error(res, 400, 'Name and slug are required')
    }
    
    // Generate slug from name if not provided
    const categorySlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    
    // Check if category with this slug already exists
    const existing = await Category.findOne({ slug: categorySlug })
    if (existing) {
      return error(res, 400, 'Category with this slug already exists')
    }
    
    // Get the highest order number and add 1
    const maxOrder = await Category.findOne().sort({ order: -1 }).select('order').lean()
    const nextOrder = order || ((maxOrder?.order || 0) + 1)
    
    // Create category - approved directly
    const category = await Category.create({
      slug: categorySlug,
      name,
      group: group || 'other',
      iconKey: iconKey || null,
      order: nextOrder,
      description: description || '',
      createdBy: req.user?.id || null,
      status: 'approved' // Categories are approved directly
    })
    
    created(res, { category: {
      _id: category._id,
      slug: category.slug,
      name: category.name,
      group: category.group,
      iconKey: category.iconKey,
      order: category.order,
      description: category.description,
      status: category.status
    }})
  } catch (e) {
    console.error('Create category error:', e)
    error(res, 500, 'Failed to create category')
  }
}

const deleteCategory = async (req, res) => {
  try {
    const { slug } = req.params
    
    if (!slug) {
      return error(res, 400, 'Category slug is required')
    }
    
    // Check if it's a hardcoded category
    const isHardcoded = categories.some(c => c.slug === slug)
    
    // Find the category in database
    const category = await Category.findOne({ slug })
    
    if (category) {
      // Category exists in database - delete it
      await Category.findOneAndDelete({ slug })
      
      return ok(res, { 
        message: 'Category deleted successfully', 
        category: {
          _id: category._id,
          slug: category.slug,
          name: category.name
        },
        wasHardcoded: isHardcoded
      })
    } else if (isHardcoded) {
      // Hardcoded category not in database - create a "deleted" record to hide it
      try {
        const deletedCategory = await Category.create({
          slug: slug,
          name: categories.find(c => c.slug === slug)?.name || slug,
          group: categories.find(c => c.slug === slug)?.group || 'other',
          iconKey: null,
          order: 9999,
          description: 'Deleted system category',
          status: 'deleted' // Mark as deleted to hide from lists
        })
        
        return ok(res, { 
          message: 'System category marked as deleted. It will no longer appear in category lists.', 
          category: {
            _id: deletedCategory._id,
            slug: deletedCategory.slug,
            name: deletedCategory.name
          },
          wasHardcoded: true
        })
      } catch (createError) {
        // If category already exists with deleted status, just return success
        if (createError.code === 11000) {
          const existing = await Category.findOne({ slug: slug, status: 'deleted' })
          if (existing) {
            return ok(res, { 
              message: 'Category is already marked as deleted', 
              category: {
                _id: existing._id,
                slug: existing.slug,
                name: existing.name
              }
            })
          }
        }
        throw createError
      }
    } else {
      // Category doesn't exist in database and is not hardcoded
      return error(res, 404, 'Category not found')
    }
  } catch (e) {
    console.error('Delete category error:', e)
    error(res, 500, 'Failed to delete category')
  }
}

module.exports = { list, create, deleteCategory }
