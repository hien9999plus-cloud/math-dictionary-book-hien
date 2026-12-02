import { useEffect, useMemo, useState } from 'react';
import MathText from './MathText.jsx';
import { SpeakButton, GeoGebraLink } from './Extras.jsx';

const shuffleArr = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const ipaText = (ipa) => (ipa ? (ipa.includes('/') ? ipa : `/${ipa}/`) : '');

// Khối nội dung ở giữa, cuộn được nếu dài
const Centered = ({ children }) => (
  <div className="h-full overflow-y-auto flex flex-col"><div className="my-auto flex flex-col items-center text-center gap-3 p-6">{children}</div></div>
);

export default function Flashcards({ terms, categories }) {
  const [mode, setMode] = useState('en-vi');         // en-vi: mặt trước tiếng Anh | vi-en: mặt trước tiếng Việt
  const [category, setCategory] = useState('');
  const pool = useMemo(() => (category ? terms.filter((t) => t.category === category) : terms), [terms, category]);
  const [order, setOrder] = useState([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => { setOrder(pool); setIdx(0); setFlipped(false); }, [pool]);
  const card = order[idx];
  const go = (d) => { setFlipped(false); setIdx((i) => Math.max(0, Math.min(order.length - 1, i + d))); };
  const shuffle = () => { setOrder(shuffleArr(pool)); setIdx(0); setFlipped(false); };

  if (!card) return <p className="text-center text-paper text-xl mt-24">Chưa có thuật ngữ để ôn tập.</p>;

  const Answer = (
    <>
      {mode === 'en-vi'
        ? <p className="text-2xl font-bold text-leather"><MathText text={card.vietnamese_meaning} /></p>
        : <div className="flex items-center gap-3 flex-wrap justify-center">
            <h3 className="font-serif text-2xl font-extrabold"><MathText text={card.english_term} /></h3>
            <SpeakButton text={card.english_term} size="w-9 h-9" />
          </div>}
      {mode === 'vi-en' && card.ipa && <p className="italic text-ink/70">{ipaText(card.ipa)}</p>}
      <div className="text-[15px] leading-relaxed space-y-2 w-full">
        {card.definition_vi && <p><b className="text-leather">Định nghĩa: </b><MathText text={card.definition_vi} /></p>}
        {card.definition_en && <p><b className="text-leather">Definition: </b><MathText text={card.definition_en} /></p>}
        {card.example && <p className="italic"><b className="not-italic text-leather">Example: </b><MathText text={card.example} /></p>}
      </div>
      <GeoGebraLink term={card} />
    </>
  );

  const Question = mode === 'en-vi' ? (
    <>
      <div className="flex items-center gap-3 flex-wrap justify-center">
        <h2 className="font-serif text-3xl sm:text-4xl font-extrabold break-words"><MathText text={card.english_term} /></h2>
        <SpeakButton text={card.english_term} />
      </div>
      <p className="text-lg italic text-ink/70">{ipaText(card.ipa) || '/ — /'}</p>
    </>
  ) : <h2 className="font-serif text-3xl font-extrabold text-leather"><MathText text={card.vietnamese_meaning} /></h2>;

  return (
    <div className="max-w-xl mx-auto px-3 text-paper">
      <div className="flex flex-wrap gap-2 justify-center mb-3">
        {[['en-vi', 'Anh-Việt'], ['vi-en', 'Việt-Anh']].map(([m, label]) => (
          <button key={m} onClick={() => { setMode(m); setFlipped(false); }}
            className={`px-4 py-1.5 rounded-full ${mode === m ? 'bg-gold text-leather font-bold' : 'bg-paper/20'}`}>{label}</button>))}
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-2 py-1.5 rounded bg-paper text-ink">
          <option value="">Mọi danh mục</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}
        </select>
      </div>

      <div className="flip-card h-[420px] cursor-pointer" onClick={() => setFlipped(!flipped)}>
        <div className={`flip-inner ${flipped ? 'is-flipped' : ''}`}>
          <div className="face paper rounded-xl shadow-2xl text-ink"><Centered>{Question}<p className="text-xs text-ink/40 mt-4">Chạm để lật thẻ</p></Centered></div>
          <div className="face back paper rounded-xl shadow-2xl text-ink"><Centered>{Answer}</Centered></div>
        </div>
      </div>

      <div className="flex justify-center items-center gap-3 mt-4">
        <button onClick={() => go(-1)} disabled={idx === 0} className="px-4 py-2 rounded bg-paper/20 hover:bg-paper/40 disabled:opacity-40">◀ Trước</button>
        <button onClick={shuffle} className="px-4 py-2 rounded bg-gold text-leather font-bold">🔀 Xáo trộn</button>
        <button onClick={() => go(1)} disabled={idx === order.length - 1} className="px-4 py-2 rounded bg-paper/20 hover:bg-paper/40 disabled:opacity-40">Sau ▶</button>
      </div>
      <p className="text-center mt-2 text-sm">{idx + 1} / {order.length}</p>
    </div>
  );
}
