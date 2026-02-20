// Toast notification utility
// Provides a simple, consistent way to show toast notifications across the app

let toastContainer = null

// Initialize toast container
const initToastContainer = () => {
  if (toastContainer) return toastContainer

  toastContainer = document.createElement('div')
  toastContainer.id = 'toast-container'
  toastContainer.className = 'fixed top-4 right-4 z-[9999] flex flex-col gap-2'
  document.body.appendChild(toastContainer)
  return toastContainer
}

// Remove toast after animation
const removeToast = (toastElement, delay = 3000) => {
  setTimeout(() => {
    toastElement.style.opacity = '0'
    toastElement.style.transform = 'translateX(100%)'
    setTimeout(() => {
      if (toastElement.parentNode) {
        toastElement.parentNode.removeChild(toastElement)
      }
    }, 300)
  }, delay)
}

// Show toast notification
export const showToast = (message, type = 'info', duration = 3000) => {
  const container = initToastContainer()
  
  const toast = document.createElement('div')
  toast.className = `px-6 py-4 rounded-lg shadow-lg flex items-center gap-3 min-w-[300px] max-w-[500px] animate-slide-in-right transition-all duration-300`
  
  // Set colors based on type - using SPORTIFY theme
  switch (type) {
    case 'success':
      toast.style.backgroundColor = 'rgb(34, 197, 94)'
      toast.className += ' text-white'
      toast.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
        </svg>
        <span class="font-medium">${message}</span>
      `
      break
    case 'error':
      toast.style.backgroundColor = '#ef4444'
      toast.className += ' text-white'
      toast.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
        </svg>
        <span class="font-medium">${message}</span>
      `
      break
    case 'warning':
      toast.style.backgroundColor = '#f59e0b'
      toast.className += ' text-white'
      toast.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
        </svg>
        <span class="font-medium">${message}</span>
      `
      break
    default: // info
      toast.style.backgroundColor = '#3b82f6'
      toast.className += ' text-white'
      toast.innerHTML = `
        <svg class="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
        </svg>
        <span class="font-medium">${message}</span>
      `
  }
  
  // Add close button
  const closeBtn = document.createElement('button')
  closeBtn.className = 'ml-auto text-white hover:text-gray-200 transition-colors'
  closeBtn.innerHTML = '×'
  closeBtn.style.fontSize = '24px'
  closeBtn.style.lineHeight = '1'
  closeBtn.onclick = () => removeToast(toast, 0)
  toast.appendChild(closeBtn)
  
  container.appendChild(toast)
  
  // Trigger animation
  setTimeout(() => {
    toast.style.opacity = '1'
    toast.style.transform = 'translateX(0)'
  }, 10)
  
  // Auto remove
  removeToast(toast, duration)
  
  return toast
}

// Convenience methods
export const toast = {
  success: (message, duration) => showToast(message, 'success', duration),
  error: (message, duration) => showToast(message, 'error', duration),
  warning: (message, duration) => showToast(message, 'warning', duration),
  info: (message, duration) => showToast(message, 'info', duration),
}

// Add CSS animation if not already added
if (typeof document !== 'undefined') {
  const style = document.createElement('style')
  style.textContent = `
    @keyframes slide-in-right {
      from {
        opacity: 0;
        transform: translateX(100%);
      }
      to {
        opacity: 1;
        transform: translateX(0);
      }
    }
    .animate-slide-in-right {
      animation: slide-in-right 0.3s ease-out;
    }
  `
  if (!document.head.querySelector('#toast-styles')) {
    style.id = 'toast-styles'
    document.head.appendChild(style)
  }
}

