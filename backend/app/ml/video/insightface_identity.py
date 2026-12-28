"""Identity drift across sampled video frames using InsightFace embeddings.

If the same face appears in multiple frames with drifting embedding, that's a
strong face-swap signal. If no face is consistently detected we skip cleanly.
"""
from __future__ import annotations

import numpy as np

from app.ml.base import Detector, VideoPayload
from app.ml.image.insightface_embed import get_face_app
from app.models import CheckResult


class InsightFaceVideoIdentityDetector(Detector):
    id = "insightface_video_identity"
    name = "Face Identity Drift (Face-Swap Detection)"
    category = "Face"
    weight = 0.15
    modality = "video"

    def warmup(self) -> None:
        get_face_app()

    def run(self, payload: VideoPayload) -> CheckResult | None:
        app = get_face_app()
        if app is None or not payload.frames:
            return None
        embeddings = []
        for f in payload.frames:
            faces = app.get(f)
            if faces:
                # Take the largest face per frame to stay on the same identity.
                f0 = max(faces, key=lambda x: (x.bbox[2] - x.bbox[0]) * (x.bbox[3] - x.bbox[1]))
                embeddings.append(f0.normed_embedding)
        if len(embeddings) < 2:
            return self.make_result(
                score=70, confidence=45,
                evidence=f"Only {len(embeddings)} face embedding(s) recovered — "
                         f"insufficient to judge identity drift.",
            )
        E = np.stack(embeddings)
        # Pairwise cosine similarity (embeddings already normalized).
        sims = E @ E.T
        iu = np.triu_indices(len(E), k=1)
        pair_sims = sims[iu]
        mean_sim = float(pair_sims.mean())
        min_sim = float(pair_sims.min())
        # Real: same person across frames -> >0.6 typically.
        # Face-swap: drifts substantially per frame.
        if mean_sim >= 0.6:
            score = 88
            verdict = "consistent identity across frames"
        elif mean_sim >= 0.4:
            score = 60
            verdict = "moderate identity drift"
        else:
            score = 30
            verdict = "strong identity drift — possible face swap or generation"
        return self.make_result(
            score=score,
            confidence=min(90.0, 60 + len(embeddings) * 3),
            evidence=(
                f"{len(embeddings)} embeddings, mean pairwise cosine="
                f"{mean_sim:.2f}, min={min_sim:.2f} ({verdict})."
            ),
        )


class BlinkDetector(Detector):
    """Very lightweight eye-aspect-ratio blink detector using MediaPipe landmarks.

    Only checks that *some* eye-openness variation exists over the sampled
    frames. A total absence of blinks in a talking-head video is suspicious.
    """
    id = "blink_rate"
    name = "Eye Blink Presence"
    category = "Face"
    weight = 0.05
    modality = "video"

    def run(self, payload: VideoPayload) -> CheckResult | None:
        try:
            import mediapipe as mp
        except Exception:
            return None
        mp_face = mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True, max_num_faces=1, refine_landmarks=True,
            min_detection_confidence=0.5,
        )
        import cv2
        # EAR-ish: vertical / horizontal distance for left eye landmarks.
        L_TOP, L_BOT, L_LEFT, L_RIGHT = 159, 145, 33, 133
        ratios = []
        for f in payload.frames:
            rgb = cv2.cvtColor(f, cv2.COLOR_BGR2RGB)
            r = mp_face.process(rgb)
            if not r.multi_face_landmarks:
                continue
            lm = r.multi_face_landmarks[0].landmark
            v = abs(lm[L_TOP].y - lm[L_BOT].y)
            h = abs(lm[L_LEFT].x - lm[L_RIGHT].x)
            if h > 0:
                ratios.append(v / h)
        mp_face.close()
        if len(ratios) < 3:
            return self.make_result(
                score=70, confidence=35,
                evidence=f"Only {len(ratios)} usable eye measurements — inconclusive.",
            )
        arr = np.array(ratios)
        variation = float(arr.std() / (arr.mean() + 1e-6))
        # >0.15 CoV suggests real eye motion; near-zero suggests fixed/synthetic.
        score = 82 if variation > 0.15 else (55 if variation > 0.05 else 35)
        return self.make_result(
            score=score,
            confidence=60,
            evidence=f"Eye-openness CoV across {len(ratios)} frames = {variation:.2f}.",
        )
