"""Klien lokal untuk backend Python. Tidak mengirim saat diimpor."""
import http.client
import json
import os
import uuid


def _request(path, payload=None):
    conn = http.client.HTTPConnection("127.0.0.1", 5053, timeout=8)
    headers = {"Authorization": "Bearer " + os.environ["SAAD_API_KEY"],
               "Content-Type": "application/json"}
    try:
        conn.request("POST" if payload else "GET", "/api/v1/messages" + path,
                     json.dumps(payload) if payload else None, headers)
        response = conn.getresponse()
        data = json.loads(response.read())
        if response.status not in (200, 202):
            raise RuntimeError(f"SAAD HTTP {response.status}: {data.get('error')}")
        return data
    finally:
        conn.close()


def enqueue(device, phone, message, event_id):
    """Gunakan UUID tetap untuk satu pemberitahuan, termasuk saat mencoba ulang."""
    return _request("", {"device": int(device), "to": phone, "message": message,
                         "key": str(uuid.UUID(str(event_id)))})


def status(job_id):
    return _request("/" + str(int(job_id)))
