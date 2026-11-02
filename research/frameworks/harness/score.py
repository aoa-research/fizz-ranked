"""Pure-Python onset scoring helpers for the framework bake-off harness."""

from __future__ import annotations


def class_f(
    reference: list[float],
    estimate: list[float],
    window_ms: float = 20.0,
) -> tuple[float, float, float]:
    """
    Greedy one-to-one onset match within window_ms (mir_eval-style).

    Returns (precision, recall, f). Empty reference and empty estimate → (1, 1, 1).
    One side empty → P or R is 0 and F is 0.
    """
    ref = sorted(float(t) for t in reference)
    est = sorted(float(t) for t in estimate)

    if not ref and not est:
        return 1.0, 1.0, 1.0
    if not ref or not est:
        return 0.0, 0.0, 0.0

    used_est: set[int] = set()
    matches = 0
    for r in ref:
        best_j: int | None = None
        best_dist = window_ms + 1.0
        for j, e in enumerate(est):
            if j in used_est:
                continue
            dist = abs(r - e)
            if dist <= window_ms and dist < best_dist:
                best_j = j
                best_dist = dist
        if best_j is not None:
            used_est.add(best_j)
            matches += 1

    recall = matches / len(ref)
    precision = matches / len(est)
    if precision + recall == 0.0:
        f = 0.0
    else:
        f = 2.0 * precision * recall / (precision + recall)
    return precision, recall, f


def hybrid_keeps(baseline_f: float, challenger_f: float) -> bool:
    """True only when the challenger strictly beats the baseline F."""
    return challenger_f > baseline_f


def disqualified(moved_constants: bool) -> bool:
    """True when the candidate moved frozen meter constants."""
    return moved_constants


def _assert_close(a: float, b: float, tol: float = 1e-9) -> None:
    if abs(a - b) > tol:
        raise AssertionError(f"{a!r} != {b!r}")


def _self_check() -> None:
    p, r, f = class_f([], [])
    _assert_close(p, 1.0)
    _assert_close(r, 1.0)
    _assert_close(f, 1.0)

    p, r, f = class_f([100.0], [100.0], window_ms=20.0)
    _assert_close(p, 1.0)
    _assert_close(r, 1.0)
    _assert_close(f, 1.0)

    p, r, f = class_f([100.0], [130.0], window_ms=20.0)
    _assert_close(p, 0.0)
    _assert_close(r, 0.0)
    _assert_close(f, 0.0)

    p, r, f = class_f([0.0, 100.0, 200.0], [5.0, 105.0], window_ms=20.0)
    _assert_close(p, 1.0)
    _assert_close(r, 2.0 / 3.0)
    _assert_close(f, 0.8)

    assert hybrid_keeps(0.5, 0.6)
    assert not hybrid_keeps(0.6, 0.6)
    assert not hybrid_keeps(0.7, 0.6)

    assert disqualified(True)
    assert not disqualified(False)


if __name__ == "__main__":
    _self_check()
    print("PASS")
