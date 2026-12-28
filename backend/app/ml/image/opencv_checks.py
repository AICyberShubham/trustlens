"""OpenCV-based image forensics.

Uses only cv2 + numpy — no external weights, so this always runs. Signals:
- Haar cascade face detection (presence + count).
- Sensor noise consistency via residual after median filter.
- Compression / block artifact score via DCT high-frequency energy.
- Edge sharpness / consistency via Laplacian variance across a grid.
"""
from __future__ import annotations

import cv2
import numpy as np

from app.ml.base import Detector, ImagePayload
from app.models import CheckResult

_HAAR = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)


class OpenCVFaceDetector(Detector):
    id = "opencv_face"
    name = "Face Detection & Landmarks"
    category = "Face"
    weight = 0.10
    modality = "image"

    def run(self, payload: ImagePayload) -> CheckResult | None:
        gray = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2GRAY)
        faces = _HAAR.detectMultiScale(gray, scaleFactor=1.2, minNeighbors=5, minSize=(48, 48))
        if len(faces) == 0:
            return self.make_result(
                score=70,
                confidence=55,
                evidence="No faces detected — skipping face-based deepfake heuristics. "
                         "Score defaults to a neutral value.",
            )
        # Multiple face regions with drastically different sizes can indicate
        # composited content. Not a strong signal alone.
        sizes = [w * h for (_, _, w, h) in faces]
        size_ratio = max(sizes) / max(min(sizes), 1)
        score = 85 if size_ratio < 4 else 60
        return self.make_result(
            score=score,
            confidence=70,
            evidence=f"Detected {len(faces)} face region(s). Size-ratio max/min={size_ratio:.1f}.",
        )


class OpenCVNoiseDetector(Detector):
    id = "opencv_noise"
    name = "Sensor Noise Analysis"
    category = "Signal"
    weight = 0.08
    modality = "image"

    def run(self, payload: ImagePayload) -> CheckResult | None:
        img = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2GRAY).astype(np.float32)
        denoised = cv2.medianBlur(img.astype(np.uint8), 3).astype(np.float32)
        residual = img - denoised
        # Split image into 4x4 grid, measure std per tile, then variance across tiles.
        h, w = residual.shape
        tile_h, tile_w = h // 4, w // 4
        stds = []
        for i in range(4):
            for j in range(4):
                tile = residual[i*tile_h:(i+1)*tile_h, j*tile_w:(j+1)*tile_w]
                if tile.size:
                    stds.append(float(np.std(tile)))
        if not stds:
            return None
        stds_arr = np.array(stds)
        mean = float(stds_arr.mean())
        cov = float(stds_arr.std() / (mean + 1e-6))  # coefficient of variation

        # Real cameras: uniform noise, low CoV. AI/composited: patchy, high CoV.
        # Empirical bands from a small internal sample — tune with a labelled set.
        if cov < 0.25:
            score, verdict = 85, "uniform sensor noise"
        elif cov < 0.5:
            score, verdict = 65, "moderate noise variance"
        else:
            score, verdict = 35, "highly non-uniform noise, possible splicing or synthesis"
        return self.make_result(
            score=score,
            confidence=65,
            evidence=f"Noise CoV={cov:.2f} across 16 tiles ({verdict}).",
        )


class OpenCVCompressionDetector(Detector):
    id = "opencv_compression"
    name = "Compression / ELA Analysis"
    category = "Signal"
    weight = 0.10
    modality = "image"

    def run(self, payload: ImagePayload) -> CheckResult | None:
        gray = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2GRAY)
        # Re-encode at JPEG q=90, diff — poor-person's ELA.
        ok, buf = cv2.imencode(".jpg", gray, [cv2.IMWRITE_JPEG_QUALITY, 90])
        if not ok:
            return None
        recompressed = cv2.imdecode(np.frombuffer(buf, dtype=np.uint8), cv2.IMREAD_GRAYSCALE)
        diff = cv2.absdiff(gray, recompressed).astype(np.float32)

        h, w = diff.shape
        tile_h, tile_w = h // 8, w // 8
        tile_means = []
        for i in range(8):
            for j in range(8):
                tile = diff[i*tile_h:(i+1)*tile_h, j*tile_w:(j+1)*tile_w]
                if tile.size:
                    tile_means.append(float(tile.mean()))
        if not tile_means:
            return None
        arr = np.array(tile_means)
        # Localized bright spots in the diff = uneven compression history.
        p95 = float(np.percentile(arr, 95))
        median = float(np.median(arr)) + 1e-6
        localization = p95 / median

        if localization < 2.0:
            score = 82
            verdict = "uniform compression history"
        elif localization < 3.5:
            score = 60
            verdict = "mild localization — possible edits"
        else:
            score = 32
            verdict = "strong localized compression differences — likely spliced or edited"
        return self.make_result(
            score=score,
            confidence=70,
            evidence=f"ELA-style p95/median={localization:.2f} ({verdict}).",
        )


class OpenCVEdgeDetector(Detector):
    id = "opencv_edges"
    name = "Edge Sharpness Consistency"
    category = "Signal"
    weight = 0.05
    modality = "image"

    def run(self, payload: ImagePayload) -> CheckResult | None:
        gray = cv2.cvtColor(payload.frame, cv2.COLOR_BGR2GRAY)
        lap = cv2.Laplacian(gray, cv2.CV_64F)
        h, w = lap.shape
        tile_h, tile_w = h // 3, w // 3
        vars_ = []
        for i in range(3):
            for j in range(3):
                tile = lap[i*tile_h:(i+1)*tile_h, j*tile_w:(j+1)*tile_w]
                if tile.size:
                    vars_.append(float(tile.var()))
        if not vars_:
            return None
        arr = np.array(vars_)
        cov = float(arr.std() / (arr.mean() + 1e-6))
        score = 82 if cov < 0.6 else (60 if cov < 1.2 else 40)
        return self.make_result(
            score=score,
            confidence=60,
            evidence=f"Laplacian-variance CoV across 3x3 grid = {cov:.2f}.",
        )
