import cv2
import numpy as np
from deepface import DeepFace
from PIL import Image
import io
import base64

class ForensicFaceAnalyzer:
    """
    AI-Powered Forensic Face Reconstruction and Analysis System
    Uses OpenCV for image enhancement and DeepFace for facial analysis
    """

    def __init__(self):
        self.enhancement_methods = {
            'unsharp_mask': self.unsharp_mask,
            'denoising': self.denoise_image,
            'super_resolution': self.super_resolution,
            'adaptive_histogram': self.adaptive_histogram_equalization,
        }

    def analyze_image(self, image_bytes):
        """
        Main analysis pipeline for forensic face reconstruction
        """
        # Decode image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        if img is None:
            raise ValueError("Failed to decode image")

        # Analyze image quality
        blur_score = self.detect_blur(img)
        quality_score = self.assess_quality(img)
        sharpness = self.calculate_sharpness(img)

        # Enhance image
        enhanced_img = self.enhance_image(img, blur_score)

        # Detect and analyze faces
        detections = []
        try:
            # Use DeepFace for comprehensive facial analysis
            analysis = DeepFace.analyze(
                img_path=enhanced_img,
                actions=['age', 'gender', 'race', 'emotion'],
                enforce_detection=False,
                detector_backend='opencv'
            )

            if isinstance(analysis, list):
                for face in analysis:
                    detections.append({
                        'face_confidence': face.get('face_confidence', 0.0),
                        'emotions': face.get('emotion', {}),
                        'age': face.get('age', 0),
                        'gender': face.get('dominant_gender', 'Unknown'),
                        'race': face.get('race', {}),
                    })
            else:
                detections.append({
                    'face_confidence': analysis.get('face_confidence', 0.0),
                    'emotions': analysis.get('emotion', {}),
                    'age': analysis.get('age', 0),
                    'gender': analysis.get('dominant_gender', 'Unknown'),
                    'race': analysis.get('race', {}),
                })
        except Exception as e:
            print(f"Face analysis error: {e}")

        # Convert images to base64
        original_b64 = self.image_to_base64(img)
        enhanced_b64 = self.image_to_base64(enhanced_img)

        return {
            'original': original_b64,
            'enhanced': enhanced_b64,
            'detections': detections,
            'analysis': {
                'blur_score': float(blur_score),
                'quality_score': float(quality_score),
                'sharpness': float(sharpness),
                'enhancement_applied': 'Unsharp Mask + Denoising + Super Resolution'
            }
        }

    def detect_blur(self, img):
        """
        Detect blur using Laplacian variance method
        """
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        laplacian_var = cv2.Laplacian(gray, cv2.CV_64F).var()
        return laplacian_var

    def assess_quality(self, img):
        """
        Assess overall image quality
        """
        # Calculate multiple quality metrics
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # Contrast
        contrast = gray.std()

        # Brightness
        brightness = gray.mean()

        # Combined quality score (normalized)
        quality = (contrast / 128.0) * 50 + (brightness / 255.0) * 50

        return min(100, max(0, quality))

    def calculate_sharpness(self, img):
        """
        Calculate image sharpness using gradient magnitude
        """
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # Calculate gradients
        gx = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        gy = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)

        # Gradient magnitude
        magnitude = np.sqrt(gx**2 + gy**2)
        sharpness = magnitude.mean()

        return sharpness

    def enhance_image(self, img, blur_score):
        """
        Apply multiple enhancement techniques based on image quality
        """
        enhanced = img.copy()

        # Apply denoising if needed
        if blur_score < 100:
            enhanced = self.denoise_image(enhanced)

        # Apply unsharp masking for sharpening
        enhanced = self.unsharp_mask(enhanced)

        # Apply adaptive histogram equalization
        enhanced = self.adaptive_histogram_equalization(enhanced)

        # Apply super resolution if severely blurred
        if blur_score < 50:
            enhanced = self.super_resolution(enhanced)

        return enhanced

    def unsharp_mask(self, img, kernel_size=(5, 5), sigma=1.0, amount=1.5, threshold=0):
        """
        Unsharp masking for image sharpening
        """
        blurred = cv2.GaussianBlur(img, kernel_size, sigma)
        sharpened = float(amount + 1) * img - float(amount) * blurred
        sharpened = np.maximum(sharpened, np.zeros(sharpened.shape))
        sharpened = np.minimum(sharpened, 255 * np.ones(sharpened.shape))
        sharpened = sharpened.round().astype(np.uint8)

        if threshold > 0:
            low_contrast_mask = np.absolute(img - blurred) < threshold
            np.copyto(sharpened, img, where=low_contrast_mask)

        return sharpened

    def denoise_image(self, img):
        """
        Apply Non-local Means Denoising
        """
        return cv2.fastNlMeansDenoisingColored(img, None, 10, 10, 7, 21)

    def adaptive_histogram_equalization(self, img):
        """
        Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
        """
        lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)

        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        l = clahe.apply(l)

        enhanced = cv2.merge([l, a, b])
        return cv2.cvtColor(enhanced, cv2.COLOR_LAB2BGR)

    def super_resolution(self, img):
        """
        Apply basic super resolution using bicubic interpolation
        Note: For production, consider using deep learning models like ESRGAN
        """
        height, width = img.shape[:2]

        # Upscale and then downscale to denoise and enhance
        upscaled = cv2.resize(img, (width * 2, height * 2), interpolation=cv2.INTER_CUBIC)
        downscaled = cv2.resize(upscaled, (width, height), interpolation=cv2.INTER_AREA)

        return downscaled

    def image_to_base64(self, img):
        """
        Convert OpenCV image to base64 string
        """
        _, buffer = cv2.imencode('.png', img)
        img_bytes = buffer.tobytes()
        b64_string = base64.b64encode(img_bytes).decode('utf-8')
        return f"data:image/png;base64,{b64_string}"


# Flask API (optional standalone backend)
if __name__ == "__main__":
    from flask import Flask, request, jsonify
    from flask_cors import CORS

    app = Flask(__name__)
    CORS(app)
    analyzer = ForensicFaceAnalyzer()

    @app.route('/api/analyze', methods=['POST'])
    def analyze():
        try:
            if 'image' not in request.files:
                return jsonify({'error': 'No image provided'}), 400

            file = request.files['image']
            image_bytes = file.read()

            result = analyzer.analyze_image(image_bytes)
            return jsonify(result)

        except Exception as e:
            return jsonify({'error': str(e)}), 500

    @app.route('/health', methods=['GET'])
    def health():
        return jsonify({'status': 'healthy'})

    app.run(host='0.0.0.0', port=5000, debug=True)
