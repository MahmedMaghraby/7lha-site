import { useEffect, useRef, useState } from 'react';

// كارت «تريكة نحوية»: مثال من امتحان حقيقي، إعراب كل كلمة، والكلمة اللي
// بيتسأل عنها عليها هايلايت. «شرح أكتر» بيفتح <dialog> — مفيش صفحة جديدة
// ولا راوت، والمحتوى نفسه هو اللي بيتعرض في الاتنين.
const markSentence = (text, word) => {
  if (!text) return null;
  if (!word) return text;
  const i = text.indexOf(word);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="gq-mark">{word}</mark>
      {text.slice(i + word.length)}
    </>
  );
};

const i3rabLine = (seg) => {
  if (typeof seg === 'string') return seg;
  const w = seg.word || seg.w || '';
  const role = seg.role || seg.i3rab || '';
  return [w, role].filter(Boolean).join(' ');
};

export default function GrammarCard({ r }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const example = r.example || r.example_ar || '';
  const word = r.asked_word || r.highlight || '';
  const i3rab = Array.isArray(r.i3rab) ? r.i3rab : [];
  const more = r.explain_more || r.note_ar || '';
  const years = r.years_note || '';
  const src = r.source || '';

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <article className="trk-card gq-card">
      <p className="gq-kicker">{r.skill || r.branch || 'نحو'}</p>
      <p className="gq-sentence">{markSentence(example, word)}</p>

      {i3rab.length > 0 && (
        <ul className="gq-i3rab">
          {i3rab.map((seg, i) => (
            <li key={i} className={typeof seg === 'object' && (seg.word || seg.w) === word ? 'is-asked' : ''}>
              {i3rabLine(seg)}
            </li>
          ))}
        </ul>
      )}

      {years && <p className="gq-years">{years}</p>}

      {(more || i3rab.length > 0) && (
        <button type="button" className="gq-more" onClick={() => setOpen(true)}>شرح أكتر</button>
      )}

      <dialog ref={ref} className="gq-dlg" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === ref.current) setOpen(false); }}>
        <div className="gq-sheet">
          <button type="button" className="gq-x" onClick={() => setOpen(false)} aria-label="اقفل">×</button>
          <p className="gq-kicker">{r.skill || r.branch || 'نحو'}</p>
          <p className="gq-sentence gq-sentence-lg">{markSentence(example, word)}</p>
          {i3rab.length > 0 && (
            <ul className="gq-i3rab">
              {i3rab.map((seg, i) => (
                <li key={i} className={typeof seg === 'object' && (seg.word || seg.w) === word ? 'is-asked' : ''}>
                  {i3rabLine(seg)}
                </li>
              ))}
            </ul>
          )}
          {more && <p className="gq-why">{more}</p>}
          {years && <p className="gq-years">{years}</p>}
          {src && <p className="gq-src">{src}</p>}
        </div>
      </dialog>
    </article>
  );
}
