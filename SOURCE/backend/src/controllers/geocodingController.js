const axios = require('axios')
const { ok, error } = require('../utils/response')

// Geocode an address using Nominatim (OpenStreetMap)
const geocode = async (req, res) => {
  try {
    const { address } = req.query

    if (!address || typeof address !== 'string' || address.trim() === '') {
      return error(res, 400, 'Address is required')
    }

    // Use Nominatim API to geocode the address
    const nominatimUrl = `https://nominatim.openstreetmap.org/search`
    const params = {
      q: address.trim(),
      format: 'json',
      limit: 1,
      addressdetails: 1,
    }

    // Add User-Agent header (required by Nominatim usage policy)
    const response = await axios.get(nominatimUrl, {
      params,
      headers: {
        'User-Agent': 'SPORTIFY-Delivery-Tracking/1.0 (contact: support@sportify.com)',
      },
      timeout: 10000, // 10 second timeout
    })

    if (response.data && response.data.length > 0) {
      const result = response.data[0]
      ok(res, {
        lat: parseFloat(result.lat),
        lon: parseFloat(result.lon),
        displayName: result.display_name,
        address: result.address || {},
      })
    } else {
      error(res, 404, 'Address not found')
    }
  } catch (err) {
    console.error('Geocoding error:', err)
    if (err.response) {
      error(res, err.response.status || 500, 'Geocoding service error')
    } else if (err.request) {
      error(res, 503, 'Geocoding service unavailable')
    } else {
      error(res, 500, 'Failed to geocode address')
    }
  }
}

module.exports = { geocode }

