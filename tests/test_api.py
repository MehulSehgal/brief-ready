import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from api.analyze import handler as VercelAnalyzeHandler
from server import BriefReadyHandler


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), BriefReadyHandler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base_url = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.thread.join()
        self.server.server_close()

    def request(self, path, method="GET", payload=None):
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        request = Request(
            self.base_url + path,
            data=data,
            method=method,
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlopen(request) as response:
                return response.status, response.headers, response.read()
        except HTTPError as response:
            return response.code, response.headers, response.read()

    def test_analyze_endpoint_returns_evidence_backed_brief(self):
        status, headers, body = self.request(
            "/api/analyze",
            "POST",
            {"request": "We need a gallery. I will send the photos."},
        )
        result = json.loads(body)
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-store")
        self.assertEqual(result["original_request"], "We need a gallery. I will send the photos.")
        self.assertTrue(all("evidence" in finding for finding in result["findings"]))

    def test_invalid_request_shape_returns_a_client_error(self):
        status, _, body = self.request("/api/analyze", "POST", {"request": 42})
        self.assertEqual(status, 400)
        self.assertIn("string field", json.loads(body)["error"])

    def test_homepage_is_served_by_the_same_server(self):
        status, headers, body = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn("text/html", headers["Content-Type"])
        self.assertIn(b"BriefReady", body)

    def test_vercel_function_handles_the_analysis_route(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), VercelAnalyzeHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        request = Request(
            f"http://127.0.0.1:{server.server_port}/api/analyze",
            data=json.dumps({"request": "We need a gallery."}).encode("utf-8"),
            method="POST",
            headers={"Content-Type": "application/json"},
        )
        try:
            with urlopen(request) as response:
                result = json.loads(response.read())
                self.assertEqual(response.status, 200)
                self.assertEqual(result["original_request"], "We need a gallery.")
        finally:
            server.shutdown()
            thread.join()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
