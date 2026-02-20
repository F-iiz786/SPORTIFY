#!/usr/bin/env python3
"""
YOLO11 Sports Object Detection Verification
Uses YOLO object detection to verify if an image contains sports-related objects
"""
import sys
import json
import os
from pathlib import Path

try:
    from ultralytics import YOLO
except ImportError:
    result = {
        "verified": False,
        "confidence": 0.0,
        "detectedObjects": [],
        "message": "YOLO11 not installed. Install with: pip install ultralytics",
        "fallback": True,
        "reason": "yolo_not_installed"
    }
    print(json.dumps(result))
    sys.exit(0)

# Sports-related object classes in COCO dataset (YOLO pre-trained)
# ONLY actual sports equipment - no generic items
SPORTS_CLASSES = [
    'sports ball',  # COCO class 37
    'baseball bat',  # COCO class 38 (also matches cricket bat)
    'baseball glove',  # COCO class 39
    'skateboard',  # COCO class 36
    'surfboard',  # COCO class 42
    'tennis racket',  # COCO class 40
]

# Additional sports-related keywords - STRICT matching only
SPORTS_KEYWORDS = [
    'sports ball', 'tennis racket', 'baseball bat', 'cricket bat', 'bat',  # bat matches both baseball and cricket
    'baseball glove', 'cricket', 'cricket ball',
    'skateboard', 'surfboard', 'basketball', 'football', 'soccer ball',
    'volleyball', 'golf', 'hockey', 'puck', 'hockey stick',
    'dumbbell', 'barbell', 'weight', 'boxing glove', 'racket'
]

# Explicit NON-SPORTS objects that should be rejected
NON_SPORTS_CLASSES = [
    'person', 'people', 'man', 'woman', 'child', 'face', 'head', 'hand', 'finger',
    'ring', 'jewelry', 'watch', 'necklace', 'bracelet', 'earring', 'diamond', 'gold', 'silver',
    'car', 'vehicle', 'truck', 'bus', 'motorcycle', 'bicycle' if 'sport' not in class_lower else '',  # Context-dependent
    'furniture', 'chair', 'table', 'sofa', 'bed', 'desk', 'lamp',
    'food', 'fruit', 'vegetable', 'meal', 'dish', 'plate', 'bottle', 'cup', 'glass',
    'animal', 'dog', 'cat', 'bird', 'pet',
    'building', 'house', 'door', 'window', 'wall',
    'electronics', 'phone', 'laptop', 'computer', 'tv', 'screen', 'keyboard', 'mouse',
    'book', 'paper', 'document', 'text', 'magazine', 'newspaper',
    'clothing', 'shirt', 'pants', 'dress', 'suit', 'jacket', 'tie', 'hat', 'cap',
    'bag', 'handbag', 'purse', 'wallet', 'backpack', 'suitcase', 'luggage'
]

def verify_image_with_detection(image_path, model_path=None):
    """
    Verify if image contains sports-related objects using YOLO object detection
    
    Args:
        image_path: Path to the image file
        model_path: Optional path to custom trained YOLO model
    
    Returns:
        dict: Verification result with detected objects
    """
    try:
        # Load YOLO model
        if model_path and os.path.exists(model_path):
            model = YOLO(model_path)
            print(f"Loaded custom model: {model_path}", file=sys.stderr)
        else:
            # Use pre-trained YOLO11n (nano) for faster inference
            model = YOLO('yolo11n.pt')
            print("Using pre-trained YOLO11n model", file=sys.stderr)
        
        # Run object detection with lower confidence threshold to catch more objects
        # Lower threshold helps detect cricket bats which might have lower confidence
        results = model(image_path, conf=0.15, verbose=False)
        
        # Extract detected objects
        detected_objects = []
        sports_objects_detected = []
        
        if results and len(results) > 0:
            for result in results:
                boxes = result.boxes
                if boxes is not None and len(boxes) > 0:
                    for box in boxes:
                        cls = int(box.cls[0])
                        conf = float(box.conf[0])
                        class_name = model.names[cls]
                        
                        detected_objects.append({
                            "class": class_name,
                            "confidence": round(conf, 3),
                            "class_id": cls
                        })
                        
                        # Check if this is a sports-related object
                        class_lower = class_name.lower()
                        
                        # FIRST: Check if it's explicitly NON-SPORTS (reject immediately)
                        is_non_sports = False
                        for non_sport in NON_SPORTS_CLASSES:
                            if non_sport and non_sport.strip():  # Skip empty strings
                                non_sport_lower = non_sport.lower()
                                # Check for exact match or contains match
                                if (non_sport_lower == class_lower or 
                                    non_sport_lower in class_lower or 
                                    class_lower in non_sport_lower):
                                    is_non_sports = True
                                    break
                        
                        # Special check: If detected object is "hand" or "finger" and no sports objects yet,
                        # it might be jewelry/ring - mark as non-sports
                        if class_lower in ['hand', 'finger'] and len(sports_objects_detected) == 0:
                            is_non_sports = True
                        
                        # If it's a non-sports object, skip it (don't count as sports)
                        if is_non_sports:
                            continue
                        
                        # Check against sports classes list (exact match preferred)
                        is_sports = False
                        for sports_class in SPORTS_CLASSES:
                            sports_class_lower = sports_class.lower()
                            # Exact match or contains match
                            if sports_class_lower == class_lower or sports_class_lower in class_lower or class_lower in sports_class_lower:
                                is_sports = True
                                break
                        
                        # Check against sports keywords (strict matching)
                        if not is_sports:
                            for keyword in SPORTS_KEYWORDS:
                                keyword_lower = keyword.lower()
                                # Match if keyword is in class name
                                # Special handling for short keywords like "bat" - only match if it's part of a sports term
                                if len(keyword_lower) >= 4:
                                    # Normal keywords (4+ chars)
                                    if keyword_lower in class_lower:
                                        is_sports = True
                                        break
                                elif keyword_lower == 'bat':
                                    # "bat" is short - match "baseball bat", "cricket bat", or standalone "bat"
                                    if 'bat' in class_lower:
                                        is_sports = True
                                        break
                                elif len(keyword_lower) >= 3:
                                    # Short keywords (3 chars) - be more careful
                                    if keyword_lower in class_lower:
                                        is_sports = True
                                        break
                        
                        if is_sports:
                            sports_objects_detected.append({
                                "class": class_name,
                                "confidence": round(conf, 3),
                                "class_id": cls
                            })
        
        # STRICT Verification logic: 
        # - If at least one sports object detected → Sports Image
        # - If only non-sports objects detected → Non-Sports Image
        # - If no objects detected → Non-Sports Image (reject)
        
        # DEBUG: Log all detected objects for troubleshooting
        print(f"DEBUG: Detected {len(detected_objects)} objects: {[obj['class'] for obj in detected_objects]}", file=sys.stderr)
        
        verified = len(sports_objects_detected) > 0
        confidence = 0.0
        
        # Special case: If "baseball bat" is detected, it might actually be a cricket bat
        # YOLO often detects cricket bats as "baseball bat" since they're similar shapes
        # Also check for any object with "bat" in the name
        if not verified:
            for obj in detected_objects:
                class_lower = obj["class"].lower()
                if 'bat' in class_lower:
                    # If we see a bat, check if it's not a non-sports object
                    is_non_sports_bat = False
                    for non_sport in NON_SPORTS_CLASSES:
                        if non_sport and non_sport.strip():
                            non_sport_lower = non_sport.lower()
                            if (non_sport_lower == class_lower or 
                                non_sport_lower in class_lower or 
                                class_lower in non_sport_lower):
                                is_non_sports_bat = True
                                break
                    
                    if not is_non_sports_bat:
                        # It's a bat and not a non-sports object - treat as sports (cricket bat or baseball bat)
                        sports_objects_detected.append(obj)
                        verified = True
                        print(f"DEBUG: Detected bat object, treating as sports: {obj['class']}", file=sys.stderr)
                        break
        
        # Check if only non-sports objects were detected
        non_sports_detected = []
        for obj in detected_objects:
            class_lower = obj["class"].lower()
            for non_sport in NON_SPORTS_CLASSES:
                if non_sport and non_sport.strip():
                    non_sport_lower = non_sport.lower()
                    if (non_sport_lower == class_lower or 
                        non_sport_lower in class_lower or 
                        class_lower in non_sport_lower):
                        non_sports_detected.append(obj)
                        break
        
        print(f"DEBUG: Sports objects: {[obj['class'] for obj in sports_objects_detected]}", file=sys.stderr)
        
        if verified:
            # Use highest confidence sports object
            confidence = max([obj["confidence"] for obj in sports_objects_detected])
            message = f"Sports image verified: Detected {len(sports_objects_detected)} sports object(s) - {', '.join([obj['class'] for obj in sports_objects_detected[:3]])}"
        else:
            detected_classes = [obj["class"] for obj in detected_objects[:5]]
            if non_sports_detected:
                non_sports_classes = [obj["class"] for obj in non_sports_detected[:3]]
                message = f"Non-sports image rejected: Detected non-sports objects ({', '.join(non_sports_classes)}). Only sports equipment images are allowed."
            elif detected_objects:
                message = f"Non-sports image rejected: Detected {len(detected_objects)} object(s) but no sports equipment. Detected: {', '.join(detected_classes)}"
            else:
                message = "Non-sports image rejected: No sports objects detected"
        
        return {
            "verified": verified,
            "confidence": round(confidence, 3),
            "detectedObjects": detected_objects,
            "sportsObjects": sports_objects_detected,
            "message": message,
            "sportsObjectCount": len(sports_objects_detected),
            "totalObjectCount": len(detected_objects)
        }
    
    except Exception as e:
        return {
            "verified": False,
            "confidence": 0.0,
            "detectedObjects": [],
            "sportsObjects": [],
            "message": f"Verification error: {str(e)}",
            "fallback": True,
            "error": str(e),
            "reason": "verification_error"
        }

if __name__ == "__main__":
    if len(sys.argv) < 2:
        result = {
            "verified": False,
            "confidence": 0.0,
            "detectedObjects": [],
            "message": "Invalid arguments. Usage: python yolo_verify.py <image_path> [model_path]",
            "fallback": True,
            "reason": "invalid_arguments"
        }
        print(json.dumps(result))
        sys.exit(0)
    
    image_path = sys.argv[1]
    model_path = sys.argv[2] if len(sys.argv) > 2 else None
    
    if not os.path.exists(image_path):
        result = {
            "verified": False,
            "confidence": 0.0,
            "detectedObjects": [],
            "message": f"Image file not found: {image_path}",
            "fallback": True,
            "reason": "file_not_found"
        }
        print(json.dumps(result))
        sys.exit(0)
    
    result = verify_image_with_detection(image_path, model_path)
    print(json.dumps(result))
