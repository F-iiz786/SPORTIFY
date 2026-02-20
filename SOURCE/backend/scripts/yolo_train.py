#!/usr/bin/env python3
"""
YOLO11 Model Training Script
Trains YOLO11 model on category-specific images
"""
import sys
import json
import os
from pathlib import Path

try:
    from ultralytics import YOLO
    import yaml
except ImportError:
    result = {
        "success": False,
        "message": "YOLO11 not installed. Install with: pip install ultralytics pyyaml",
        "error": "ImportError"
    }
    print(json.dumps(result))
    sys.exit(1)

def train_model(category, train_dir, image_paths):
    """
    Train YOLO11 model on category-specific images
    
    Args:
        category: Category name
        train_dir: Directory containing training images
        image_paths: List of image file paths
    
    Returns:
        dict: Training result
    """
    try:
        # Create dataset structure for YOLO training
        dataset_dir = os.path.join(os.path.dirname(__file__), '../datasets', category.replace(' ', '_'))
        os.makedirs(dataset_dir, exist_ok=True)
        
        images_dir = os.path.join(dataset_dir, 'images', 'train')
        labels_dir = os.path.join(dataset_dir, 'labels', 'train')
        os.makedirs(images_dir, exist_ok=True)
        os.makedirs(labels_dir, exist_ok=True)
        
        # Copy training images
        import shutil
        for i, img_path in enumerate(image_paths):
            if os.path.exists(img_path):
                dest_path = os.path.join(images_dir, f"{category}_{i}.jpg")
                shutil.copy2(img_path, dest_path)
                # Create placeholder label file (for object detection, you'd need actual annotations)
                label_path = os.path.join(labels_dir, f"{category}_{i}.txt")
                # For classification, we can use a simple approach
                # In production, you'd need proper bounding box annotations
        
        # Create dataset YAML file
        dataset_yaml = {
            'path': dataset_dir,
            'train': 'images/train',
            'val': 'images/train',  # Using same for validation (in production, split properly)
            'nc': 1,  # Number of classes
            'names': [category]
        }
        
        yaml_path = os.path.join(dataset_dir, 'dataset.yaml')
        with open(yaml_path, 'w') as f:
            yaml.dump(dataset_yaml, f)
        
        # Load base model
        model = YOLO('yolo11n.pt')  # Start with pre-trained nano model
        
        # Train the model
        # Note: For proper training, you need annotated data with bounding boxes
        # This is a simplified version for category classification
        results = model.train(
            data=yaml_path,
            epochs=10,  # Adjust based on your needs
            imgsz=640,
            batch=8,
            name=f'{category}_category_model',
            project='../models/trained',
            exist_ok=True
        )
        
        # Save model path
        model_path = results.save_dir / 'weights' / 'best.pt'
        
        return {
            "success": True,
            "message": f"Model trained successfully for {category}",
            "modelPath": str(model_path),
            "epochs": 10,
            "imagesProcessed": len(image_paths)
        }
    
    except Exception as e:
        return {
            "success": False,
            "message": f"Training failed: {str(e)}",
            "error": str(e)
        }

if __name__ == "__main__":
    if len(sys.argv) < 4:
        result = {
            "success": False,
            "message": "Invalid arguments. Required: category, train_dir, image_paths_json"
        }
        print(json.dumps(result))
        sys.exit(1)
    
    category = sys.argv[1]
    train_dir = sys.argv[2]
    image_paths_str = sys.argv[3]
    
    try:
        image_paths = json.loads(image_paths_str)
    except:
        image_paths = []
    
    result = train_model(category, train_dir, image_paths)
    print(json.dumps(result))

