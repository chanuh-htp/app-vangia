#!/usr/bin/env python3
"""
Cho n8n gọi tool crawl qua HTTP. Chạy trên máy đang có tool (không cần cài thêm thư viện).

  POST /run     bắt đầu crawl (trả về ngay)
  GET  /status  xem trạng thái: idle | running | success | failed

Biến môi trường:
  RUNNER_TOKEN  bắt buộc, từ 24 ký tự
  CRAWL_CMD     lệnh chạy tool, ví dụ: "python main.py"
  CRAWL_DIR     thư mục của tool
  OUTPUT_FILE   mặc định <CRAWL_DIR>/nguon_nha_all.json
  AFTER_CMD     lệnh đẩy dữ liệu lên database sau khi crawl, ví dụ: "npm run sync"
  WEB_DIR       thư mục mã nguồn web (nơi chạy AFTER_CMD)
  RUNNER_HOST   mặc định 127.0.0.1 (đặt 0.0.0.0 nếu n8n chạy trong Docker/máy khác)
"""
import hmac, json, os, shlex, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TOKEN = os.environ.get("RUNNER_TOKEN", "")
CMD = shlex.split(os.environ.get("CRAWL_CMD", "python main.py"))
DIR = os.path.abspath(os.environ.get("CRAWL_DIR", "."))
OUTPUT = os.environ.get("OUTPUT_FILE", os.path.join(DIR, "nguon_nha_all.json"))
AFTER = shlex.split(os.environ.get("AFTER_CMD", ""))
if AFTER and os.name == "nt" and AFTER[0] in ("npm", "npx"):
    AFTER[0] += ".cmd"  # Windows
WEB_DIR = os.path.abspath(os.environ.get("WEB_DIR", "."))
TIMEOUT = int(os.environ.get("CRAWL_TIMEOUT", "14400"))

lock = threading.Lock()
state = {"status": "idle", "startedAt": None, "finishedAt": None, "message": ""}


def crawl():
    started = time.time()
    try:
        with open(os.path.join(DIR, "crawl.log"), "w") as log:
            code = subprocess.run(CMD, cwd=DIR, stdout=log, stderr=subprocess.STDOUT, timeout=TIMEOUT).returncode
        if code != 0:
            raise RuntimeError(f"Tool thoát với mã {code}, xem crawl.log")
        if os.path.getmtime(OUTPUT) < started - 1:
            raise RuntimeError("File JSON không được cập nhật")
        with open(OUTPUT, encoding="utf-8") as f:
            data = json.load(f)
        if not isinstance(data, list) or not data:
            raise RuntimeError("File JSON rỗng hoặc sai cấu trúc")
        if AFTER:
            with open(os.path.join(DIR, "sync.log"), "w") as log:
                code = subprocess.run(AFTER, cwd=WEB_DIR, stdout=log, stderr=subprocess.STDOUT, timeout=TIMEOUT).returncode
            if code != 0:
                raise RuntimeError(f"Đồng bộ database lỗi hoặc bị cảnh báo (mã {code}), xem sync.log")
        state.update(status="success", message=f"{len(data)} tin")
    except Exception as e:
        state.update(status="failed", message=str(e))
    finally:
        state["finishedAt"] = time.strftime("%Y-%m-%dT%H:%M:%S%z")
        lock.release()


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, body):
        data = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def authorized(self):
        got = self.headers.get("Authorization", "").encode()
        if hmac.compare_digest(got, f"Bearer {TOKEN}".encode()):
            return True
        self.reply(401, {"message": "Sai token"})
        return False

    def do_GET(self):
        if self.authorized():
            self.reply(200, state) if self.path == "/status" else self.reply(404, {})

    def do_POST(self):
        if not self.authorized():
            return
        if self.path != "/run":
            return self.reply(404, {})
        if not lock.acquire(blocking=False):
            return self.reply(200, state)  # đang chạy rồi, không chạy chồng
        state.update(status="running", startedAt=time.strftime("%Y-%m-%dT%H:%M:%S%z"), finishedAt=None, message="")
        threading.Thread(target=crawl, daemon=True).start()
        self.reply(202, state)


if __name__ == "__main__":
    if len(TOKEN) < 24:
        raise SystemExit("Đặt RUNNER_TOKEN dài ít nhất 24 ký tự")
    address = (os.environ.get("RUNNER_HOST", "127.0.0.1"), int(os.environ.get("RUNNER_PORT", "8765")))
    print("Runner nghe tại %s:%s, lệnh: %s" % (*address, CMD))
    ThreadingHTTPServer(address, Handler).serve_forever()
