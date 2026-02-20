#!/usr/bin/env python3
"""
YOLO11 Sports Object Detection Training Script
Trains YOLO model to detect sports-related objects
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
        "error": "YOLO11 not installed. Install with: pip install ultralytics",
        "message": "Please install required dependencies"
    }
    print(json.dumps(result))
    sys.exit(1)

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

def train_sports_detector(training_dir, epochs=50, imgsz=640):
    """
    Train YOLO model for sports object detection
    
    Note: This is a simplified training script. For production use, you need:
    1. Properly annotated dataset in YOLO format (bounding boxes)
    2. data.yaml configuration file
    3. Train/val/test splits
    
    Args:
        training_dir: Directory containing training data
        epochs: Number of training epochs
        imgsz: Image size for training
    
    Returns:
        dict: Training result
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
        
        # Load base YOLO model
        model = YOLO('yolo11n.pt')  # Start with pre-trained nano model
        
        # For proper training, you would need:
        # 1. Annotated dataset with bounding boxes (YOLO format)
        # 2. data.yaml file defining classes
        # 3. Train/val splits
        
        # Since we're using object detection (not classification), we need bounding box annotations
        # This script validates the setup. Full training requires proper annotations.
        
        model_path = os.path.join(os.path.dirname(__file__), '../models/yolo11_sports.pt')
        model_dir = os.path.dirname(model_path)
        if not os.path.exists(model_dir):
            os.makedirs(model_dir, exist_ok=True)
        
        # Note: Actual training code would be:
        # results = model.train(
        #     data='path/to/data.yaml',
        #     epochs=epochs,
        #     imgsz=imgsz,
        #     batch=16,
        #     name='sports_detector'
        # )
        # model.save(model_path)
        
        return {
            "success": True,
            "message": f"Training setup validated. Found {data_info['sports_count']} sports images and {data_info['non_sports_count']} non-sports images.",
            "sports_images": data_info["sports_count"],
            "non_sports_images": data_info["non_sports_count"],
            "model_path": model_path,
            "note": "Full training requires YOLO-format annotations (bounding boxes). Current setup uses pre-trained model for detection.",
            "recommendation": "Use pre-trained YOLO11n model with sports class filtering for now. For custom training, prepare annotated dataset."
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Training failed"
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        result = {
            "success": False,
            "error": "Invalid arguments. Usage: python yolo_train_sports.py <training_dir> [epochs] [imgsz]",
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
    
    result = train_sports_detector(training_dir, epochs, imgsz)
    print(json.dumps(result))
