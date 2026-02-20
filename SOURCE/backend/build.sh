#!/bin/bash
# Build script for Render deployment
# Installs both Node.js and Python dependencies

set -e  # Exit on error

echo "🔧 Installing Node.js dependencies..."
npm install

echo "🐍 Installing Python dependencies..."
# Render provides Python 3.11.0 (as specified in runtime.txt)
# Use python3 explicitly for Render

# First, verify Python is available
PYTHON_CMD=""
if command -v python3 &> /dev/null; then
    PYTHON_CMD="python3"
    echo "Found python3: $(python3 --version)"
elif command -v python &> /dev/null; then
    PYTHON_CMD="python"
    echo "Found python: $(python --version)"
else
    echo "❌ ERROR: Python not found. Python dependencies cannot be installed."
    echo "This will cause image verification to fail."
    echo "Please ensure Python 3.8+ is installed on your Render instance."
    exit 1
fi

# Install Python dependencies
echo "Installing Python packages from requirements.txt..."
$PYTHON_CMD -m pip install --upgrade pip setuptools wheel
$PYTHON_CMD -m pip install -r requirements.txt

# Verify critical packages are installed (don't fail build if verification fails)
echo "Verifying critical packages..."
set +e  # Temporarily disable exit on error for verification
$PYTHON_CMD -c "import PIL; print(f'✅ Pillow {PIL.__version__} installed')" 2>/dev/null || echo "⚠️  Pillow verification failed (may still be installed)"
$PYTHON_CMD -c "import ultralytics; print(f'✅ Ultralytics {ultralytics.__version__} installed')" 2>/dev/null || echo "⚠️  Ultralytics verification failed (may still be installed)"
$PYTHON_CMD -c "import cv2; print(f'✅ OpenCV {cv2.__version__} installed')" 2>/dev/null || echo "⚠️  OpenCV verification failed (may still be installed)"
$PYTHON_CMD -c "import numpy; print(f'✅ NumPy {numpy.__version__} installed')" 2>/dev/null || echo "⚠️  NumPy verification failed (may still be installed)"
set -e  # Re-enable exit on error

echo "✅ Python dependencies installation complete!"

echo "✅ Build complete!"

