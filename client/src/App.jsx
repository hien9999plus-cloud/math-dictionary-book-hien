import { useEffect, useMemo, useState } from 'react';
import Cover from './components/Cover.jsx';
import Book from './components/Book.jsx';
import Admin from './components/Admin.jsx';
import Flashcards from './components/Flashcards.jsx';
import Quiz from './components/Quiz.jsx';
import { getTerms, getCategories } from './api.js';

const loadMarks = () => { try { return new Set(JSON.parse(localStorage.getItem('bookmarks') || '[]')); } catch { return new Set(); } };

export default function App() {
  const [view, setView] = useState('cover');            // cover | book | admin
  const [terms, setTerms] = useState([]);
  const [all, setAll] = useState([]);                  // toàn bộ thuật ngữ cho Flashcard / Trắc nghiệm
  const [categories, setCategories] = useState([]);
  const [q, setQ] = useState(''); const [lang, setLang] = useState('all'); const [category, setCategory] = useState('');
  const [onlyMarks, setOnlyMarks] = useState(false);
  const [marks, setMarks] = useState(loadMarks);
  const [error, setError] = useState('');

  useEffect(() => { getCategories().then(setCategories).catch(() => {}); }, []);
  useEffect(() => { if (view === 'flash' || view === 'quiz') getTerms({}).then(setAll).catch((e) => setError(e.message)); }, [view]);
  useEffect(() => {                                       // tìm kiếm có debounce (chỉ khi đang ở tab Từ điển)
    if (view !== 'book') return;
    const t = setTimeout(() => getTerms({ q, lang, category }).then((d) => { setTerms(d); setError(''); }).catch((e) => setError(e.message)), 250);
    return () => clearTimeout(t);
  }, [q, lang, category, view]);

  const toggle = (id) => setMarks((m) => {
    const n = new Set(m); n.has(id) ? n.delete(id) : n.add(id);
    localStorage.setItem('bookmarks', JSON.stringify([...n])); return n;
  });
  const shown = useMemo(() => (onlyMarks ? terms.filter((t) => marks.has(t.id)) : terms), [terms, onlyMarks, marks]);

  if (view === 'cover') return <Cover onOpen={() => setView('book')} onAdmin={() => setView('admin')} />;
  if (view === 'admin') return <Admin onBack={() => setView('cover')} categories={categories} />;

  const tabs = (
    <div className="max-w-5xl mx-auto px-3 mb-3 flex flex-wrap gap-2 items-center">
      <button onClick={() => setView('cover')} className="text-paper text-xl" title="Trang bìa">🏠</button>
      {[['book', '📖 Từ điển'], ['flash', '🃏 Flashcard'], ['quiz', '📝 Trắc nghiệm']].map(([v, label]) => (
        <button key={v} onClick={() => setView(v)} className={`px-4 py-1.5 rounded-full ${view === v ? 'bg-gold text-leather font-bold' : 'bg-paper/20 text-paper hover:bg-paper/40'}`}>{label}</button>))}
    </div>
  );

  if (view === 'flash' || view === 'quiz') return (
    <div className="min-h-screen py-4">{tabs}{error && <p className="text-center text-red-200">Không tải được dữ liệu: {error}</p>}
      {view === 'flash' ? <Flashcards terms={all} categories={categories} /> : <Quiz terms={all} />}</div>
  );

  return (
    <div className="min-h-screen py-4">
      {tabs}
      <div className="max-w-5xl mx-auto px-3 mb-4 flex flex-wrap gap-2 items-center">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm thuật ngữ (Anh hoặc Việt)…"
          className="flex-1 min-w-[200px] px-4 py-2 rounded-full bg-paper border border-gold outline-none" />
        <select value={lang} onChange={(e) => setLang(e.target.value)} className="px-2 py-2 rounded bg-paper">
          <option value="all">Anh + Việt</option><option value="en">Tiếng Anh</option><option value="vi">Tiếng Việt</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-2 py-2 rounded bg-paper">
          <option value="">Mọi danh mục</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => setOnlyMarks(!onlyMarks)} className={`px-3 py-2 rounded ${onlyMarks ? 'bg-red-700 text-white' : 'bg-paper'}`}>🔖 {marks.size}</button>
      </div>
      {error && <p className="text-center text-red-200">Không tải được dữ liệu: {error}</p>}
      <Book terms={shown} bookmarks={marks} onToggle={toggle} />
    </div>
  );
}
