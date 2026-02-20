import { useState, useRef, useEffect } from 'react'
import { X, Bold, Italic, Hash, AtSign, Type, Send } from 'lucide-react'
import apiService from '../services/api'

const CreatePostModal = ({ isOpen, onClose, onPostCreated, categories = [] }) => {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [tags, setTags] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [loading, setLoading] = useState(false)
  const contentRef = useRef(null)
  const [selectedText, setSelectedText] = useState('')
  const [selectionRange, setSelectionRange] = useState(null)

  useEffect(() => {
    if (isOpen) {
      setTitle('')
      setContent('')
      setSelectedCategory('')
      setTags([])
      setTagInput('')
    }
  }, [isOpen])

  // Handle text selection in textarea
  const handleTextSelection = () => {
    const textarea = contentRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = content.substring(start, end)
    
    if (selected.length > 0) {
      setSelectedText(selected)
      setSelectionRange({ start, end })
    } else {
      setSelectedText('')
      setSelectionRange(null)
    }
  }

  const applyFormat = (format) => {
    const textarea = contentRef.current
    if (!textarea || !selectedText || !selectionRange) {
      return
    }

    const { start, end } = selectionRange
    const beforeText = content.substring(0, start)
    const afterText = content.substring(end)
    let formattedText = selectedText

    switch (format) {
      case 'bold':
        formattedText = `**${selectedText}**`
        break
      case 'italic':
        formattedText = `*${selectedText}*`
        break
      case 'uppercase':
        formattedText = selectedText.toUpperCase()
        break
      case 'hashtag':
        formattedText = `#${selectedText.replace(/\s+/g, '')}`
        break
      case 'mention':
        formattedText = `@${selectedText.replace(/\s+/g, '')}`
        break
      default:
        return
    }

    const newContent = beforeText + formattedText + afterText
    setContent(newContent)
    
    // Set cursor position after formatted text
    setTimeout(() => {
      const newCursorPos = start + formattedText.length
      textarea.focus()
      textarea.setSelectionRange(newCursorPos, newCursorPos)
      setSelectedText('')
      setSelectionRange(null)
    }, 0)
  }

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      const tag = tagInput.trim().toLowerCase().replace(/\s+/g, '')
      if (tag && !tags.includes(tag)) {
        setTags([...tags, tag])
        setTagInput('')
      }
    }
  }

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Please fill in both title and content')
      return
    }

    try {
      setLoading(true)
      const postData = {
        title: title.trim(),
        content: content.trim(),
        categoryId: selectedCategory || null,
        tags: tags
      }

      const response = await apiService.createCommunityPost(postData)
      
      if (response.data && response.data.post) {
        // Refresh the feed
        if (onPostCreated) {
          onPostCreated()
        }
        onClose()
      }
    } catch (error) {
      console.error('Error creating post:', error)
      alert('Failed to create post. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <button
              aria-label="Back"
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back()
                } else {
                  onClose()
                }
              }}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Back"
            >
              <svg className="w-5 h-5 text-gray-500" viewBox="0 0 24 24" fill="currentColor"><path d="M15 19l-7-7 7-7"/></svg>
            </button>
            <h2 className="text-2xl font-bold text-gray-900">Create New Post</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter post title..."
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors font-semibold"
              style={{ borderColor: 'rgb(34, 197, 94)' }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Category (Optional)
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
              style={{ borderColor: 'rgb(34, 197, 94)' }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
            >
              <option value="">Select a category</option>
              {categories.map((category) => {
                const categoryId = category._id || category.id
                return (
                  <option key={categoryId || `category-${category.name}`} value={categoryId}>
                    {category.name}
                  </option>
                )
              })}
            </select>
          </div>

          {/* Content Editor */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Content <span className="text-red-500">*</span>
            </label>
            
            {/* Formatting Toolbar */}
            <div className="mb-2 flex items-center gap-2 p-2 bg-gray-50 rounded-lg border border-gray-200">
              <span className="text-xs text-gray-500 mr-2">Format selected text:</span>
              <button
                onClick={() => applyFormat('bold')}
                disabled={!selectedText}
                className={`p-2 rounded hover:bg-gray-200 transition-colors ${
                  !selectedText ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Bold"
              >
                <Bold className="w-4 h-4 text-gray-700" />
              </button>
              <button
                onClick={() => applyFormat('italic')}
                disabled={!selectedText}
                className={`p-2 rounded hover:bg-gray-200 transition-colors ${
                  !selectedText ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Italic"
              >
                <Italic className="w-4 h-4 text-gray-700" />
              </button>
              <button
                onClick={() => applyFormat('uppercase')}
                disabled={!selectedText}
                className={`p-2 rounded hover:bg-gray-200 transition-colors ${
                  !selectedText ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Uppercase"
              >
                <Type className="w-4 h-4 text-gray-700" />
              </button>
              <div className="w-px h-6 bg-gray-300 mx-1" />
              <button
                onClick={() => applyFormat('hashtag')}
                disabled={!selectedText}
                className={`p-2 rounded hover:bg-gray-200 transition-colors ${
                  !selectedText ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Hashtag"
              >
                <Hash className="w-4 h-4 text-gray-700" />
              </button>
              <button
                onClick={() => applyFormat('mention')}
                disabled={!selectedText}
                className={`p-2 rounded hover:bg-gray-200 transition-colors ${
                  !selectedText ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                title="Mention"
              >
                <AtSign className="w-4 h-4 text-gray-700" />
              </button>
            </div>

            {/* Textarea */}
            <textarea
              ref={contentRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onSelect={handleTextSelection}
              onMouseUp={handleTextSelection}
              onKeyUp={handleTextSelection}
              placeholder="Write your post content here... Select text to format it!"
              className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors min-h-[200px] resize-y"
              style={{ borderColor: 'rgb(34, 197, 94)' }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
            />
            {selectedText && (
              <p className="text-xs text-gray-500 mt-1">
                Selected: "{selectedText.substring(0, 30)}{selectedText.length > 30 ? '...' : ''}"
              </p>
            )}
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Tags (Press Enter to add)
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Type a tag and press Enter..."
              className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:border-transparent transition-colors"
              style={{ borderColor: 'rgb(34, 197, 94)' }}
              onFocus={(e) => {
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(34, 197, 94, 0.5)'
                e.currentTarget.style.borderColor = 'transparent'
              }}
              onBlur={(e) => {
                e.currentTarget.style.boxShadow = 'none'
                e.currentTarget.style.borderColor = 'rgb(34, 197, 94)'
              }}
            />
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm"
                    style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', color: 'rgb(34, 197, 94)' }}
                  >
                    #{tag}
                    <button
                      onClick={() => removeTag(tag)}
                      className="hover:text-red-500 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !title.trim() || !content.trim()}
            className="px-6 py-2 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 hover:opacity-90"
            style={{ backgroundColor: 'rgb(34, 197, 94)' }}
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Posting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Submit Post
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CreatePostModal

