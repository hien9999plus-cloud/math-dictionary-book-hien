import katex from 'katex';

// Hiển thị: công thức $...$ , $$...$$ , \( ... \) , \[ ... \] (KaTeX) và ảnh [[img:/uploads/x.png|rộng]] lấy từ file upload
const SPLIT = /(\$\$[\s\S]+?\$\$|\$[^$]+\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]|\[\[img:[^\]]+\]\])/g;
const TEX = /^(?:\$\$([\s\S]+)\$\$|\$([^$]+)\$|\\\(([\s\S]+)\\\)|\\\[([\s\S]+)\\\])$/;

export default function MathText({ text = '' }) {
  return (
    <span>
      {String(text).split(SPLIT).map((p, i) => {
        const img = /^\[\[img:([^|\]]+)(?:\|(\d+))?\]\]$/.exec(p);
        if (img) return <img key={i} src={img[1]} alt="" loading="lazy" className="inline-block align-middle my-1" style={{ width: img[2] ? Number(img[2]) : undefined, maxWidth: '100%', height: 'auto' }} />;
        const t = TEX.exec(p);
        if (t) return <span key={i} dangerouslySetInnerHTML={{ __html: katex.renderToString(t[1] ?? t[2] ?? t[3] ?? t[4], { displayMode: !!(t[1] || t[4]), throwOnError: false }) }} />;
        return <span key={i}>{p}</span>;
      })}
    </span>
  );
}
