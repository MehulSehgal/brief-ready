import unittest

from analyzer import MAX_REQUEST_LENGTH, analyze_request


class AnalyzeRequestTests(unittest.TestCase):
    def test_example_keeps_quoted_evidence_and_finds_gaps(self):
        request = (
            "Build a modern website quickly. We need a contact form and a gallery. "
            "I will send the photos."
        )
        result = analyze_request(request)
        findings = {item["key"]: item for item in result["findings"]}

        self.assertEqual(findings["features"]["value"], "contact form, gallery")
        self.assertEqual(findings["design"]["status"], "unclear")
        self.assertEqual(findings["deadline"]["status"], "unclear")
        self.assertEqual(findings["pages"]["status"], "missing")
        self.assertEqual(result["questions"][0]["key"], "pages")
        self.assertEqual(result["readiness"], {"settled": 3, "total": 8})
        for finding in result["findings"]:
            for evidence in finding["evidence"]:
                self.assertEqual(
                    request[evidence["start"] : evidence["end"]],
                    evidence["quote"],
                )

    def test_precise_scope_and_assignments_are_confirmed(self):
        request = (
            "Include a home page by March 20, 2027. Budget is $5,000. "
            "Client will send the logo. Done when the client approves the launch."
        )
        findings = {item["key"]: item for item in analyze_request(request)["findings"]}

        self.assertEqual(findings["pages"]["status"], "confirmed")
        self.assertEqual(findings["deadline"]["status"], "confirmed")
        self.assertEqual(findings["budget"]["status"], "confirmed")
        self.assertEqual(findings["responsibilities"]["status"], "confirmed")
        self.assertEqual(findings["definition_of_done"]["status"], "confirmed")

    def test_mentions_without_actionable_values_remain_unclear_or_missing(self):
        findings = {
            item["key"]: item
            for item in analyze_request("We need content. The budget is about $5k.")["findings"]
        }
        self.assertEqual(findings["content"]["status"], "unclear")
        self.assertEqual(findings["budget"]["status"], "unclear")
        self.assertEqual(findings["pages"]["status"], "missing")

    def test_page_names_are_not_inferred_from_feature_names(self):
        request = "We need a contact form and a gallery. Pages: home and about."
        findings = {item["key"]: item for item in analyze_request(request)["findings"]}
        self.assertEqual(findings["pages"]["value"], "home, about")
        self.assertEqual(findings["features"]["value"], "contact form, gallery")

    def test_excluded_features_keep_their_scope_clear(self):
        result = analyze_request("We do not need a gallery.")
        features = next(item for item in result["findings"] if item["key"] == "features")
        self.assertEqual(features["value"], "gallery (not needed)")

    def test_empty_and_over_limit_requests_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "Paste a client request"):
            analyze_request("   ")
        with self.assertRaisesRegex(ValueError, "characters"):
            analyze_request("a" * (MAX_REQUEST_LENGTH + 1))


if __name__ == "__main__":
    unittest.main()
