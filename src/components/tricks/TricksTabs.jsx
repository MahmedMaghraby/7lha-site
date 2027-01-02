import { useState } from 'react';
import GraphsFlow from './GraphsFlow.jsx';

const TABS = [
  { id: 'laws', label: 'قوانين' },
  { id: 'relations', label: 'العلاقات' },
  { id: 'tricks', label: 'تريكات' },
];

export default function TricksTabs({ initial = 'relations' }) {
  const [tab, setTab] = useState(initial);
  return (
    <div className="tt">
      <div className="tt-tabs" role="tablist" aria-label="الأقسام">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id}
            className={'tt-tab' + (tab === t.id ? ' is-on' : '')} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <GraphsFlow key={tab} mode={tab} />
    </div>
  );
}
