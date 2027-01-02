import GraphSvg from './GraphSvg.jsx';
import { sourceLabel } from './data.js';

// كارت الجراف المعتمد (الديفولت لكل الجرافات في الموقع):
// ١) الرسمة ٢) الشرح: ليه ده زاد وده قل ٣) الخطأ الشائع ٤) سؤال على الجزئية ٥) سطر المصدر.
// مفيش تأليف: لو الحقل مش موجود في الداتا القسم بيتشال.
const splitTrap = (txt) => {
  const s = String(txt || '');
  const i = s.indexOf('الغلطة الشائعة');
  if (i < 0) return { why: s.trim(), trap: '' };
  return { why: s.slice(0, i).trim(), trap: s.slice(i).replace(/^الغلطة الشائعة\s*:?\s*/, '').trim() };
};

export default function GraphCard({ r }) {
  const { why, trap } = splitTrap(r.explanation_ar);
  const trapTxt = r.trap_ar || r.problem_ar || trap;
  const qTxt = r.question_ar || r.example_question_ar || '';
  const src = sourceLabel(r) || r.source || '';
  return (
    <article className="trk-card gcard">
      <GraphSvg kind={r.spec?.kind} xLabel={r.var_a} yLabel={r.var_b} />
      {r.formula_ar && <p className="gcard-rule">{r.formula_ar}</p>}
      {why && <p className="gcard-p">{why}</p>}
      {trapTxt && (
        <div className="gcard-trap">
          <b>الفخ الشائع</b>
          <p>{trapTxt}</p>
        </div>
      )}
      {qTxt && (
        <div className="gcard-q">
          <b>سؤال على الجزئية دي</b>
          <p>{qTxt}</p>
        </div>
      )}
      {src && <p className="gcard-src">{src}</p>}
    </article>
  );
}
