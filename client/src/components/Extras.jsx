// Tiện ích dùng chung: đọc phát âm bằng giọng nói + link GeoGebra
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Web Speech API của trình duyệt (không cần server). Bỏ phần trong ngoặc: "Simplify (or Reduce)" -> "Simplify"
export const speak = (text) => {
  const clean = String(text).replace(/\$/g, '').replace(/\(.*?\)/g, '').trim();
  if (!canSpeak || !clean) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'en-US'; u.rate = 0.85;
  window.speechSynthesis.speak(u);
};

export const SpeakButton = ({ text, size = 'w-10 h-10' }) => canSpeak && (
  <button onClick={(e) => { e.stopPropagation(); speak(text); }} aria-label="Nghe phát âm" title="Nghe phát âm"
    className={`shrink-0 ${size} rounded-full bg-leather text-gold text-lg hover:scale-110 transition`}>🔊</button>
);

// Link GeoGebra: dùng link riêng của thuật ngữ (cột geogebra_url) nếu có, không thì mở trang tìm kiếm GeoGebra theo tên.
export const geogebraUrl = (t) =>
  t.geogebra_url || `https://www.geogebra.org/search/${encodeURIComponent(String(t.english_term).replace(/\$/g, '').replace(/\(.*?\)/g, '').trim())}`;

// Chỉ hiện cho thuật ngữ thuộc danh mục Geometry
export const GeoGebraLink = ({ term }) => term.category === 'Geometry' && (
  <a href={geogebraUrl(term)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
    className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-800 text-white text-sm hover:bg-emerald-700">
    📐 Xem trên GeoGebra
  </a>
);
