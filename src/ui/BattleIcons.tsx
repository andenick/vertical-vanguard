const emblems = {
  map: <><path d="M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17m8-14v17"/><path d="m11 9 2 4m0-4-2 4"/></>,
  endless: <path strokeWidth="3" d="M12 12C7 4 2 6 2 12s5 8 10 0 10-6 10 0-5 8-10 0Z"/>,
  armory: <path fill="currentColor" stroke="none" d="M1 6h8V3h14v6l-5 1-2 4 1 3 4 2v2H5v-2l5-2v-5Q4 12 1 6Zm10 0v1h10V6Z"/>,
  touch: <path d="M9 12V4a2 2 0 0 1 4 0v5q2-3 4 0 2-2 3 1l1 3-3 8H9l-6-8q0-2 2-2l4 4"/>,
  blitz: <path fill="currentColor" stroke="none" d="M13 1h7l-6 8h7L6 24l4-11H3Z"/>,
  classic: <path d="m12 2 9 3v5q0 7-9 12-9-5-9-12V5Zm0 0v20"/>,
  swords: <><path d="m4 20 5-5m-4-1 5 5M3 3l5 1 9 10-3 3L4 8zm17 17-5-5m4-1-5 5m0-11 3-4 4-1-1 5-4 3m-5 3-2 3-2-2 2-3" /></>,
  squad: <><path fill="currentColor" stroke="none" d="M2 12a10 10 0 0 1 20 0Zm2 2h6v8l-6-4Zm10 0h6v4l-6 4Z"/><path d="M12 2v16"/></>,
  ammo: <path stroke="none" fill="currentColor" d="M2 20V8l3-5 2 5v12Zm7 0V8l3-5 2 5v12Zm7 0V8l3-5 2 5v12Z"/>,
};

export function Emblem({name, size=20}: {name: keyof typeof emblems; size?: number}) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {emblems[name]}
  </svg>;
}

export function Crest() {
  return <svg className="crest" width="132" height="68" viewBox="0 0 132 68" aria-hidden="true">
    <defs>
      <linearGradient id="crest-gold" x2="0" y2="1">
        <stop stopColor="#fff7bc"/><stop offset=".5" stopColor="#ffbd36"/>
        <stop offset=".55" stopColor="#b3691a"/><stop offset="1" stopColor="#ffdf6e"/>
      </linearGradient>
      <linearGradient id="crest-steel" x2=".4" y2="1">
        <stop stopColor="#56caff"/><stop offset=".45" stopColor="#195fca"/><stop offset="1" stopColor="#142754"/>
      </linearGradient>
    </defs>
    {[false,true].map(flip => <g key={String(flip)} transform={flip?'translate(132) scale(-1 1)':undefined}
      stroke="#6f3a13" strokeWidth="1.4" fill="url(#crest-gold)">
      <path d="M53 34 16 27q0 8 15 14l20 7Z"/>
      <path d="M53 23 8 15q0 10 15 14l28 8Z"/>
      <path d="M54 13 1 5q2 11 17 14l33 7Z"/>
    </g>)}
    <path fill="url(#crest-gold)" stroke="#573312" strokeWidth="2" d="m66 2 26 10-3 25Q87 50 66 65 45 50 43 37l-3-25Z"/>
    <path fill="url(#crest-steel)" stroke="#783e13" strokeWidth="2" d="m66 8 20 8-3 20Q81 46 66 57 51 46 49 36l-3-20Z"/>
    <path fill="#080d36" opacity=".23" d="M66 9v47q15-10 16-20l3-19Z"/>
    <path fill="url(#crest-gold)" stroke="#38210f" d="m50 18 12 4-2 3 6 13 6-13-2-3 12-4-16 32Z"/>
  </svg>;
}

export function BattleMode({blitz, onToggle}: {blitz: boolean; onToggle?: () => void}) {
  if (!onToggle) return null;
  return <div className="battle-mode" role="group" aria-label="Battle pace">
    {(['blitz', 'classic'] as const).map(mode => {
      const active = blitz === (mode === 'blitz');
      return <button type="button" key={mode} className={mode} aria-pressed={active}
        onClick={active ? undefined : onToggle}>
        <Emblem name={mode} size={17}/>{mode === 'blitz' ? 'Blitz' : 'Classic'}
      </button>;
    })}
  </div>;
}
