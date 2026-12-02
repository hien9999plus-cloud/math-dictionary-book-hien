import { useEffect, useState } from 'react';
import { getTerms, uploadFiles, createTerm, updateTerm, deleteTerm } from '../api.js';
import { geogebraUrl } from './Extras.jsx';

const EMPTY = { english_term: '', vietnamese_meaning: '', ipa: '', category: 'Geometry', definition_en: '', definition_vi: '', example: '', geogebra_url: '' };

export default function Admin({ onBack, categories }) {
  const [key, setKey] = useState(sessionStorage.getItem('adminKey') || '');
  const [terms, setTerms] = useState([]);
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(null);
  const [mode, setMode] = useState('merge');
  const [upCat, setUpCat] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => getTerms({ q: filter }).then(setTerms);
  useEffect(() => { load(); }, [filter]);
  const run = async (fn, ok) => { try { sessionStorage.setItem('adminKey', key); await fn(); setMsg(ok); load(); } catch (e) { setMsg('❌ ' + e.message); } };

  const onUpload = (e) => e.target.files.length && run(async () => {
    if (mode === 'replace' && !confirm('Thay thế TOÀN BỘ thuật ngữ đã up trước bằng nội dung các file này?')) { e.target.value = ''; return; }
    const r = await uploadFiles(e.target.files, mode, upCat); setMsg(`✅ Đã nhập ${r.imported} thuật ngữ` + (r.warnings?.length ? ` ⚠ ${r.warnings.join(' ')}` : ''));
  }, '');
  // Thuật ngữ Geometry chưa có link thì tự gắn link GeoGebra
  const save = () => {
    const t = { ...form };
    if (t.category === 'Geometry' && !t.geogebra_url && t.english_term) t.geogebra_url = geogebraUrl({ english_term: t.english_term });
    return run(() => (t.id ? updateTerm(t.id, t) : createTerm(t)).then(() => setForm(null)), '✅ Đã lưu');
  };

  return (
    <div className="max-w-5xl mx-auto p-4 text-ink">
      <div className="paper rounded-lg p-5 space-y-4">
        <div className="flex justify-between items-center">
          <h1 className="font-serif text-2xl font-bold">Admin – Quản lý từ điển</h1>
          <button onClick={onBack} className="underline">← Về trang bìa</button>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Khóa admin" className="px-3 py-1 rounded border" />
          <select value={mode} onChange={(e) => setMode(e.target.value)} className="px-2 py-1 rounded border">
            <option value="merge">Gộp / cập nhật</option><option value="replace">Thay thế toàn bộ</option>
          </select>
          <select value={upCat} onChange={(e) => setUpCat(e.target.value)} className="px-2 py-1 rounded border" title="Danh mục áp cho file upload">
            <option value="">Danh mục: theo tên file</option>{categories.map((c) => <option key={c.id}>{c.name}</option>)}
          </select>
          <label className="px-4 py-1 rounded bg-leather text-gold cursor-pointer">
            ⬆ Upload .docx / .xlsx / .csv / .json<input type="file" multiple accept=".docx,.xlsx,.xls,.csv,.json" hidden onChange={onUpload} />
          </label>
          <button onClick={() => setForm({ ...EMPTY })} className="px-4 py-1 rounded bg-emerald-800 text-white">+ Thêm thuật ngữ</button>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Lọc…" className="px-3 py-1 rounded border" />
        </div>
        {msg && <p>{msg}</p>}

        {form && (
          <div className="border border-gold rounded p-3 grid sm:grid-cols-2 gap-2 bg-white/40">
            {['english_term', 'vietnamese_meaning', 'ipa', 'geogebra_url'].map((f) => (
              <input key={f} value={form[f] ?? ''} placeholder={f} onChange={(e) => setForm({ ...form, [f]: e.target.value })} className="px-2 py-1 rounded border" />))}
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-2 py-1 rounded border">
              {categories.map((c) => <option key={c.id}>{c.name}</option>)}</select>
            {['definition_en', 'definition_vi', 'example'].map((f) => (
              <textarea key={f} rows={3} value={form[f] ?? ''} placeholder={f} onChange={(e) => setForm({ ...form, [f]: e.target.value })} className="px-2 py-1 rounded border sm:col-span-2" />))}
            <div className="sm:col-span-2 flex gap-2">
              <button onClick={save} className="px-4 py-1 rounded bg-leather text-gold">Lưu</button>
              <button onClick={() => setForm(null)} className="px-4 py-1 rounded border">Hủy</button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto max-h-[55vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-paper"><tr className="text-left"><th>English</th><th>Tiếng Việt</th><th>Danh mục</th><th /></tr></thead>
            <tbody>{terms.map((t) => (
              <tr key={t.id} className="border-t border-ink/10">
                <td className="py-1 pr-2">{t.english_term}</td><td className="pr-2">{t.vietnamese_meaning}</td><td>{t.category}</td>
                <td className="whitespace-nowrap">
                  <button onClick={() => setForm({ ...t })} className="mr-2">✏️</button>
                  <button onClick={() => confirm(`Xóa "${t.english_term}"?`) && run(() => deleteTerm(t.id), '🗑 Đã xóa')}>🗑</button>
                </td>
              </tr>))}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
