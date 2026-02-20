// Performance optimization utilities

/**
 * Debounce function to limit how often a function can be called
 */
export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function to limit function execution rate
 */
export const throttle = (func, limit) => {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * Optimized scroll to bottom using requestAnimationFrame
 * Prevents forced reflow warnings
 */
export const scrollToBottomOptimized = (ref, behavior = 'smooth') => {
  if (!ref?.current) return
  
  requestAnimationFrame(() => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior })
    }
  })
}

/**
 * Batch DOM reads/writes to prevent forced reflows
 */
export const batchDOMUpdates = (readCallback, writeCallback) => {
  // Read all DOM properties first
  const readValues = readCallback()
  
  // Then write all changes in a single frame
  requestAnimationFrame(() => {
    writeCallback(readValues)
  })
}

/**
 * Use requestIdleCallback with fallback for non-blocking operations
 */
export const scheduleIdleTask = (callback, options = { timeout: 2000 }) => {
  if ('requestIdleCallback' in window) {
    return requestIdleCallback(callback, options)
  } else {
    // Fallback to setTimeout
    return setTimeout(callback, 0)
  }
}

