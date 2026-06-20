"""
Composite Infringement Score (CIS) Calculator
=============================================
CIS = W1*duration_score + W2*zone_score + W3*recurrence_score + W4*peak_hour_score

All component scores are normalised to [0, 1].
The final score is also clamped to [0, 1] and rounded to 3 decimal places.
"""
from app.config import get_settings

settings = get_settings()

# Peak hours (typical urban morning + evening rush)
PEAK_HOURS = set(range(8, 11)) | set(range(17, 20))

# Zone severity map — extend with actual zone data in production
ZONE_SEVERITY: dict[str, float] = {
    "no_parking": 1.0,
    "bus_stop": 0.9,
    "hospital": 0.95,
    "school_zone": 0.85,
    "yellow_line": 0.8,
    "metered": 0.6,
    "residential": 0.4,
    "default": 0.5,
}


def compute_cis(
    duration_minutes: int = 0,
    zone_type: str = "default",
    recurrence_count: int = 0,
    hour_of_day: int = 12,
) -> tuple[float, str]:
    """
    Returns (cis_score, cis_category).

    Parameters
    ----------
    duration_minutes : parking duration in minutes (0–∞)
    zone_type        : one of ZONE_SEVERITY keys (defaults to "default")
    recurrence_count : number of prior violations by this vehicle (0–∞)
    hour_of_day      : 0–23 hour when violation was detected
    """
    w1, w2, w3, w4 = settings.CIS_W1, settings.CIS_W2, settings.CIS_W3, settings.CIS_W4

    # Duration score: saturates at 120 minutes
    d = min(duration_minutes / 120.0, 1.0)

    # Zone severity score
    z = ZONE_SEVERITY.get(zone_type.lower(), ZONE_SEVERITY["default"])

    # Recurrence score: saturates at 5 prior violations
    r = min(recurrence_count / 5.0, 1.0)

    # Peak hour binary score
    p = 1.0 if hour_of_day in PEAK_HOURS else 0.0

    score = round(w1 * d + w2 * z + w3 * r + w4 * p, 3)
    score = max(0.0, min(1.0, score))

    if score >= 0.75:
        category = "CRITICAL"
    elif score >= 0.5:
        category = "HIGH"
    elif score >= 0.25:
        category = "MEDIUM"
    else:
        category = "LOW"

    return score, category
