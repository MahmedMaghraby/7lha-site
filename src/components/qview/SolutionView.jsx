// نسخة React من SolutionPanel.astro — نفس البنية (qc-exp / q-solset / qc-final).
export default function SolutionView({ title = 'الشرح', steps = [], finalHtml = '', isEn = false, open = true, onClose, children }) {
  if (!open) return null;
  return (
    <section className="qc qc-exp" id="sol">
      <div className="qc-exphead">
        <h2 id="solTitle">{title}</h2>
        {onClose && <button className="q-solbtn" id="solBtn" type="button" aria-expanded="true" onClick={onClose}>{isEn ? 'Close' : 'اقفل الشرح'}</button>}
      </div>
      <div className="q-solset qc-steps" data-lang={isEn ? 'en' : 'ar'}>
        {steps.map((st, i) => (
          <p className="q-p" key={i}><span className="q-n">{st.n}</span><span dangerouslySetInnerHTML={{ __html: st.html }} /></p>
        ))}
      </div>
      {finalHtml && (
        <div className="qc-final"><b>{isEn ? 'Final answer' : 'الإجابة النهائية'}</b><span dangerouslySetInnerHTML={{ __html: finalHtml }} /></div>
      )}
      {children}
    </section>
  );
}
