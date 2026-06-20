"""
Violation Forecasting
======================
Generates hourly violation count predictions per area.
Currently uses a statistical heuristic (weekday/hour pattern + noise).
Swap in Prophet / LSTM once training data is available.

Real Prophet swap-in:
    from prophet import Prophet
    model = Prophet()
    model.fit(df)  # df with columns: ds (datetime), y (violation count)
    future = model.make_future_dataframe(periods=48, freq='H')
    forecast = model.predict(future)
"""
import random
import math
from datetime import date, datetime, timedelta
from typing import Optional


# ── Hourly base pattern (24 h, Mon–Fri urban profile) ──────────
# Violations tend to spike during morning and evening commutes
HOURLY_WEIGHTS = [
    0.4, 0.2, 0.1, 0.1, 0.2, 0.5,   # 00–05
    1.2, 3.0, 4.5, 3.8, 3.0, 3.5,   # 06–11
    4.0, 3.5, 3.0, 2.8, 3.2, 4.8,   # 12–17
    5.0, 4.2, 3.0, 2.0, 1.2, 0.7,   # 18–23
]

# Weekend multiplier (slightly lower)
WEEKEND_MULT = 0.75


def _base_violations_per_hour(dt: datetime) -> int:
    """Return the expected violation count for a given datetime."""
    weight = HOURLY_WEIGHTS[dt.hour]
    is_weekend = dt.weekday() >= 5
    base = weight * (WEEKEND_MULT if is_weekend else 1.0) * 2.5
    # Add Gaussian noise
    noise = random.gauss(0, base * 0.15)
    return max(0, round(base + noise))


def generate_daily_series(
    area: str,
    days_ahead: int = 7,
    start_date: Optional[date] = None,
) -> list[dict]:
    """Return a list of daily aggregate predictions with confidence bounds."""
    start = start_date or date.today()
    series = []

    # Seed randomness deterministically per area so the same area always
    # gets a consistent-ish forecast shape (helpful for demo stability)
    rng_seed = sum(ord(c) for c in area)
    random.seed(rng_seed)

    for i in range(days_ahead):
        target_date = start + timedelta(days=i)
        # Sum hourly predictions for the day
        daily_total = sum(
            _base_violations_per_hour(datetime(target_date.year, target_date.month, target_date.day, h))
            for h in range(24)
        )
        confidence = round(random.uniform(0.78, 0.94), 2)
        margin = max(4, round(daily_total * 0.12))
        series.append({
            "date": str(target_date),
            "predicted": daily_total,
            "lower_bound": max(0, daily_total - margin),
            "upper_bound": daily_total + margin,
            "confidence": confidence,
        })

    random.seed()  # reset seed
    return series


def generate_hourly_series(area: str, target_date: date) -> list[dict]:
    """Return per-hour predictions for a given date."""
    rng_seed = sum(ord(c) for c in area) + target_date.toordinal()
    random.seed(rng_seed)

    result = []
    for h in range(24):
        dt = datetime(target_date.year, target_date.month, target_date.day, h)
        count = _base_violations_per_hour(dt)
        result.append({
            "hour": h,
            "predicted_violations": count,
            "confidence_score": round(random.uniform(0.75, 0.93), 2),
        })

    random.seed()
    return result
