import hmac
import os
from typing import Optional

from fastapi import Header, HTTPException


def verify_api_token(x_api_key: Optional[str] = Header(default=None)) -> Optional[str]:
    """Enforce optional X-API-Key authentication when BRIEFREADY_API_KEY is configured."""
    expected = os.getenv("BRIEFREADY_API_KEY", "").strip()
    if not expected:
        return None
    if not x_api_key or not hmac.compare_digest(x_api_key, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing API key.")
    return x_api_key
