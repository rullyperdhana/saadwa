"""Klien backend Python untuk SAAD lokal atau HTTPS. Tidak mengirim saat diimpor."""
import http.client
import json
import os
import uuid


def _request(path, payload=None):
    headers = {"Content-Type": "application/json"}
    if os.getenv("SAAD_HTTPS") == "1":
        conn = http.client.HTTPSConnection("wa.appsaad.site", timeout=8)
    else:
        port = int(os.getenv("SAAD_LOCAL_PORT", "5053"))
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=8)
        headers["Host"] = "127.0.0.1:5053"
    if path != "/healthz":
        headers["Authorization"] = "Bearer " + os.environ["SAAD_API_KEY"]
    try:
        conn.request("POST" if payload else "GET", path,
                     json.dumps(payload) if payload else None, headers)
        response = conn.getresponse()
        data = json.loads(response.read())
        if response.status not in (200, 202):
            raise RuntimeError(f"SAAD HTTP {response.status}: {data.get('error')}")
        return data
    finally:
        conn.close()


def health():
    """Periksa layanan tanpa mengirim kunci atau pesan."""
    return _request("/healthz")


def devices():
    """Periksa kunci dan perangkat yang diizinkan tanpa mengirim pesan."""
    return _request("/api/v1/devices")["devices"]


def enqueue(device, phone, message, event_id):
    """Gunakan UUID tetap untuk satu pemberitahuan, termasuk saat mencoba ulang."""
    return _request("/api/v1/messages", {"device": int(device), "to": phone, "message": message,
                         "key": str(uuid.UUID(str(event_id)))})


def status(job_id):
    return _request("/api/v1/messages/" + str(int(job_id)))
