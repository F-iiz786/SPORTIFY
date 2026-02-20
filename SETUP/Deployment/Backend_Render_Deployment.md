# Render Deployment Guide for SPORTIFY Backend

## Python Dependencies Setup

The SPORTIFY backend uses Python scripts for AI image verification (YOLO11). This guide ensures Python dependencies are properly installed on Render.

## Prerequisites

1. **Python Runtime**: Ensure `runtime.txt` exists in the `backend/` directory with Python version (e.g., `python-3.11.0`)
2. **Requirements File**: `requirements.txt` must exist in the `backend/` directory with all Python dependencies
3. **Build Script**: `build.sh` must be executable and install both Node.js and Python dependencies

## Files Required

### 1. `backend/runtime.txt`
```
python-3.11.0
```

### 2. `backend/requirements.txt`
```
Pillow>=10.0.0
ultralytics>=8.0.0
opencv-python>=4.8.0
numpy>=1.24.0
pyyaml>=6.0
```

### 3. `backend/build.sh`
The build script should:
- Install Node.js dependencies (`npm install`)
- Install Python dependencies (`pip install -r requirements.txt`)
- Verify critical packages are installed

### 4. `render.yaml`
The build command should use the build script:
```yaml
buildCommand: chmod +x build.sh && ./build.sh
```

## Render Configuration

1. **Service Type**: Web Service
2. **Environment**: Node.js (Render will automatically detect Python from `runtime.txt`)
3. **Root Directory**: `backend`
4. **Build Command**: `chmod +x build.sh && ./build.sh`
5. **Start Command**: `npm start`

## Troubleshooting

### Error: "ModuleNotFoundError: No module named 'PIL'"

**Cause**: Python dependencies were not installed during build.

**Solutions**:

1. **Check build logs**: Verify that the build script ran and Python packages were installed
   - Look for: "Installing Python packages from requirements.txt..."
   - Look for: "✅ Python dependencies installation complete!"

2. **Verify runtime.txt exists**: Render needs this file to detect Python
   ```bash
   # Should be in backend/runtime.txt
   python-3.11.0
   ```

3. **Verify requirements.txt exists**: Must be in `backend/` directory
   ```bash
   # Should contain:
   Pillow>=10.0.0
   ultralytics>=8.0.0
   opencv-python>=4.8.0
   numpy>=1.24.0
   pyyaml>=6.0
   ```

4. **Check build script**: Ensure `build.sh` is executable and installs Python dependencies
   ```bash
   # Make sure build.sh has execute permissions
   chmod +x build.sh
   ```

5. **Manual installation** (if build script fails):
   - SSH into your Render instance (if available)
   - Run: `python3 -m pip install -r requirements.txt`

### Error: "Python not found"

**Cause**: Python is not available in the Render environment.

**Solutions**:

1. **Verify runtime.txt**: Must specify Python version
   ```
   python-3.11.0
   ```

2. **Check Render logs**: Render should automatically install Python if `runtime.txt` exists

3. **Contact Render Support**: If Python is still not available, contact Render support

## Verification

After deployment, verify Python dependencies are installed:

1. **Check build logs** for:
   ```
   ✅ Pillow X.X.X installed
   ✅ Ultralytics X.X.X installed
   ✅ OpenCV X.X.X installed
   ✅ NumPy X.X.X installed
   ```

2. **Test AI verification**: Upload an image through the seller dashboard
   - Should verify without "ModuleNotFoundError"
   - Should return verification results

## File Structure

```
backend/
├── runtime.txt          # Python version (required for Render)
├── requirements.txt     # Python dependencies (required)
├── build.sh            # Build script (must be executable)
├── package.json        # Node.js dependencies
└── src/
    └── ...
```

## Notes

- Render automatically detects Python from `runtime.txt`
- Python packages are installed globally (no `--user` flag needed)
- The build script handles both Node.js and Python installation
- If build fails, check logs for specific error messages

