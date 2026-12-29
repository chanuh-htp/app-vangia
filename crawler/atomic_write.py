"""Dùng trong tool crawl của bạn: ghi file tạm rồi đổi tên, web không bao giờ đọc phải file dở dang."""
import json, os


def save_json(data, path="nguon_nha_all.json"):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp, path)
