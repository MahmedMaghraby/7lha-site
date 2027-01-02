// نسخة React من OptionRow.astro — نفس الـDOM (data-i / data-ok / q-mark).
export default function OptionView({ i, letter, html, correct = false, selected = false, disabled = false, state = '', pct = 0, onPick }) {
  return (
    <button type="button" className={'q-opt qc-opt' + (selected ? ' is-sel' : '') + (state ? ' ' + state : '')}
      data-i={i} data-ok={correct ? '1' : '0'} disabled={disabled} onClick={onPick ? () => onPick(i) : undefined}>
      <span className="q-l qc-l">{letter}</span>
      <span className="q-c qc-c" dangerouslySetInnerHTML={{ __html: html }} />
      {pct > 0 && <i className="q-optbar" style={{ width: pct + '%' }} aria-hidden="true" />}
      <span className="q-pc" data-pc={i} aria-hidden="true" />
      <svg className="q-mark ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"></path></svg>
      <svg className="q-mark bad" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg>
    </button>
  );
}
