// نسخة React من QuestionCard.astro — نفس الـDOM ونفس الـclass names بالحرف،
// عشان شاشة السؤال الواحد (Astro) وشاشات الحل (React) يبقوا كود واحد.
export default function QuestionView({
  chips = [], questionHtml = '', isEn = false, multiAnswer = null, dispute = null,
  backHref = null, backLabel = 'ارجع',
  figure = null, tools = null, options = null, actions = null, children = null,
}) {
  return (
    <article className="qc qc-card" dir={isEn ? 'ltr' : 'rtl'}>
      {backHref && (
        <a className="qc-back-inline" href={backHref} aria-label={backLabel} title={backLabel}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"></path></svg>
        </a>
      )}
      {chips.length > 0 && (
        <div className="qc-meta">
          {chips.map((c, i) => (
            c.href
              ? <a className="qc-chip" href={c.href} key={i}>{c.label}</a>
              : <span className={'qc-chip' + (c.cls ? ' ' + c.cls : '')} title={c.title} key={i}>{c.label}</span>
          ))}
        </div>
      )}
      <h1 className="qc-q" dangerouslySetInnerHTML={{ __html: questionHtml }} />
      {multiAnswer && <p className="qc-multi">{multiAnswer}</p>}
      {dispute && <p className="qc-dispute">{dispute}</p>}
      {figure}
      {tools}
      {options}
      {actions}
      {children}
    </article>
  );
}
