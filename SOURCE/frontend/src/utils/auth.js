import dummyCredentials from '../data/dummyCredentials.json'

/**
 * Validate user credentials against dummy data
 * @param {string} emailOrUsername - Email or username
 * @param {string} password - Password
 * @returns {object|null} - User object if valid, null otherwise
 */
export const validateCredentials = (emailOrUsername, password) => {
  const user = dummyCredentials.users.find(
    (u) =>
      (u.email.toLowerCase() === emailOrUsername.toLowerCase() ||
        u.username.toLowerCase() === emailOrUsername.toLowerCase()) &&
      u.password === password
  )

  return user || null
}

/**
 * Get user by email or username
 * @param {string} emailOrUsername - Email or username
 * @returns {object|null} - User object if found, null otherwise
 */
export const getUser = (emailOrUsername) => {
  return (
    dummyCredentials.users.find(
      (u) =>
        u.email.toLowerCase() === emailOrUsername.toLowerCase() ||
        u.username.toLowerCase() === emailOrUsername.toLowerCase()
    ) || null
  )
}

/**
 * Get all users (for debugging/testing)
 * @returns {array} - Array of all users
 */
export const getAllUsers = () => {
  return dummyCredentials.users
}

/**
 * Change admin password
 * @param {string} emailOrUsername - Email or username
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @returns {object} - { success: boolean, message: string }
 */
export const changeAdminPassword = (emailOrUsername, currentPassword, newPassword) => {
  // Validate current password
  const user = validateCredentials(emailOrUsername, currentPassword)
  
  if (!user) {
    return { success: false, message: 'Current password is incorrect' }
  }
  
  // Check if user is admin
  if (user.role !== 'admin') {
    return { success: false, message: 'Only admin users can change password through this interface' }
  }
  
  // Validate new password
  if (newPassword.length < 8) {
    return { success: false, message: 'New password must be at least 8 characters long' }
  }
  
  // In a real app, this would update the backend
  // For now, we'll just return success (in production, this would update the database)
  return { 
    success: true, 
    message: 'Password changed successfully! Note: In production, this would update the database.' 
  }
}

