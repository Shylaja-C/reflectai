"""
Unit tests for IRC compliance logic and RL estimation model.
These tests validate the core scientific claims of the system.
"""
import pytest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.ai_pipeline import (
    compute_compliance, estimate_rl_cnn, physics_rl_deterministic,
    IRC_THRESHOLDS, DEGRADATION_RATE, WEATHER_FACTOR,
)
from app.models import AssetType, ComplianceStatus


# ── IRC Threshold tests ───────────────────────────────────────────────────────

class TestIRCThresholds:
    """Validate thresholds match IRC:67-2012 and IRC:35-2015."""

    def test_traffic_sign_gantry_threshold(self):
        """IRC:67-2012 Table 3 — Type III sheeting minimum 70 mcd/lx/m²"""
        assert IRC_THRESHOLDS[AssetType.TRAFFIC_SIGN_GANTRY] == 70.0

    def test_traffic_sign_shoulder_threshold(self):
        """IRC:67-2012 Table 3 — Type II sheeting minimum 50 mcd/lx/m²"""
        assert IRC_THRESHOLDS[AssetType.TRAFFIC_SIGN_SHOULDER] == 50.0

    def test_lane_line_threshold(self):
        """IRC:35-2015 Table 1 — white lane marking minimum 100 mcd/lx/m²"""
        assert IRC_THRESHOLDS[AssetType.LANE_LINE] == 100.0

    def test_road_stud_threshold(self):
        """IRC:35-2015 Cl.9.1 — retroreflective stud minimum 300 mcd/lx/m²"""
        assert IRC_THRESHOLDS[AssetType.ROAD_STUD] == 300.0

    def test_zebra_crossing_threshold(self):
        """IRC:35-2015 Cl.6.4 — pedestrian crossing minimum 150 mcd/lx/m²"""
        assert IRC_THRESHOLDS[AssetType.ZEBRA_CROSSING] == 150.0

    def test_all_thresholds_positive(self):
        for asset_type, threshold in IRC_THRESHOLDS.items():
            assert threshold > 0, f"{asset_type} threshold must be positive"


# ── Compliance classification tests ──────────────────────────────────────────

class TestComplianceClassification:
    """Validate PASS/WARNING/FAIL boundaries per IRC."""

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_pass_at_threshold(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        assert compute_compliance(threshold, threshold) == ComplianceStatus.PASS

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_pass_above_threshold(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        assert compute_compliance(threshold * 1.5, threshold) == ComplianceStatus.PASS

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_warning_at_80pct(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        rl = threshold * 0.80
        assert compute_compliance(rl, threshold) == ComplianceStatus.WARNING

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_warning_between_80_and_100(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        rl = threshold * 0.90
        assert compute_compliance(rl, threshold) == ComplianceStatus.WARNING

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_fail_below_80pct(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        rl = threshold * 0.79
        assert compute_compliance(rl, threshold) == ComplianceStatus.FAIL

    @pytest.mark.parametrize("asset_type", list(AssetType))
    def test_fail_at_zero(self, asset_type):
        threshold = IRC_THRESHOLDS[asset_type]
        assert compute_compliance(0.0, threshold) == ComplianceStatus.FAIL

    def test_lane_line_concrete_pass(self):
        """Lane line: 120 mcd ≥ 100 mcd threshold → PASS"""
        assert compute_compliance(120.0, 100.0) == ComplianceStatus.PASS

    def test_lane_line_concrete_warning(self):
        """Lane line: 85 mcd is 85% of 100 → WARNING"""
        assert compute_compliance(85.0, 100.0) == ComplianceStatus.WARNING

    def test_lane_line_concrete_fail(self):
        """Lane line: 70 mcd is 70% of 100 → FAIL"""
        assert compute_compliance(70.0, 100.0) == ComplianceStatus.FAIL


# ── Physical degradation model tests ─────────────────────────────────────────

class TestDegradationModel:
    """Validate the physics-based RL estimation model."""

    def test_rl_decreases_with_age(self):
        """RL must decrease as asset ages (monotonic degradation)."""
        asset_type = AssetType.LANE_LINE
        rl_new = physics_rl_deterministic(asset_type, "day", age_years=0.5)
        rl_old = physics_rl_deterministic(asset_type, "day", age_years=7.0)
        assert rl_new > rl_old, "Older assets must have lower RL"

    def test_weather_degrades_rl(self):
        """Fog and rain must produce lower apparent RL than clear day."""
        asset_type = AssetType.TRAFFIC_SIGN_GANTRY
        rl_day = physics_rl_deterministic(asset_type, "day", age_years=2.0)
        rl_fog = physics_rl_deterministic(asset_type, "fog", age_years=2.0)
        rl_rain = physics_rl_deterministic(asset_type, "rain", age_years=2.0)
        assert rl_day > rl_fog, "Fog must reduce apparent RL vs clear day"
        assert rl_day > rl_rain, "Rain must reduce apparent RL vs clear day"

    def test_weather_factors_in_range(self):
        """All weather correction factors must be in (0, 1]."""
        for condition, factor in WEATHER_FACTOR.items():
            assert 0 < factor <= 1.0, f"Weather factor for {condition} out of range"

    def test_degradation_rates_realistic(self):
        """Annual degradation rates must be between 5% and 25% (FHWA bounds)."""
        for asset_type, rate in DEGRADATION_RATE.items():
            assert 0.05 <= rate <= 0.25, f"Degradation rate for {asset_type} unrealistic: {rate}"

    def test_rl_always_positive(self):
        """RL value must never be negative."""
        for asset_type in AssetType:
            for weather in ["day", "night", "fog", "rain"]:
                for age in [0.1, 5.0, 15.0]:
                    rl = physics_rl_deterministic(asset_type, weather, age)
                    assert rl > 0, f"RL must be positive: {asset_type}, {weather}, age={age}"

    def test_new_asset_above_threshold(self):
        """Newly installed assets (age < 1yr) should generally pass IRC."""
        for asset_type in AssetType:
            threshold = IRC_THRESHOLDS[asset_type]
            rl = physics_rl_deterministic(asset_type, "day", age_years=0.1)
            assert rl > threshold, f"New {asset_type} should exceed IRC threshold"

    def test_very_old_asset_likely_fails(self):
        """Assets > 10 years old should typically fall below IRC threshold."""
        fail_count = 0
        for asset_type in AssetType:
            threshold = IRC_THRESHOLDS[asset_type]
            rl = physics_rl_deterministic(asset_type, "day", age_years=12.0)
            if rl < threshold:
                fail_count += 1
        assert fail_count >= 5, "Most 12-year-old assets should fail IRC"


# ── Confidence score tests ────────────────────────────────────────────────────

class TestConfidenceScores:
    def test_confidence_in_valid_range(self):
        for asset_type in AssetType:
            _, confidence = estimate_rl_cnn(None, asset_type, "day")
            assert 0.0 <= confidence <= 1.0, f"Confidence out of range for {asset_type}"

    def test_rl_value_positive(self):
        for asset_type in AssetType:
            rl, _ = estimate_rl_cnn(None, asset_type, "day")
            assert rl > 0, f"RL must be positive for {asset_type}"
