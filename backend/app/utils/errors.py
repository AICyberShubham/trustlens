from __future__ import annotations


class TruthLensError(Exception):
    """Base app exception. `status_code` maps directly to HTTP status."""
    status_code: int = 500
    code: str = "internal_error"

    def __init__(self, message: str, *, code: str | None = None, status_code: int | None = None):
        super().__init__(message)
        self.message = message
        if code is not None:
            self.code = code
        if status_code is not None:
            self.status_code = status_code


class ValidationError(TruthLensError):
    status_code = 400
    code = "validation_error"


class UnsupportedMediaError(TruthLensError):
    status_code = 415
    code = "unsupported_media"


class UploadTooLargeError(TruthLensError):
    status_code = 413
    code = "upload_too_large"


class DetectorUnavailableError(TruthLensError):
    """Raised when a detector cannot load its weights. Non-fatal — orchestrator skips it."""
    status_code = 503
    code = "detector_unavailable"
