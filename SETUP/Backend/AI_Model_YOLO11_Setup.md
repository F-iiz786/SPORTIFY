# YOLO11 AI Verification Setup Guide

This guide will help you set up YOLO11 for AI-powered image verification in the SPORTIFY platform.

## Prerequisites

1. **Python 3.8+** installed on your system
2. **pip** (Python package manager)
3. **Node.js** backend running

## Installation Steps

### 1. Install Python Dependencies

Navigate to the backend directory and install the required Python packages:

**Windows (PowerShell/CMD):**
```bash
cd backend
python -m pip install -r requirements.txt
```

**Linux/Mac:**
```bash
cd backend
pip install -r requirements.txt
# or
pip3 install -r requirements.txt
```

Or install manually:

**Windows:**
```bash
python -m pip install ultralytics>=8.0.0 opencv-python>=4.8.0 numpy>=1.24.0 pyyaml>=6.0 Pillow>=10.0.0
```

**Linux/Mac:**
```bash
pip install ultralytics>=8.0.0 opencv-python>=4.8.0 numpy>=1.24.0 pyyaml>=6.0 Pillow>=10.0.0
```

### 2. Verify Python Installation

Make sure Python is accessible from your Node.js backend. Test by running:

**Windows:**
```bash
python --version
```

**Linux/Mac:**
```bash
python3 --version
# or
python --version
```

### 3. Make Python Scripts Executable (Linux/Mac Only)

**⚠️ Windows Users: SKIP THIS STEP!** 

The `chmod` command is a Unix/Linux command and doesn't exist on Windows. On Windows, Python scripts can be run directly without making them executable.

**Linux/Mac only:**
```bash
chmod +x backend/scripts/yolo_verify.py
chmod +x backend/scripts/yolo_train.py
```

**Note:** The system automatically detects your operating system and uses the correct Python command:
- Windows: Uses `python` command
- Linux/Mac: Uses `python3` command

### 4. Test the Setup

The system will automatically download the YOLO11 model on first use. You can test the verification by:

1. Starting your Node.js backend
2. Uploading a product image in the seller dashboard
3. Selecting a category
4. The image should be automatically verified

## How It Works

### Image Verification Flow

1. **User uploads image** in the "Add Items" page
2. **Frontend sends image** to `/api/ai-verification/verify` endpoint
3. **Backend saves image** temporarily and calls Python script
4. **YOLO11 model** analyzes the image for relevant objects
5. **Results are compared** against expected category classes
6. **Verification status** is returned to frontend

### Training Flow

1. **Seller clicks "Train AI Model"** button
2. **Current product images** are sent to training endpoint
3. **Python training script** processes images
4. **YOLO11 model** is fine-tuned for the specific category
5. **Trained model** is saved for future use

## Category Mapping

The system maps SPORTIFY categories to YOLO11 object classes:

- **Football & Soccer**: soccer ball, football, soccer shoe, cleat, boot
- **Basketball**: basketball, basketball shoe, basketball hoop
- **Tennis**: tennis racket, tennis ball, tennis shoe
- And more...

See `backend/src/controllers/aiVerificationController.js` for the full mapping.

## Troubleshooting

### Python Not Found

If you get "Python not found" errors:

**Windows:**
1. Make sure Python is installed and added to your system PATH
2. Test by running `python --version` in PowerShell/CMD
3. If Python is not found, reinstall Python from [python.org](https://www.python.org/downloads/) and check **"Add Python to PATH"** during installation
4. Restart your terminal/IDE after installing Python
5. The system automatically uses `python` command on Windows

**Linux/Mac:**
1. Make sure Python 3.8+ is installed: `python3 --version`
2. If not installed:
   - Ubuntu/Debian: `sudo apt-get install python3 python3-pip`
   - Mac: `brew install python3`
3. The system automatically uses `python3` command on Linux/Mac

### YOLO11 Installation Issues

If ultralytics fails to install:

```bash
pip install --upgrade pip
pip install ultralytics
```

### Model Download Issues

YOLO11 will automatically download models on first use. If download fails:

1. Check your internet connection
2. Models are downloaded to `~/.ultralytics/` directory
3. You can manually download from: https://github.com/ultralytics/ultralytics

### Verification Always Returns "Fallback"

This means the Python script is failing. Check:

1. Python dependencies are installed (`pip install -r requirements-python.txt`)
2. Python is accessible from command line (`python --version` or `python3 --version`)
3. Scripts are executable (Linux/Mac only - use `chmod +x`)
4. Check backend logs for Python errors
5. Verify file paths in `aiVerificationController.js`
6. On Windows, ensure Python is in your system PATH

## API Endpoints

### POST `/api/ai-verification/verify`
- **Auth**: Required (Seller/Admin)
- **Body**: FormData with `image` (file) and `category` (string)
- **Response**: `{ verified: boolean, confidence: number, message: string, detectedObjects: array }`

### POST `/api/ai-verification/train`
- **Auth**: Required (Seller/Admin)
- **Body**: `{ category: string, images: string[] }` (base64 images)
- **Response**: `{ success: boolean, message: string, modelPath: string }`

### GET `/api/ai-verification/training-status`
- **Auth**: Required (Seller/Admin)
- **Response**: `{ categories: array }` (training status per category)

## File Structure

```
backend/
├── scripts/
│   ├── yolo_verify.py      # Image verification script
│   └── yolo_train.py        # Model training script
├── models/
│   └── trained/            # Trained models (created after training)
├── datasets/               # Training datasets (created after training)
├── temp/                   # Temporary image files
├── src/
│   └── controllers/
│       └── aiVerificationController.js
└── requirements-python.txt
```

## Notes

- **First Run**: YOLO11 will download pre-trained models (~6MB) on first use
- **Performance**: Verification takes 1-3 seconds per image
- **Training**: Model training can take 5-15 minutes depending on image count
- **Fallback**: If verification fails, images are accepted by default to avoid blocking sellers

## Future Enhancements

- Custom model training with annotated bounding boxes
- Real-time verification feedback
- Confidence threshold configuration
- Category-specific model optimization
- Batch verification for multiple images

