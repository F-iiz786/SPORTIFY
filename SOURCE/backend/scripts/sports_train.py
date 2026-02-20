#!/usr/bin/env python3
"""
Sports-Only Model Training Script
Prepares training data and validates setup for custom sports detector model
"""
import sys
import json
import os
from pathlib import Path

try:
    from ultralytics import YOLO
except ImportError:
    result = {
        "success": False,
        "error": "YOLO not installed. Install with: pip install ultralytics",
        "message": "Please install required dependencies"
    }
    print(json.dumps(result))
    sys.exit(1)

# Model paths
DEFAULT_MODEL = 'yolo11n.pt'
CUSTOM_MODEL_PATH = os.path.join(os.path.dirname(__file__), '../models/sports_detector.pt')

def prepare_training_data(training_dir):
    """
    Prepare training data structure for YOLO format
    
    YOLO requires:
    - images/ folder with training images
    - labels/ folder with corresponding .txt annotation files
    - data.yaml configuration file
    
    Args:
        training_dir: Directory containing sports and non_sports folders
    
    Returns:
        dict: Training data info
    """
    sports_dir = os.path.join(training_dir, 'sports')
    non_sports_dir = os.path.join(training_dir, 'non_sports')
    
    if not os.path.exists(sports_dir):
        os.makedirs(sports_dir, exist_ok=True)
    if not os.path.exists(non_sports_dir):
        os.makedirs(non_sports_dir, exist_ok=True)
    
    sports_images = [f for f in os.listdir(sports_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
    non_sports_images = [f for f in os.listdir(non_sports_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
    
    return {
        "sports_count": len(sports_images),
        "non_sports_count": len(non_sports_images),
        "sports_dir": sports_dir,
        "non_sports_dir": non_sports_dir
    }

def validate_training_setup(training_dir, epochs=50, imgsz=640):
    """
    Validate training data setup for sports-only detector
    
    Note: Full training requires YOLO-format annotations (bounding boxes).
    This script validates the setup and prepares for future training.
    
    Args:
        training_dir: Directory containing training data
        epochs: Number of training epochs (for future use)
        imgsz: Image size for training (for future use)
    
    Returns:
        dict: Validation result
    """
    try:
        # Check training data
        data_info = prepare_training_data(training_dir)
        
        if data_info["sports_count"] == 0 and data_info["non_sports_count"] == 0:
            return {
                "success": False,
                "error": "No training images found. Please upload training images first.",
                "message": "No training data available"
            }
        
        # Ensure models directory exists
        model_dir = os.path.dirname(CUSTOM_MODEL_PATH)
        if not os.path.exists(model_dir):
            os.makedirs(model_dir, exist_ok=True)
        
        # Check if custom model exists
        has_custom_model = os.path.exists(CUSTOM_MODEL_PATH)
        
        # For now, we use pre-trained model with sports whitelist filtering
        # Full training requires:
        # 1. Annotated dataset with bounding boxes (YOLO format)
        # 2. data.yaml file defining sports classes
        # 3. Train/val/test splits
        
        return {
            "success": True,
            "message": f"Training setup validated. Found {data_info['sports_count']} sports images and {data_info['non_sports_count']} non-sports images.",
            "sports_images": data_info["sports_count"],
            "non_sports_images": data_info["non_sports_count"],
            "model_path": CUSTOM_MODEL_PATH,
            "has_custom_model": has_custom_model,
            "current_model": "Pre-trained YOLO11n with sports whitelist filtering",
            "note": "Full training requires YOLO-format annotations (bounding boxes). Current setup uses pre-trained model with sports class filtering.",
            "recommendation": "Continue using pre-trained YOLO11n model with sports whitelist filtering. For custom training, prepare annotated dataset."
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Training validation failed"
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        result = {
            "success": False,
            "error": "Invalid arguments. Usage: python sports_train.py <training_dir> [epochs] [imgsz]",
            "message": "Invalid arguments"
        }
        print(json.dumps(result))
        sys.exit(1)
    
    training_dir = sys.argv[1]
    epochs = int(sys.argv[2]) if len(sys.argv) > 2 else 50
    imgsz = int(sys.argv[3]) if len(sys.argv) > 3 else 640
    
    if not os.path.exists(training_dir):
        result = {
            "success": False,
            "error": f"Training directory not found: {training_dir}",
            "message": "Directory not found"
        }
        print(json.dumps(result))
        sys.exit(1)
    
    result = validate_training_setup(training_dir, epochs, imgsz)
    print(json.dumps(result))

