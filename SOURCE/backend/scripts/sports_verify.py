#!/usr/bin/env python3
"""
Sports-Only Object Detection Verification
Uses custom YOLO model to detect ONLY sports-related objects
"""
import sys
import json
import os
import shutil
from pathlib import Path
from PIL import Image

try:
    from ultralytics import YOLO
except ImportError:
    result = {
        "verified": False,
        "confidence": 0.0,
        "detectedObjects": [],
        "sportsObjects": [],
        "message": "YOLO not installed. Install with: pip install ultralytics",
        "fallback": True,
        "reason": "yolo_not_installed"
    }
    print(json.dumps(result))
    sys.exit(0)

# ============================================================================
# CONFIGURATION CONSTANTS
# ============================================================================

# Confidence threshold for sports object detection (MANDATORY)
# Lowered to 0.20 to better detect cricket bats and other sports equipment
CONFIDENCE_THRESHOLD = 0.20

# Sports object whitelist - ONLY these objects are allowed
SPORTS_WHITELIST = [
    # COCO Dataset Sports Classes
    'sports ball',      # Class 37
    'baseball bat',     # Class 38 (includes cricket bats)
    'baseball glove',   # Class 39
    'skateboard',       # Class 36
    'surfboard',        # Class 42
    'tennis racket',    # Class 40
    
    # Additional Sports Keywords (for keyword matching)
    'cricket bat',
    'cricket ball',
    'football',
    'soccer ball',
    'basketball',
    'volleyball',
    'golf',
    'hockey',
    'hockey stick',
    'hockey puck',
    'racket',
    'bat',  # Generic bat (baseball/cricket)
]

# Model paths
DEFAULT_MODEL = 'yolo11n.pt'  # Pre-trained model
CUSTOM_MODEL_PATH = os.path.join(os.path.dirname(__file__), '../models/sports_detector.pt')

# ============================================================================
# VERIFICATION LOGIC
# ============================================================================

def is_sports_object(class_name):
    """
    Check if detected object is in sports whitelist
    
    Args:
        class_name: Detected object class name
    
    Returns:
        bool: True if object is sports-related
    """
    class_lower = class_name.lower()
    
    # Special handling for "bat" - very common for cricket/baseball bats
    if 'bat' in class_lower:
        return True
    
    # Check against whitelist
    for sports_item in SPORTS_WHITELIST:
        sports_lower = sports_item.lower()
        # Exact match or contains match
        if (sports_lower == class_lower or 
            sports_lower in class_lower or 
            class_lower in sports_lower):
            return True
    
    return False


def convert_image_if_needed(image_path):
    """
    Convert image to a format YOLO can process (JPEG/PNG)
    Handles .jfif files and special characters in filenames
    
    Args:
        image_path: Original image path
    
    Returns:
        str: Path to converted image (or original if no conversion needed)
    """
    try:
        # Check if file exists
        if not os.path.exists(image_path):
            # Try to handle encoding issues with special characters
            try:
                # Try different encodings
                for encoding in ['utf-8', 'latin-1', 'cp1252']:
                    try:
                        decoded_path = image_path.encode('latin-1').decode(encoding)
                        if os.path.exists(decoded_path):
                            image_path = decoded_path
                            break
                    except:
                        continue
            except:
                pass
        
        if not os.path.exists(image_path):
            return None
        
        # Get file extension
        ext = os.path.splitext(image_path)[1].lower()
        
        # If it's already a supported format, return as-is
        if ext in ['.jpg', '.jpeg', '.png', '.webp']:
            return image_path
        
        # If it's .jfif, convert to .jpg
        if ext == '.jfif':
            # Create a temporary file with .jpg extension
            temp_dir = os.path.dirname(image_path)
            temp_filename = os.path.splitext(os.path.basename(image_path))[0] + '_converted.jpg'
            # Sanitize filename to avoid special character issues
            temp_filename = ''.join(c if c.isalnum() or c in '._-' else '_' for c in temp_filename)
            temp_path = os.path.join(temp_dir, temp_filename)
            
            try:
                # Open and convert the image
                with Image.open(image_path) as img:
                    # Convert to RGB if necessary (JFIF might be in different mode)
                    if img.mode != 'RGB':
                        img = img.convert('RGB')
                    # Save as JPEG
                    img.save(temp_path, 'JPEG', quality=95)
                    print(f"Converted .jfif to .jpg: {temp_path}", file=sys.stderr)
                    return temp_path
            except Exception as e:
                print(f"Failed to convert .jfif file: {e}", file=sys.stderr)
                # If conversion fails, try using original path
                return image_path
        
        return image_path
    except Exception as e:
        print(f"Error in convert_image_if_needed: {e}", file=sys.stderr)
        return image_path


def verify_sports_image(image_path, model_path=None):
    """
    Verify if image contains sports-related objects using YOLO detection
    
    Rules:
    - Run YOLO detection
    - Filter to sports whitelist
    - Apply confidence threshold (>= 0.20)
    - Special handling for "toothbrush" false positives (cricket bats)
    - If ≥1 valid detection → VERIFIED
    - Else → REJECT
    
    Args:
        image_path: Path to image file
        model_path: Optional path to custom trained model
    
    Returns:
        dict: Verification result
    """
    try:
        # Convert image if needed (e.g., .jfif to .jpg)
        converted_path = convert_image_if_needed(image_path)
        if not converted_path or not os.path.exists(converted_path):
            return {
                "verified": False,
                "confidence": 0.0,
                "detectedObjects": [],
                "sportsObjects": [],
                "message": f"Image file not found or could not be processed: {image_path}",
                "fallback": True,
                "reason": "file_not_found"
            }
        
        # Track if we created a temporary file
        is_temp_file = converted_path != image_path
        
        try:
            # Load model
            if model_path and os.path.exists(model_path):
                model = YOLO(model_path)
                print(f"Using custom model: {model_path}", file=sys.stderr)
            else:
                model = YOLO(DEFAULT_MODEL)
                print(f"Using default model: {DEFAULT_MODEL}", file=sys.stderr)
            
            # Run object detection with very low initial confidence to catch all potential sports objects
            # We'll filter by confidence threshold after checking whitelist
            results = model(converted_path, conf=0.10, verbose=False)  # Very low threshold to catch bats
            
            # Extract all detected objects
            all_detections = []
            sports_detections = []
            toothbrush_detections = []  # Track toothbrush detections (common false positive for bats)
            
            if results and len(results) > 0:
                for result in results:
                    boxes = result.boxes
                    if boxes is not None and len(boxes) > 0:
                        for box in boxes:
                            cls = int(box.cls[0])
                            conf = float(box.conf[0])
                            class_name = model.names[cls]
                            
                            # Get bounding box dimensions for size analysis
                            # Try different methods to get box dimensions
                            width = None
                            height = None
                            aspect_ratio = None
                            
                            try:
                                if hasattr(box, 'xywh') and box.xywh is not None and len(box.xywh) > 0:
                                    # xywh format: [x_center, y_center, width, height]
                                    box_data = box.xywh[0].cpu().numpy() if hasattr(box.xywh[0], 'cpu') else box.xywh[0]
                                    width = float(box_data[2]) if len(box_data) > 2 else None
                                    height = float(box_data[3]) if len(box_data) > 3 else None
                                elif hasattr(box, 'xyxy') and box.xyxy is not None and len(box.xyxy) > 0:
                                    # xyxy format: [x1, y1, x2, y2] - convert to width/height
                                    box_data = box.xyxy[0].cpu().numpy() if hasattr(box.xyxy[0], 'cpu') else box.xyxy[0]
                                    if len(box_data) >= 4:
                                        width = float(box_data[2] - box_data[0])
                                        height = float(box_data[3] - box_data[1])
                                
                                if width and height and height > 0:
                                    aspect_ratio = width / height
                            except Exception as e:
                                # If box dimension extraction fails, continue without it
                                print(f"Could not extract box dimensions: {e}", file=sys.stderr)
                            
                            detection = {
                                "class": class_name,
                                "confidence": round(conf, 3),
                                "class_id": cls,
                                "width": round(width, 2) if width else None,
                                "height": round(height, 2) if height else None,
                                "aspect_ratio": round(aspect_ratio, 2) if aspect_ratio else None
                            }
                            
                            all_detections.append(detection)
                            
                            # Track toothbrush detections (common false positive for cricket bats)
                            if class_name.lower() == 'toothbrush':
                                toothbrush_detections.append(detection)
                                print(f"TOOTHBRUSH DETECTED: {class_name} (confidence: {conf:.3f}, size: {width}x{height}, aspect: {aspect_ratio})", file=sys.stderr)
                            
                            # Filter to sports whitelist ONLY
                            if is_sports_object(class_name):
                                # Apply confidence threshold (only for sports objects)
                                if conf >= CONFIDENCE_THRESHOLD:
                                    sports_detections.append(detection)
                                    print(f"SPORTS DETECTED: {class_name} (confidence: {conf:.3f})", file=sys.stderr)
                                else:
                                    # Log low-confidence sports detections for debugging
                                    print(f"LOW CONFIDENCE SPORTS: {class_name} ({conf:.3f}) < threshold ({CONFIDENCE_THRESHOLD})", file=sys.stderr)
                            else:
                                # Log non-sports detections for debugging
                                print(f"NON-SPORTS DETECTED: {class_name} (confidence: {conf:.3f})", file=sys.stderr)
            
            # Special handling: If we detected "toothbrush" but no sports objects, it might be a cricket bat
            # Cricket bats are often misidentified as toothbrushes by YOLO (known false positive)
            if len(sports_detections) == 0 and len(toothbrush_detections) > 0:
                print(f"POTENTIAL BAT MISIDENTIFICATION: Detected {len(toothbrush_detections)} toothbrush(es) but no sports objects", file=sys.stderr)
                
                # Check if toothbrush detections have characteristics of a bat:
                # 1. Multiple detections (STRONG indicator - bats are long objects detected multiple times)
                # 2. Large size (bats are larger than toothbrushes - area > 10000 pixels)
                # 3. Long aspect ratio (bats are long and thin - ratio > 3.0)
                
                large_toothbrushes = [d for d in toothbrush_detections if d.get('width') and d.get('height') and (d['width'] * d['height']) > 10000]
                long_toothbrushes = [d for d in toothbrush_detections if d.get('aspect_ratio') and d['aspect_ratio'] > 3.0]
                
                # Decision logic:
                # - If 2+ toothbrush detections → VERY LIKELY a bat (multiple detections of long object)
                # - If 1 toothbrush but large (>10000 pixels) → Likely a bat
                # - If 1 toothbrush but long aspect ratio (>3.0) → Likely a bat
                # - Otherwise, might actually be a toothbrush, so reject
                
                is_likely_bat = False
                reason = ""
                
                if len(toothbrush_detections) >= 2:
                    is_likely_bat = True
                    reason = f"Multiple toothbrush detections ({len(toothbrush_detections)}) - likely a bat"
                elif len(large_toothbrushes) > 0:
                    is_likely_bat = True
                    reason = f"Large toothbrush detection (size: {large_toothbrushes[0].get('width')}x{large_toothbrushes[0].get('height')}) - likely a bat"
                elif len(long_toothbrushes) > 0:
                    is_likely_bat = True
                    reason = f"Long toothbrush detection (aspect ratio: {long_toothbrushes[0].get('aspect_ratio')}) - likely a bat"
                
                if is_likely_bat:
                    print(f"BAT DETECTED (toothbrush false positive): {reason}", file=sys.stderr)
                    print(f"  - Total toothbrush detections: {len(toothbrush_detections)}", file=sys.stderr)
                    print(f"  - Large detections: {len(large_toothbrushes)}", file=sys.stderr)
                    print(f"  - Long detections: {len(long_toothbrushes)}", file=sys.stderr)
                    
                    # Create a synthetic "baseball bat" detection from toothbrush
                    # Use the highest confidence toothbrush detection
                    best_toothbrush = max(toothbrush_detections, key=lambda x: x['confidence'])
                    bat_detection = {
                        "class": "baseball bat",  # Map to sports class
                        "confidence": min(best_toothbrush['confidence'] + 0.15, 0.95),  # Boost confidence
                        "class_id": 38,  # COCO class ID for baseball bat
                        "original_detection": "toothbrush",
                        "reason": "toothbrush_false_positive",
                        "toothbrush_count": len(toothbrush_detections)
                    }
                    sports_detections.append(bat_detection)
                    print(f"ACCEPTED AS BAT: Converted toothbrush detection to baseball bat (confidence: {bat_detection['confidence']:.3f})", file=sys.stderr)
                else:
                    print(f"REJECTED: Single toothbrush detection with no bat-like characteristics", file=sys.stderr)
            
            # Verification decision
            # Rule: If ≥1 valid sports detection → VERIFIED, Else → REJECT
            verified = len(sports_detections) > 0
            confidence = 0.0
            
            if verified:
                # Use highest confidence sports object
                confidence = max([obj["confidence"] for obj in sports_detections])
                sports_classes = [obj["class"] for obj in sports_detections[:3]]
                
                # Check if any detection was converted from toothbrush
                converted_detections = [obj for obj in sports_detections if obj.get("original_detection") == "toothbrush"]
                if converted_detections:
                    message = f"Sports image verified: Detected cricket/baseball bat (initially detected as toothbrush - corrected). Confidence: {confidence:.1%}"
                else:
                    message = f"Sports image verified: Detected {len(sports_detections)} sports object(s) - {', '.join(sports_classes)}"
            else:
                # No sports objects detected → REJECT
                detected_classes = [obj["class"] for obj in all_detections[:5]]
                if all_detections:
                    message = f"Non-sports image rejected: Detected {len(all_detections)} object(s) but none are sports equipment. Detected: {', '.join(detected_classes)}"
                else:
                    message = "Non-sports image rejected: No sports objects detected"
            
            # Log rejection reason (for debugging, not in response)
            if not verified:
                print(f"REJECTION: {message}", file=sys.stderr)
                print(f"REJECTION: All detections: {[obj['class'] for obj in all_detections]}", file=sys.stderr)
                print(f"REJECTION: Detection confidences: {[(obj['class'], obj['confidence']) for obj in all_detections]}", file=sys.stderr)
            
            # Log successful verification details
            if verified:
                print(f"VERIFIED: Sports objects detected: {[obj['class'] for obj in sports_detections]}", file=sys.stderr)
                print(f"VERIFIED: Confidences: {[(obj['class'], obj['confidence']) for obj in sports_detections]}", file=sys.stderr)
            
            result = {
                "verified": verified,
                "confidence": round(confidence, 3),
                "detectedObjects": all_detections,  # All detections for debugging
                "sportsObjects": sports_detections,  # Only sports objects
                "message": message,
                "sportsObjectCount": len(sports_detections),
                "totalObjectCount": len(all_detections),
                "confidenceThreshold": CONFIDENCE_THRESHOLD
            }
            return result
        
        finally:
            # Clean up temporary converted file if we created one
            if is_temp_file and os.path.exists(converted_path):
                try:
                    os.remove(converted_path)
                    print(f"Cleaned up temporary file: {converted_path}", file=sys.stderr)
                except Exception as e:
                    print(f"Failed to clean up temporary file: {e}", file=sys.stderr)
    
    except Exception as e:
        # On error, reject image (strict mode)
        error_msg = str(e)
        print(f"VERIFICATION ERROR: {error_msg}", file=sys.stderr)
        return {
            "verified": False,
            "confidence": 0.0,
            "detectedObjects": [],
            "sportsObjects": [],
            "message": f"Verification error: {error_msg}. Image rejected.",
            "fallback": True,
            "error": error_msg,
            "reason": "verification_error"
        }


# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

if __name__ == "__main__":
    if len(sys.argv) < 2:
        result = {
            "verified": False,
            "confidence": 0.0,
            "detectedObjects": [],
            "sportsObjects": [],
            "message": "Invalid arguments. Usage: python sports_verify.py <image_path> [model_path]",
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
            "sportsObjects": [],
            "message": f"Image file not found: {image_path}",
            "fallback": True,
            "reason": "file_not_found"
        }
        print(json.dumps(result))
        sys.exit(0)
    
    result = verify_sports_image(image_path, model_path)
    print(json.dumps(result))

