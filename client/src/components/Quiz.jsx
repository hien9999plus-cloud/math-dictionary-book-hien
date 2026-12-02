import { useMemo, useState } from 'react';
import MathText from './MathText.jsx';
import { SpeakButton, GeoGebraLink } from './Extras.jsx';

const ROUND = 10;
const KEY = 'quizStats';
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const load = () => { try { return { history: [], learned: [], wrong: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { history: [], learned: [], wrong: [] }; } };

// Tạo câu hỏi: loại "vi" = cho tiếng Anh chọn nghĩa Việt; loại "def" = cho định nghĩa chọn thuật ngữ tiếng Anh
function makeQuestion(term, all) {
  const type = term.definition_en && Math.random() < 0.5 ? 'def' : 'vi';
  const pick = (t) => (type === 'vi' ? t.vietnamese_meaning : t.english_term);
  const answer = pick(term);
  const seen = new Set([answer]);
  const distract = shuffle(all).filter((t) => t.id !== term.id && !seen.has(pick(t)) && seen.add(pick(t))).slice(0, 3);
  return { term, type, answer, options: shuffle([answer, ...distract.map(pick)]) };
}

const Card = ({ title, value, sub }) => (
  <div className="paper rounded-lg p-4 text-center text-ink">
    <p className="text-xs uppercase tracking-widest text-ink/50">{title}</p>
    <p className="font-serif text-3xl font-extrabold text-leather">{value}</p>
    {sub && <p className="text-xs text-ink/60">{sub}</p>}
  </div>
);

// Giải thích sau mỗi câu / trong danh sách ôn tập
const Explain = ({ t }) => (
  <div className="text-[15px] leading-relaxed space-y-1 text-left">
    <p><b className="text-leather">{t.english_term}</b> – <MathText text={t.vietnamese_meaning} /></p>
    {t.definition_en && <p><b>Definition: </b><MathText text={t.definition_en} /></p>}
    {t.definition_vi && <p><b>Định nghĩa: </b><MathText text={t.definition_vi} /></p>}
    {t.example && <p className="italic"><b className="not-italic">Example: </b><MathText text={t.example} /></p>}
  </div>
);

export default function Quiz({ terms }) {
  const [stats, setStats] = useState(load);
  const [run, setRun] = useState(null);   // { qs, i, picked, answers[] } | null
  const [result, setResult] = useState(null);
  const byId = useMemo(() => Object.fromEntries(terms.map((t) => [t.id, t])), [terms]);
  const learned = stats.learned.filter((id) => byId[id]);
  const wrongTerms = stats.wrong.map((id) => byId[id]).filter(Boolean);
  const avg = stats.history.length ? Math.round(stats.history.reduce((s, h) => s + (h.score / h.total) * 10, 0) / stats.history.length * 10) / 10 : null;
  const last = stats.history[stats.history.length - 1];

  const save = (next) => { localStorage.setItem(KEY, JSON.stringify(next)); setStats(next); };
  const start = (onlyWrong) => {
    const source = onlyWrong ? wrongTerms : terms;
    const qs = shuffle(source).slice(0, ROUND).map((t) => makeQuestion(t, terms));
    setResult(null); setRun({ qs, i: 0, picked: null, answers: [] });
  };

  if (terms.length < 4) return <p className="text-center text-paper text-xl mt-24">Cần ít nhất 4 thuật ngữ để làm trắc nghiệm.</p>;

  // ---------- Đang làm bài ----------
  if (run) {
    const q = run.qs[run.i];
    const answered = run.picked !== null;
    const choose = (opt) => !answered && setRun({ ...run, picked: opt, answers: [...run.answers, { term: q.term, correct: opt === q.answer }] });
    const next = () => {
      if (run.i + 1 < run.qs.length) return setRun({ ...run, i: run.i + 1, picked: null });
      const score = run.answers.filter((a) => a.correct).length;
      const ok = run.answers.filter((a) => a.correct).map((a) => a.term.id);
      const bad = run.answers.filter((a) => !a.correct).map((a) => a.term.id);
      save({
        history: [...stats.history, { score, total: run.answers.length, date: Date.now() }].slice(-50),
        learned: [...new Set([...stats.learned, ...ok])],
        wrong: [...new Set([...stats.wrong.filter((id) => !ok.includes(id)), ...bad])],
      });
      setResult({ score, total: run.answers.length, wrong: run.answers.filter((a) => !a.correct).map((a) => a.term) });
      setRun(null);
    };
    return (
      <div className="max-w-2xl mx-auto px-3">
        <div className="flex justify-between text-paper text-sm mb-2"><span>Câu {run.i + 1}/{run.qs.length}</span><button onClick={() => setRun(null)} className="underline">Thoát</button></div>
        <div className="h-2 bg-paper/20 rounded mb-4"><div className="h-2 bg-gold rounded" style={{ width: `${(run.i / run.qs.length) * 100}%` }} /></div>
        <div className="paper rounded-xl p-6 text-ink shadow-2xl">
          <p className="text-xs uppercase tracking-widest text-ink/50 text-center">{q.type === 'vi' ? 'Nghĩa tiếng Việt của thuật ngữ' : 'Thuật ngữ nào có định nghĩa sau?'}</p>
          <div className="text-center my-4">
            {q.type === 'vi'
              ? <div className="flex items-center justify-center gap-3 flex-wrap"><h2 className="font-serif text-3xl font-extrabold"><MathText text={q.term.english_term} /></h2><SpeakButton text={q.term.english_term} /></div>
              : <p className="text-lg"><MathText text={q.term.definition_en} /></p>}
          </div>
          <div className="grid gap-2">
            {q.options.map((o) => {
              const state = !answered ? 'bg-white/50 hover:bg-gold/40' : o === q.answer ? 'bg-emerald-600 text-white' : o === run.picked ? 'bg-red-600 text-white' : 'bg-white/30 opacity-60';
              return <button key={o} onClick={() => choose(o)} className={`px-4 py-3 rounded-lg text-left border border-gold/50 ${state}`}><MathText text={o} /></button>;
            })}
          </div>
          {answered && (
            <div className="mt-4 border-t border-ink/20 pt-3 space-y-3">
              <p className={`font-bold ${run.picked === q.answer ? 'text-emerald-700' : 'text-red-700'}`}>{run.picked === q.answer ? '✔ Chính xác!' : '✘ Chưa đúng'}</p>
              <Explain t={q.term} />
              <GeoGebraLink term={q.term} />
              <button onClick={next} className="w-full py-2 rounded-lg bg-leather text-gold font-bold">{run.i + 1 < run.qs.length ? 'Câu tiếp ▶' : 'Xem kết quả'}</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- Kết quả vừa làm ----------
  if (result) return (
    <div className="max-w-2xl mx-auto px-3 text-paper space-y-4">
      <div className="paper rounded-xl p-6 text-center text-ink">
        <p className="text-xs uppercase tracking-widest text-ink/50">Kết quả</p>
        <p className="font-serif text-5xl font-extrabold text-leather">{result.score}/{result.total}</p>
        <p>{result.wrong.length ? `Có ${result.wrong.length} từ cần ôn lại bên dưới` : 'Tuyệt vời, bạn đúng hết! 🎉'}</p>
      </div>
      {result.wrong.map((t) => <div key={t.id} className="paper rounded-lg p-4 text-ink"><Explain t={t} /></div>)}
      <div className="flex gap-3 justify-center"><button onClick={() => start(false)} className="px-5 py-2 rounded bg-gold text-leather font-bold">Làm bài mới</button><button onClick={() => setResult(null)} className="px-5 py-2 rounded bg-paper/20">Về thống kê</button></div>
    </div>
  );

  // ---------- Bảng thống kê ----------
  const pct = Math.round((learned.length / terms.length) * 100);
  return (
    <div className="max-w-3xl mx-auto px-3 text-paper space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card title="Tỉ lệ hoàn thành" value={`${pct}%`} sub={`${learned.length}/${terms.length} từ đã trả lời đúng`} />
        <Card title="Điểm quiz gần nhất" value={last ? `${last.score}/${last.total}` : '—'} />
        <Card title="Điểm quiz trung bình" value={avg !== null ? `${avg}/10` : '—'} sub={`${stats.history.length} lần làm`} />
        <Card title="Từ cần ôn tập" value={wrongTerms.length} />
      </div>
      <div className="h-3 bg-paper/20 rounded"><div className="h-3 bg-gold rounded" style={{ width: `${pct}%` }} /></div>
      <div className="flex flex-wrap gap-3 justify-center">
        <button onClick={() => start(false)} className="px-6 py-2 rounded-full bg-gold text-leather font-bold">▶ Bắt đầu quiz ({ROUND} câu)</button>
        {wrongTerms.length > 0 && <button onClick={() => start(true)} className="px-6 py-2 rounded-full bg-red-700 text-white font-bold">Luyện các từ sai</button>}
        {stats.history.length > 0 && <button onClick={() => confirm('Xóa toàn bộ kết quả quiz?') && save({ history: [], learned: [], wrong: [] })} className="px-4 py-2 rounded-full bg-paper/20 text-sm">Đặt lại</button>}
      </div>
      <div>
        <h3 className="font-serif text-xl font-bold mb-2">Danh sách từ cần ôn tập</h3>
        {wrongTerms.length === 0 ? <p className="text-paper/70">Chưa có từ nào. Các từ bạn trả lời sai sẽ xuất hiện ở đây, và biến mất khi bạn trả lời đúng lần sau.</p>
          : <div className="space-y-2">{wrongTerms.map((t) => <div key={t.id} className="paper rounded-lg p-4 text-ink"><Explain t={t} /></div>)}</div>}
      </div>
    </div>
  );
}
