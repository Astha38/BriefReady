import re
from typing import Optional

_QUOTE_TRANSLATION = str.maketrans({
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2013": "-",
    "\u2014": "-",
})


def normalize_text(text: str) -> str:
    """Lowercase, normalize quotes/dashes, and collapse whitespace."""
    if not text:
        return ""
    cleaned = text.translate(_QUOTE_TRANSLATION)
    return re.sub(r"\s+", " ", cleaned.strip().lower())


def evidence_in_message(quote: str, message: str) -> bool:
    """Return True if quote appears verbatim (ignoring case/whitespace) in message.

    Also supports multi-part quotes joined by ellipsis ("..." or "…") when
    quoting two conflicting statements, requiring every segment to appear.
    """
    norm_quote = normalize_text(quote)
    norm_msg = normalize_text(message)
    if not norm_quote or not norm_msg:
        return False

    if norm_quote in norm_msg:
        return True

    parts = [p.strip() for p in re.split(r"\s*(?:\.\.\.|…)\s*", norm_quote) if p.strip()]
    if len(parts) >= 2 and all(len(p) >= 3 for p in parts):
        return all(p in norm_msg for p in parts)

    return False


def find_evidence_span(quote: str, message: str) -> Optional[tuple[int, int]]:
    """Locate the (start, end) character span of a quote in the original message."""
    if not quote or not message:
        return None
    tokens = normalize_text(quote).split()
    if not tokens:
        return None
    pattern = r"\s+".join(re.escape(tok) for tok in tokens)
    match = re.search(pattern, message.translate(_QUOTE_TRANSLATION), flags=re.IGNORECASE)
    if match:
        return match.span()
    return None
