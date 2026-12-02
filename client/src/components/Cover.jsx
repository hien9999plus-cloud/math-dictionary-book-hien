export default function Cover({ onOpen, onAdmin }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-4">
      <div className="cover-leather w-[min(88vw,380px)] aspect-[3/4] rounded-r-2xl rounded-l-md border-l-[14px] border-black/40 flex flex-col items-center justify-center text-center p-8">
        <div className="border-2 border-gold/80 w-full h-full rounded flex flex-col items-center justify-center gap-4 p-4">
          <span className="text-gold text-5xl font-serif">∑ ∫ π</span>
          <h1 className="font-serif text-gold text-3xl sm:text-4xl font-extrabold leading-tight">Math Dictionary Book</h1>
          <p className="text-gold/80 italic">Từ điển thuật ngữ Toán học Anh – Việt</p>
        </div>
      </div>
      <button onClick={onOpen} className="px-8 py-3 rounded-full bg-gold text-leather font-serif text-lg font-bold shadow-lg hover:scale-105 transition">
        Open Dictionary
      </button>
      <button onClick={onAdmin} className="text-paper/70 text-sm underline">Admin</button>
    </div>
  );
}
