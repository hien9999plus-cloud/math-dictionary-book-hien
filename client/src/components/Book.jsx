import { forwardRef, useMemo, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import MathText from './MathText.jsx';
import { SpeakButton, GeoGebraLink } from './Extras.jsx';

const CATEGORY_COLOR = {
  Algebra: 'bg-amber-700', Calculus: 'bg-sky-800', Trigonometry: 'bg-cyan-800', Probability: 'bg-rose-800', Statistics: 'bg-purple-800',
  'Number Theory': 'bg-orange-800', 'Discrete Mathematics': 'bg-indigo-800', 'Mathematical Logic': 'bg-slate-700',
  'Linear Algebra': 'bg-teal-800', 'Mathematical Proofs': 'bg-stone-700', Geometry: 'bg-emerald-800',
};

// react-pageflip yêu cầu mỗi trang là forwardRef. Lưu ý: thư viện tự ép "display: block" lên phần tử gốc của trang,
// nên mọi bố cục flex phải nằm ở lớp div BÊN TRONG (h-full), không đặt trên phần tử gốc.
const CoverPage = forwardRef((_, ref) => (
  <div ref={ref} data-density="hard" className="cover-leather h-full">
    <div className="h-full flex flex-col items-center justify-center text-gold text-center p-6">
      <div className="text-4xl">∑ ∫ π</div><h2 className="font-serif text-2xl font-extrabold mt-3">Math Dictionary</h2>
    </div>
  </div>
));

const BackPage = forwardRef((_, ref) => (
  <div ref={ref} data-density="hard" className="cover-leather h-full" />
));

// Khung trang: nội dung nằm giữa (cả ngang lẫn dọc), số trang luôn ở đáy và căn giữa.
// "my-auto" giúp nội dung ngắn thì ở giữa, nội dung dài thì cuộn từ đầu (không bị cắt mất phần trên).
const PageBody = ({ children, no }) => (
  <>
    <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
      <div className="my-auto w-full flex flex-col items-center text-center gap-4 py-2">{children}</div>
    </div>
    <p className="shrink-0 pt-2 text-center text-xs text-ink/50">{no}</p>
  </>
);

const LeftPage = forwardRef(({ term, no }, ref) => (
  <div ref={ref} className="paper h-full">
    <div className="h-full p-6 flex flex-col">
      <PageBody no={no}>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold leading-tight break-words"><MathText text={term.english_term} /></h2>
          <SpeakButton text={term.english_term} />
        </div>
        <p className="text-lg italic text-ink/70">{term.ipa ? (term.ipa.includes('/') ? term.ipa : `/${term.ipa}/`) : '/ — /'}</p>
        <div className="border-t border-ink/30 pt-3 w-full">
          <p className="text-xs uppercase tracking-widest text-ink/50">Nghĩa tiếng Việt</p>
          <p className="text-2xl font-semibold text-leather"><MathText text={term.vietnamese_meaning} /></p>
        </div>
      </PageBody>
    </div>
  </div>
));

const RightPage = forwardRef(({ term, no, marked, onToggle }, ref) => (
  <div ref={ref} className="paper is-right h-full">
    <div className="h-full p-6 flex flex-col relative">
      <button onClick={onToggle} aria-label="Bookmark" title="Đánh dấu"
        className={`ribbon absolute top-0 right-0 w-8 h-14 ${marked ? 'bg-red-700' : 'bg-ink/20 hover:bg-red-400'}`} />
      <PageBody no={no}>
        <span className={`text-xs text-white px-3 py-1 rounded ${CATEGORY_COLOR[term.category] || 'bg-gray-700'}`}>{term.category}</span>
        <section><h3 className="font-serif font-bold text-leather">Definition</h3><p className="text-[15px] leading-relaxed"><MathText text={term.definition_en || '—'} /></p></section>
        {term.definition_vi && <section><h3 className="font-serif font-bold text-leather">Định nghĩa</h3><p className="text-[15px] leading-relaxed"><MathText text={term.definition_vi} /></p></section>}
        <section><h3 className="font-serif font-bold text-leather">Example</h3><p className="italic text-[15px] leading-relaxed"><MathText text={term.example || '—'} /></p></section>
        <GeoGebraLink term={term} />
      </PageBody>
    </div>
  </div>
));

export default function Book({ terms, bookmarks, onToggle }) {
  const book = useRef(null);
  const [page, setPage] = useState(0);
  const letters = useMemo(() => new Set(terms.map((t) => t.first_letter)), [terms]);
  const pageOf = (i) => 1 + i * 2;                 // trang 0 = bìa; thuật ngữ i nằm ở trang 1+2i (trái) và 2+2i (phải)
  const current = Math.max(0, Math.min(terms.length - 1, Math.floor((page - 1) / 2)));
  const go = (i) => book.current?.pageFlip().flip(pageOf(i));
  const jumpLetter = (L) => { const i = terms.findIndex((t) => t.first_letter === L); if (i >= 0) go(i); };

  if (!terms.length) return <p className="text-center text-paper text-xl mt-24">Không tìm thấy thuật ngữ nào.</p>;

  const pages = [<CoverPage key="cover" />];
  terms.forEach((t, i) => {
    pages.push(<LeftPage key={`l${t.id}`} term={t} no={pageOf(i)} />);
    pages.push(<RightPage key={`r${t.id}`} term={t} no={pageOf(i) + 1} marked={bookmarks.has(t.id)} onToggle={() => onToggle(t.id)} />);
  });
  pages.push(<BackPage key="back" />);

  return (
    <div className="w-full max-w-5xl mx-auto px-2">
      {/* Thanh A-Z */}
      <div className="flex flex-wrap justify-center gap-1 mb-3">
        {'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((L) => (
          <button key={L} disabled={!letters.has(L)} onClick={() => jumpLetter(L)}
            className={`w-7 h-7 rounded text-sm font-serif font-bold ${letters.has(L) ? 'bg-paper text-leather hover:bg-gold' : 'bg-paper/20 text-paper/40 cursor-not-allowed'}`}>{L}</button>
        ))}
      </div>

      <div className="relative">
        {/* Giấy nhớ kẹp mép sách */}
        <div className="absolute right-0 sm:-right-24 top-6 z-20 flex flex-col gap-1 items-start">
          {terms.filter((t) => bookmarks.has(t.id)).slice(0, 10).map((t) => (
            <button key={t.id} onClick={() => go(terms.indexOf(t))}
              className="max-w-[96px] truncate text-xs px-2 py-1 rounded-r bg-red-700 text-white shadow hover:translate-x-1 transition">{t.english_term}</button>
          ))}
        </div>

        <HTMLFlipBook key={`${terms.length}-${terms[0].id}-${terms[terms.length - 1].id}`} ref={book}
          width={420} height={560} size="stretch" minWidth={300} maxWidth={520} minHeight={420} maxHeight={700}
          showCover maxShadowOpacity={0.5} mobileScrollSupport onFlip={(e) => setPage(e.data)} className="mx-auto shadow-2xl">
          {pages}
        </HTMLFlipBook>
      </div>

      <div className="flex justify-center items-center gap-4 mt-4 text-paper">
        <button onClick={() => book.current.pageFlip().flipPrev()} className="px-4 py-1 rounded bg-paper/20 hover:bg-paper/40">◀ Trước</button>
        <span className="text-sm">{terms[current] ? `${current + 1} / ${terms.length}` : ''}</span>
        <button onClick={() => book.current.pageFlip().flipNext()} className="px-4 py-1 rounded bg-paper/20 hover:bg-paper/40">Sau ▶</button>
      </div>
    </div>
  );
}
