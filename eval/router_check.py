"""
Score only the keyword-fallback router (no LLM, no database, no network) on a question set.

    python -m eval.router_check eval/heldout_questions.json

This is NOT the full benchmark: it measures the rules FloatChat falls back to when the LLM is unavailable, using the same
routing and filter checks as `python -m eval`. Answer quality is not measured here.
"""

import sys
from pathlib import Path

from eval.runner import check_case, load_cases


def evaluate(cases: list[dict]) -> list[dict]:
    from floatchat.router import keyword_route

    routes, results = {}, []
    for case in cases:
        history = []
        parent = case.get("follow_up_of")
        if parent:
            prev = routes[parent]
            history = [{"question": next(c["question"] for c in cases if c["id"] == parent),
                        "query_type": prev.path, "intent": prev.intent, "filters": prev.filters}]
        r = keyword_route(case["question"], history)
        routes[case["id"]] = r
        response = {"query_type": r.path, "intent": r.intent, "filters": r.filters,
                    "steps": [{"step": "understood", "path": r.path, "intent": r.intent, "filters": r.filters,
                               "router": "keywords"}]}
        results.append(check_case(case, 200, response, 0))
    return results


def main(argv=None) -> int:
    path = (argv or sys.argv[1:] or [str(Path(__file__).parent / "questions.json")])[0]
    results = evaluate(load_cases(path))
    ok = [r for r in results if r["routing"] and r["filters"]]
    for r in results:
        if not (r["routing"] and r["filters"]):
            print(f"MISS {r['id']}: expected {r['expected']} -> {r['note']}")
    print(f"{path}: routing {sum(r['routing'] for r in results)}/{len(results)}, "
          f"filters {sum(r['filters'] for r in results)}/{len(results)}, "
          f"both {len(ok)}/{len(results)} (keyword router only)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
