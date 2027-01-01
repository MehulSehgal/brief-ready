import json
from http.server import BaseHTTPRequestHandler
from typing import Any
from urllib.parse import urlsplit

from analyzer import MAX_BODY_LENGTH, MAX_REQUEST_LENGTH, analyze_request


class handler(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        if urlsplit(self.path).path != "/api/analyze":
            self.send_json(404, {"error": "Not found."})
            return

        try:
            content_length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json(400, {"error": "Invalid request length."})
            return
        if content_length <= 0 or content_length > MAX_BODY_LENGTH:
            status = 413 if content_length > MAX_BODY_LENGTH else 400
            self.send_json(status, {"error": "Request body is empty or too large."})
            return

        try:
            payload = json.loads(self.rfile.read(content_length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json(400, {"error": "Send a valid JSON request."})
            return
        if not isinstance(payload, dict) or not isinstance(payload.get("request"), str):
            self.send_json(400, {"error": 'Include a string field named "request".'})
            return

        request_text = payload["request"]
        try:
            result = analyze_request(request_text)
        except ValueError as error:
            status = 413 if len(request_text) > MAX_REQUEST_LENGTH else 400
            self.send_json(status, {"error": str(error)})
            return
        self.send_json(200, result)

    def send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self'; style-src 'self'; "
            "connect-src 'self'; img-src 'self' data:",
        )
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)
