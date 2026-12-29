# Web app nguồn nhà trên Vercel: cài đặt, triển khai, tự động hoá

## 1. Tổng quan

```
MÁY CỦA BẠN (hoặc VPS)                              TRÊN MẠNG
[n8n] → [runner.py] → [tool crawl4ai] → nguon_nha_all.json
                                            │ npm run sync
                                            ▼
                                  [Neon PostgreSQL, Singapore] ← [Next.js trên Vercel] ← điện thoại, máy tính
```

Vercel không đọc được file trên máy bạn, không chạy chương trình theo dõi file liên tục, và giới hạn dung lượng gửi lên mỗi lần (mặc định 4,5 MB, file của bạn 24 MB). Vì vậy **máy chạy tool sẽ đẩy dữ liệu thẳng vào database**, còn Vercel chỉ hiển thị.

| Phần | Chọn | Phiên bản |
|---|---|---|
| Runtime | Node.js | 22 hoặc 24 |
| Web | Next.js + React | 16.5.3 + 19.3.1 |
| Ngôn ngữ, giao diện | TypeScript, Tailwind CSS | 5.9.3, 4.3.5 |
| Database | Neon PostgreSQL (qua Vercel Marketplace) | 17 |
| ORM | Drizzle ORM + pg | 0.45.4 + 8.23.1 |
| Đăng nhập | jose + bcryptjs | 6.3.1 + 3.0.3 |
| Tự động | n8n (tự cài) | 2.50.21 |

### Chi phí cần biết trước

- **Vercel:** gói Hobby miễn phí dành cho mục đích cá nhân, phi thương mại. Web nội bộ cho công ty môi giới là dùng thương mại, nên cần gói **Pro**, 20 USD mỗi người triển khai mỗi tháng ([bảng gói](https://vercel.com/docs/plans/hobby)). 10 người dùng web không tính phí theo người vì họ đăng nhập bằng tài khoản của app. Kiểm tra lại [điều khoản](https://vercel.com/terms) trước khi quyết định.
- **Neon:** gói Free có 1 GB lưu trữ và 100 CU-giờ mỗi tháng cho một project. Dữ liệu hiện tại chiếm khoảng 54 MB. Nếu nhiều người mở web cả ngày thì theo dõi CU-giờ.

## 2. Dữ liệu của bạn (đã phân tích file gửi kèm)

- 8.407 tin, `id` không trùng nên dùng làm khoá chính. `contract_code` bị trùng.
- `province`, `ward` là mã số. App đổi sang tên bằng `src/data/geo.json` (khớp 100% mã trong file).
- `front_m`, `floor`, `price_before_billion`, `attributes` đang rỗng toàn bộ. App vẫn hiển thị khi tool có dữ liệu.
- Loại nhà, số tầng, chiều ngang được **suy ra từ tiêu đề** (khoảng 93% tin theo đúng mẫu). Có thể sai ở vài tin, hãy đối chiếu mô tả. Cách tốt hơn: cho tool crawl điền `floor`, `front_m`; app ưu tiên 2 trường này.
- Có giá trị bất thường (ví dụ giá hàng tỷ tỷ đồng, diện tích 1 m²). App giữ nguyên như nguồn. Nên lọc ở tool.
- Dữ liệu không phân biệt bán hay cho thuê, nên menu chia theo loại nhà thay vì "Nhà bán / Nhà cho thuê" như web mẫu.

## 3. Tạo database và cài trên máy bạn

1. Cài Node.js 24 LTS từ https://nodejs.org. Đăng ký tài khoản tại https://vercel.com.
2. Giải nén `nha-web-vercel.zip`, mở terminal trong thư mục `nha-web-vercel`, chạy:
   ```bash
   npm ci
   cp .env.example .env          # Windows: copy .env.example .env
   ```
3. Tạo project và đẩy lần đầu (lần này web chưa chạy được vì chưa có database, bình thường):
   ```bash
   npx vercel@latest login
   npx vercel@latest
   ```
   Chọn: Set up and deploy = **Y**, Link to existing project = **N**, đặt tên, thư mục code = `./`.
4. Trên Vercel: mở project → **Storage** → **Create Database** → **Neon** → vùng **Singapore** → Connect vào project (chọn cả Production). Vercel tự thêm `DATABASE_URL` và `DATABASE_URL_UNPOOLED` cho web.
5. Chép hai chuỗi đó vào file `.env` trên máy. Đổi `sslmode=require` thành `sslmode=verify-full`.
6. Trong `.env`, đặt `DATA_FILE` trỏ tới file của tool, ví dụ `DATA_FILE="C:/tool-crawl/nguon_nha_all.json"` (hoặc chép file vào `data/`).
7. Tạo bảng, nạp dữ liệu, tạo tài khoản:
   ```bash
   npm run db:migrate
   npm run sync              # lần đầu nạp toàn bộ, chờ thấy "Đồng bộ thành công"
   npm run users -- init     # in ra 10 tài khoản, hãy lưu lại
   ```

## 4. Deploy lên Vercel

1. Vercel → project → **Settings** → **Environment Variables**, thêm cho **Production**:

   | Tên | Giá trị |
   |---|---|
   | `SESSION_SECRET` | chuỗi ngẫu nhiên: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
   | `SITE_NAME`, `SITE_SLOGAN` | tên và khẩu hiệu |
   | `SITE_HOTLINE`, `SITE_EMAIL`, `SITE_ADDRESS` | thông tin liên hệ (có hotline mới hiện nút Gọi / Zalo) |

   Không thêm `COOKIE_SECURE` trên Vercel (mặc định đã bật HTTPS).
2. Deploy bản chính:
   ```bash
   npx vercel@latest --prod
   ```
3. Mở địa chỉ `https://ten-project.vercel.app`, đăng nhập bằng `user01`.
4. Tên miền riêng: **Settings → Domains** → thêm tên miền và tạo bản ghi DNS theo chỉ dẫn.

`vercel.json` đã đặt function chạy tại Singapore (`sin1`), cùng vùng với database. `.vercelignore` chặn việc tải lên `.env`, mật khẩu và file dữ liệu.

**Muốn mỗi lần sửa code tự deploy:** tạo repo GitHub **private**, đẩy code lên, rồi vào project → Settings → Git → Connect. `.gitignore` đã loại `.env` và dữ liệu.

**Sửa biến môi trường** thì phải deploy lại mới có tác dụng.

## 5. Dữ liệu tự cập nhật

Cập nhật dữ liệu **không cần deploy lại**. Chọn một trong ba cách:

- **A. Theo dõi file:** để `npm run watch:data` chạy trên máy có tool. File đổi là tự đẩy lên.
- **B. Sau mỗi lần crawl:** chạy `npm run sync` (cron hoặc Task Scheduler).
- **C. n8n** (mục 7). Khi dùng cách này thì không chạy cách A.

Quy tắc đồng bộ: tin mới được thêm, tin đổi được cập nhật, tin mất khỏi file được ẩn. Nếu hơn 30% tin biến mất (thường do crawl lỗi), tin cũ **không bị ẩn** và lệnh trả cảnh báo. Đúng là muốn ẩn thì chạy `npm run sync -- --force`. Trang đang mở tự nạp dữ liệu mới trong khoảng 1 phút.

Trong tool crawl, nên ghi file bằng `crawler/atomic_write.py` (ghi file tạm rồi đổi tên) để không đọc phải file dở dang.

## 6. Quản lý 10 tài khoản

Chạy trên máy bạn, trong thư mục mã nguồn (tài khoản được ghi thẳng vào database Neon):

| Việc | Lệnh |
|---|---|
| Tạo user01 đến user10 | `npm run users -- init` |
| Xem danh sách | `npm run users -- list` |
| Cấp lại mật khẩu | `npm run users -- reset user03` |
| Khoá / mở | `npm run users -- disable user03` / `enable user03` |
| Thêm người | `npm run users -- add ten` |

Mỗi người một tài khoản. Sai 5 lần thì khoá 15 phút. Phiên đăng nhập giữ 7 ngày. Khoá hoặc đổi mật khẩu sẽ đăng xuất ngay.

## 7. Tự động hoá với n8n

n8n gọi `crawler/runner.py` trên máy có tool. Runner chạy tool, kiểm tra file, rồi chạy `npm run sync`.

Workflow: **Lịch 6 giờ → POST /run → chờ 2 phút → GET /status → còn chạy thì chờ tiếp → thành công hoặc báo lỗi.**

### 7.1 Chạy runner

Trước hết hãy chạy tool và `npm run sync` bằng tay thành công.

```bash
# Linux (n8n cùng máy, chạy bằng Docker)
export RUNNER_TOKEN="chuỗi ngẫu nhiên, từ 24 ký tự, giống trong .env"
export CRAWL_CMD="/home/ban/tool-crawl/.venv/bin/python main.py"   # đổi theo tool của bạn
export CRAWL_DIR="/home/ban/tool-crawl"
export AFTER_CMD="npm run sync"
export WEB_DIR="/home/ban/nha-web-vercel"
export RUNNER_HOST="172.17.0.1"
python3 crawler/runner.py
```

- macOS / Windows (Docker Desktop): bỏ `RUNNER_HOST`.
- Windows PowerShell: dùng `$env:RUNNER_TOKEN="..."`, đường dẫn viết bằng dấu `/`.
- `DATA_FILE` trong `.env` phải trỏ đúng file trong `CRAWL_DIR`.
- Linux có ufw: `sudo ufw allow from 172.16.0.0/12 to any port 8765`. Không mở cổng này ra internet.
- Muốn tự chạy khi khởi động: dùng systemd (Linux) hoặc Task Scheduler (Windows).

### 7.2 Chạy n8n (cần Docker)

```bash
cd n8n
docker compose --env-file ../.env up -d
```

Mở http://localhost:5678, tạo tài khoản chủ. Trên VPS thì mở đường hầm: `ssh -L 5678:127.0.0.1:5678 user@IP`.

n8n Cloud không gọi được runner trên máy bạn nếu không mở đường hầm ra internet, nên mình dùng n8n tự cài.

### 7.3 Nhập workflow

1. Tạo workflow mới → `⋯` → **Import from file** → `n8n/workflow.json`.
2. Chạy thử ở node **Chạy thử bằng tay**, các node phải xanh.
3. Chỉnh giờ ở node **Lịch chạy**, rồi bấm **Publish**.

### 7.4 Báo lỗi qua Telegram

1. Nhắn `@BotFather` lệnh `/newbot` để lấy token. Nhắn cho bot một tin, rồi mở `https://api.telegram.org/bot<TOKEN>/getUpdates` để lấy `chat.id`.
2. Tạo workflow thứ hai: **Error Trigger → Telegram (Send Message)**, nội dung: `Lỗi: {{ $json.execution.error.message }}`. Publish.
3. Ở workflow crawl: `⋯ → Settings → Error workflow` → chọn workflow vừa tạo.

Chi tiết lỗi nằm ở `crawl.log` và `sync.log` trong thư mục tool.

## 8. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| Web báo lỗi 500 | Vercel → Logs. Thường thiếu `SESSION_SECRET` hoặc chưa connect database |
| Web trống | Chưa chạy `npm run sync`, hoặc `.env` trỏ database khác với web |
| Lỗi `relation ... does not exist` | Chưa chạy `npm run db:migrate` |
| Đổi biến môi trường không tác dụng | Deploy lại: `npx vercel@latest --prod` |
| Đăng nhập trên máy bị quay lại login | Đặt `COOKIE_SECURE="false"` trong `.env` khi chạy bằng `http://localhost` |
| Ảnh không hiện | Ảnh lấy trực tiếp từ `cdn.nguonnhasodo.vn`; nguồn chặn hoặc xoá thì mất |

Chạy thử web trên máy: điền `SESSION_SECRET` trong `.env` rồi `npm run dev`.

## 9. Sao lưu

Neon Free chỉ cho khôi phục trong 6 giờ gần nhất. Dữ liệu tin đăng nạp lại được từ file JSON; thứ cần giữ là file JSON và danh sách tài khoản.

## 10. Lưu ý khi dùng

Dữ liệu có số điện thoại, hoa hồng và nội dung lấy từ trang nguồn. Hãy giữ web ở chế độ nội bộ, và kiểm tra điều khoản của trang nguồn về việc thu thập và dùng lại dữ liệu, hình ảnh.
