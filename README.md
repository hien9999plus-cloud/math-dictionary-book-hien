# Math Dictionary Book

Từ điển thuật ngữ Toán học Anh – Việt dạng sách điện tử có hiệu ứng lật trang.
React + TailwindCSS + react-pageflip | Node.js + Express | MySQL.

## 1. Sơ đồ thư mục

```
math-dictionary-book/
├── README.md
├── database/
│   └── schema.sql                  # tạo DB: categories, terms, import_logs
├── standalone/
│   └── math-dictionary-book.html   # bản 1 file chạy thẳng (không cần server), dùng để đăng thành link
├── ui-mockup/
│   └── index.html                  # giao diện mẫu, mở thẳng bằng trình duyệt
├── server/                         # Backend Node + Express
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── index.js                # khởi động server, gắn route
│       ├── db.js                   # kết nối MySQL (mysql2 pool)
│       ├── middleware/admin.js     # kiểm tra khóa admin
│       ├── routes/
│       │   ├── terms.js            # GET /api/terms, /categories, /letters (công khai)
│       │   └── admin.js            # upload file, thêm / sửa / xóa (cần khóa admin)
│       └── utils/
│           ├── parser.js           # đọc .docx/.xlsx/.csv/.json, tự nhận cột, bỏ dòng tiêu đề mục
│           ├── docx.js             # đọc bảng trong file Word: giữ công thức + lấy ảnh trong ô
│           ├── omml.js             # đổi công thức Word (OMML) sang LaTeX
│           ├── media.js            # lưu ảnh lấy từ file upload vào server/uploads
│           ├── xlsxImages.js       # ảnh nằm trong ô Excel -> gắn đúng ô
│           ├── geogebra.js         # tự tạo link GeoGebra cho thuật ngữ Geometry
│           ├── imageConvert.js     # đổi ảnh .emf/.wmf sang .png (LibreOffice / Inkscape / ImageMagick)
│           ├── pngTrim.js          # cắt lề trắng quanh ảnh
│           ├── xml.js              # bộ đọc XML nhỏ, không cần thư viện
│           └── category.js         # danh mục theo TÊN FILE (chương 1-3 -> Geometry), đoán theo từ khóa khi cần
├── server/uploads/                 # ảnh lấy ra từ file Word (tự tạo khi upload)
└── client/                         # Frontend React (Vite)
    ├── package.json, vite.config.js, tailwind.config.js, postcss.config.js, index.html
    └── src/
        ├── main.jsx, index.css     # nền bàn gỗ, giấy sách, giấy nhớ
        ├── App.jsx                 # thanh tìm kiếm, bộ lọc, bookmark (localStorage)
        ├── api.js                  # gọi API
        └── components/
            ├── Cover.jsx           # bìa sách + nút "Open Dictionary"
            ├── Book.jsx            # react-pageflip, trang trái/phải, thanh A-Z, giấy nhớ
            ├── Flashcards.jsx      # thẻ ôn tập lật 3D: Anh-Việt / Việt-Anh, Xáo trộn / Trước / Sau
            ├── Quiz.jsx            # trắc nghiệm + thống kê (hoàn thành, điểm, điểm TB, từ cần ôn)
            ├── Extras.jsx          # đọc phát âm (Web Speech) + link GeoGebra dùng chung
            ├── MathText.jsx        # hiển thị công thức $...$ bằng KaTeX
            └── Admin.jsx           # upload, thêm, sửa, xóa
```

## 2. Cấu trúc database

```
categories (1) ───< terms (N)              import_logs
 id PK                id PK                 id PK
 name UNIQUE          english_term          file_name
                      vietnamese_meaning    mode (merge | replace)
                      ipa                   inserted
                      category_id FK        created_at
                      definition_en
                      definition_vi
                      example
                      geogebra_url (tùy chọn)
                      first_letter (cột sinh tự động, dùng cho thanh A-Z)
                      UNIQUE (english_term, category_id)
```

11 danh mục (bảng `categories`, nạp sẵn trong schema.sql): Algebra, Calculus, Trigonometry, Probability, Statistics,
Number Theory, Discrete Mathematics, Mathematical Logic, Linear Algebra, Mathematical Proofs, Geometry.
**Nếu đã tạo database từ bản trước** (bảng cũ còn cột `chapter`): chạy `DROP TABLE terms;` trong MySQL, chạy lại `database/schema.sql`, rồi upload lại các file (dữ liệu luôn đến từ file nên không mất gì).

## 3. Cách chạy

1. MySQL: `mysql -u root -p < database/schema.sql`
2. Backend: `cd server && cp .env.example .env` (sửa mật khẩu DB và ADMIN_KEY) → `npm install` → `npm run dev`
3. Frontend: `cd client && npm install && npm run dev` → mở http://localhost:5173
4. Mở **Admin**, nhập khóa admin, chọn một hoặc nhiều file `.docx` / `.xlsx` / `.csv` / `.json` (vd. 3 file chương 1-2-3) rồi upload. Sách tự cập nhật.

## Trải nghiệm đọc sách
- Nội dung trang trái và phải nằm giữa trang (cả ngang lẫn dọc); nội dung quá dài thì cuộn trong trang.
- Số trang luôn nằm sát đáy mỗi trang, căn giữa. Bìa sau để trống (không có chữ).
- Nút 🔊 cạnh mỗi English term đọc to thuật ngữ bằng giọng Anh-Mỹ (Web Speech API của trình duyệt, không cần cài thêm; cần Chrome/Edge/Safari).

## Flashcard, Trắc nghiệm, GeoGebra
- **Flashcard**: mặt trước English term + IPA + nút 🔊; mặt sau nghĩa, định nghĩa VN + EN và ví dụ. Nút Xáo trộn / Trước / Sau; chế độ Anh-Việt hoặc Việt-Anh (mặt trước là tiếng Việt). Lọc theo danh mục.
- **Trắc nghiệm**: mỗi lượt 10 câu, xen kẽ "chọn nghĩa Việt của thuật ngữ" và "chọn thuật ngữ theo định nghĩa", có giải thích sau mỗi câu. Bảng thống kê: tỉ lệ hoàn thành (số từ đã từng trả lời đúng / tổng số từ), điểm gần nhất, điểm trung bình (quy về thang 10), danh sách từ cần ôn (từ sai, biến mất khi trả lời đúng lần sau) và nút "Luyện các từ sai". Kết quả lưu ở trình duyệt (localStorage).
- **GeoGebra**: thuật ngữ thuộc Geometry có nút "Xem trên GeoGebra" (trang sách, flashcard, trắc nghiệm). Mặc định mở trang tìm kiếm GeoGebra theo tên thuật ngữ; muốn trỏ tới một hình cụ thể, điền link vào cột `geogebra_url` (file upload hoặc ô GeoGebra trong Admin).

## Đối chiếu với yêu cầu đồ án
| Yêu cầu | Nằm ở đâu |
|---|---|
| Dữ liệu không hardcode, lấy từ file upload (Word, Excel, CSV, JSON) | `server/src/utils/parser.js` + trang Admin |
| Sách lật trang, bìa, nền bàn gỗ, nội dung giữa trang, số trang ở đáy, không chữ "Hết" | `client/src/components/Book.jsx`, `Cover.jsx` |
| Tìm kiếm Anh/Việt, nhảy A–Z, bookmark giấy nhớ, đọc phát âm | `App.jsx`, `Book.jsx`, `Extras.jsx` |
| 11 danh mục; danh mục theo tên file (chương 1-2-3 -> Geometry) | `database/schema.sql`, `server/src/utils/category.js` |
| Admin: upload, thêm, sửa, xóa, **gộp hoặc thay thế toàn bộ** | `Admin.jsx`, `server/src/routes/admin.js` |
| Flashcard (Xáo trộn / Trước / Sau, Anh-Việt / Việt-Anh) | `Flashcards.jsx` |
| Trắc nghiệm (hoàn thành, điểm, điểm TB, từ cần ôn) | `Quiz.jsx` |
| Link GeoGebra tự gắn cho thuật ngữ Geometry (upload, thêm tay, sửa) | `geogebra.js`, `admin.js`, `Admin.jsx` |
| Upload mọi định dạng: ảnh, công thức Word, LaTeX | `docx.js`, `omml.js`, `xlsxImages.js`, `MathText.jsx` |

Hai cách chạy: (1) **bản đầy đủ** React + Express + MySQL như hướng dẫn bên dưới; (2) **bản 1 file** `standalone/math-dictionary-book.html`, mở thẳng bằng trình duyệt hoặc đăng lên bất kỳ nơi nào lưu được file HTML, dữ liệu nằm sẵn trong file.

## Công thức và ảnh trong file Word
Khi upload `.docx`, hệ thống giữ lại cả 3 dạng nội dung toán học:
0. **Công thức LaTeX viết sẵn** (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`) hiển thị trực tiếp; công thức viết trần như `\frac{1}{2}x` trong ô ngắn được tự bọc.
1. **Công thức Word (Equation)** -> đổi sang LaTeX, hiển thị bằng KaTeX (phân số, mũ, chỉ số dưới, căn, mũi tên vectơ, ma trận...).
2. **Link `mathjax-viewer`** (đoạn LaTeX nằm ẩn trong file) -> đọc ra LaTeX.
3. **Ảnh** dán trong ô (ảnh công thức, hình vẽ) -> lưu vào `server/uploads/`, hiển thị đúng chỗ trong định nghĩa/ví dụ.
Ảnh `.emf/.wmf` (hay gặp khi dán công thức MathType) được tự đổi sang PNG và cắt lề trắng, **với điều kiện máy chạy backend có cài LibreOffice** (miễn phí, libreoffice.org; hoặc Inkscape / ImageMagick). Không có công cụ nào thì ảnh đó bị bỏ qua và Admin hiện cảnh báo sau khi upload. Ảnh nằm trong ô file Excel (.xlsx) cũng được lấy và gắn đúng ô.
Khi sửa thuật ngữ trong Admin, ảnh hiện ở dạng `[[img:/uploads/...]]` — giữ nguyên dấu này để ảnh còn hiển thị.

## 4. Quy tắc nhận cột khi upload

Hệ thống đoán trường từ tên cột (không phân biệt hoa/thường, bỏ số thứ tự `(1)` ở đầu, chấp nhận tiếng Anh/Việt), ví dụ:
English Term (`English term`, `Term (EN)`) · IPA · Vietnamese Term (`Vietnamese translation`, `Thuật ngữ (VI)`) ·
Definition (`Definition in English`, `Definition (EN)`) · Vietnamese Definition (`Định nghĩa tiếng Việt`, `Định nghĩa (VI)`) ·
Example (`Example / Ví dụ`, `Ví dụ`) · Category · Chapter.
Trong file Word/Excel có nhiều bảng hoặc nhiều dòng tiêu đề lặp (Bài 1, Bài 2…), mọi bảng đều được đọc và dòng tiêu đề mục bị bỏ qua.
Cột cuối (tùy chọn): `GeoGebra` (link).

**Danh mục lấy theo tên file** (ưu tiên từ trên xuống):
1. Admin chọn danh mục ở ô chọn cạnh nút Upload (ép cho cả đợt upload).
2. Tên file có "chương/chuong + số" (vd. `Thuật_ngữ_chương_2.docx`, `Thuat_ngu_Chuong_3.docx`) → **Geometry**.
3. Tên file chứa tên danh mục (vd. `Thuật ngữ môn Algebra.docx` → Algebra, `Linear Algebra terms.xlsx` → Linear Algebra; có thêm tên tiếng Việt như Xác suất, Giải tích, Hình học…).
4. Cột Category trong file, nếu có.
5. Không có gì ở trên: đoán theo từ khóa trong `category.js`.

Thuật ngữ trùng tên trong cùng danh mục (ví dụ "Plane" xuất hiện ở nhiều chương) được gộp thành một; bản upload sau ghi đè bản trước.
