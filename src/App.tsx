import { PortableRenderer } from './render/portable';
import {atRank} from './sim/difficulty';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SoundEngine } from './audio/soundEngine';
import { CAMPAIGN_STAGES, getStageById } from './data/stages';
import { InputController } from './input/controller';
import { BattleRenderer, type FloatingCallout } from './render/scene';
import { loadArmoryState, purchaseUpgrade, saveArmoryState } from './sim/armory';
import { BLITZ_START } from './sim/blitz';
import { GameSim } from './sim/engine';
import { FIXED_DT, type ArmoryState, type ArmoryUpgrades, type SimSnapshot } from './sim/types';
import { ArmoryModal } from './ui/ArmoryModal';
import { CardDraftModal } from './ui/CardDraftModal';
import { HUD } from './ui/HUD';
import { PauseModal } from './ui/PauseModal';
import { ResultModal } from './ui/ResultModal';
import { StageSelectModal } from './ui/StageSelectModal';
import { TitleScreen } from './ui/TitleScreen';

type ScreenMode = 'title' | 'playing';

export function App() {
  const viewportRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<GameSim>(new GameSim());
  const rendererRef = useRef<BattleRenderer | PortableRenderer | null>(null);
  const soundRef = useRef<SoundEngine>(new SoundEngine());
  const inputRef = useRef<InputController | null>(null);

  const [armory, setArmory] = useState<ArmoryState>(() => loadArmoryState(window.matchMedia('(pointer: coarse)').matches ? 'direct' : 'drag'));
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [paused, setPaused] = useState(false);
  const [blitz, setBlitz] = useState(() => {
    try { return localStorage.getItem('vanguard-pace') !== 'classic'; }
    catch { return true; }
  });
  const choosePace = (next: boolean) => {
    setBlitz(next);
    try { localStorage.setItem('vanguard-pace', next ? 'blitz' : 'classic'); }
    catch { /* Play without persistence when storage is unavailable. */ }
  };
  const [rank,setRank]=useState(0);
  const [pureMode, setPureMode] = useState(false);
  const [draft, setDraft] = useState<{rank: number; blitz: boolean; pureMode: boolean} | null>(null);
  const openStages = () => setDraft({ rank, blitz, pureMode });
  const [armoryOpen, setArmoryOpen] = useState(false);
  const [snap, setSnap] = useState<SimSnapshot>(() => simRef.current.getSnapshot());
  const [callouts, setCallouts] = useState<FloatingCallout[]>([]);

  const pausedRef = useRef(paused);
  const screenRef = useRef(screen);
  const armoryRef = useRef(armory);
  const savedResultKeyRef = useRef('');

  pausedRef.current = paused || !!draft;
  screenRef.current = screen;
  armoryRef.current = armory;

  useEffect(() => {
    saveArmoryState(armory);
    soundRef.current.setMuted(armory.muted);
    inputRef.current?.setMode(armory.controlMode);
  }, [armory]);

  // Seed scenic attract backdrop on Title Screen
  const seedTitleBackdrop = useCallback(() => {
    const sim = simRef.current;
    const demoStage = getStageById(1);
    sim.startCampaignStage(demoStage, armoryRef.current, true);
    sim.soldiers = BLITZ_START;
    sim.squadWidth = 3.1;
    sim.weaponTier = 4;
    sim.status = 'idle';
    // Fast-forward slightly by spawning opening barrels and a red pack in view
    sim.barrels = [
      { id: 101, x: -2.4, z: -4.65, radius: 0.92, hp: 6, maxHp: 6, reward: { kind: 'weapon', tier: 4 }, consumed: false, hitFlash: 0, rollAngle: 0 },
      { id: 102, x: 2.5, z: -4.65, radius: 0.92, hp: 16, maxHp: 16, reward: { kind: 'soldiers', amount: 8 }, consumed: false, hitFlash: 0, rollAngle: 0 },
    ];
    sim.gates = [
      { id: 201, x: -2.4, baseX: -2.4, z: -16, width: 4.0, op: 'add', value: -12, shootable: true, slideAmp: 0, slideFreq: 1, slidePhase: 0, consumed: false, hitFlash: 0, label: '-12' },
      { id: 202, x: 2.4, baseX: 2.4, z: -16, width: 4.0, op: 'mul', value: 2, shootable: false, slideAmp: 0, slideFreq: 1, slidePhase: 0, consumed: false, hitFlash: 0, label: '×2' },
    ];
    sim.enemies = Array.from({ length: 84 }).map((_, i) => ({
      id: 300 + i,
      kind: i < 12 ? 'shield' : i % 7 === 0 ? 'pikeman' : 'raider',
      x: -4.07 + (i % 12) * .74,
      z: -7.2 - Math.floor(i / 12) * 1.15,
      radius: 0.45,
      hp: 8,
      maxHp: 8,
      speed: 0,
      steerSpeed: 0,
      damage: 10,
      value: 0,
      bombTimer: 0,
      hitFlash: 0,
      dead: false,
      wobblePhase: i * 0.7,
    }));
    setSnap(sim.getSnapshot());
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const glCanvas = document.createElement('canvas');
    const renderer = glCanvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' }) ? new BattleRenderer(el, (c) => {
      setCallouts((prev) => [...prev.slice(-8), c]);
    }, glCanvas) : new PortableRenderer(el);
    rendererRef.current = renderer;

    const input = new InputController(
      el,
      () => simRef.current.playerX,
      {
        onMoveX: (tx) => simRef.current.setTargetX(tx),
        onOverdrive: () => simRef.current.triggerOverdrive(),
        onPause: () => {
          if (screenRef.current === 'playing' && simRef.current.status === 'playing') {
            setPaused((p) => !p);
          }
        },
        onUnlockAudio: () => soundRef.current.unlock(),
      },
    );
    input.setMode(armoryRef.current.controlMode);
    inputRef.current = input;
    const pauseWhenHidden = () => {
      if (document.hidden && screenRef.current === 'playing' && simRef.current.status === 'playing') {
        input.setActive(false);
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', pauseWhenHidden);

    seedTitleBackdrop();

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    let lastHudPush = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const frameDt = Math.max(0, (now - lastTime) / 1000);
      const rawDt = Math.min(0.05, frameDt);
      lastTime = now;

      const sim = simRef.current;
      const isPlaying = screenRef.current === 'playing' && !pausedRef.current && sim.status === 'playing';
      input.setActive(isPlaying);

      if (isPlaying) {
        input.updateKeyboard(rawDt, sim.targetX);
        accumulator += rawDt;
        while (accumulator >= FIXED_DT) {
          sim.step(FIXED_DT);
          accumulator -= FIXED_DT;
        }
        const events = sim.consumeEvents();
        if (events.length > 0) {
          renderer.processEvents(events);
          soundRef.current.processEvents(events);
        }
      } else {
        accumulator = 0;
        // Subtle idle scroll on title backdrop
        if (screenRef.current === 'title') {
          sim.time += rawDt;
          sim.scrollDistance += rawDt * 2.1;
        }
      }

      const title = screenRef.current === 'title';
      if (renderer instanceof BattleRenderer) renderer.render(sim, rawDt, title, frameDt, isPlaying && !document.hidden);
      else renderer.render(sim, rawDt, title);

      if (now - lastHudPush > 65 || sim.status === 'victory' || sim.status === 'defeat' || sim.status === 'card_draft') {
        lastHudPush = now;
        const currentSnap = sim.getSnapshot();
        setSnap(currentSnap);

        // Save gold / stars / endless records once per run end
        if (currentSnap.status === 'victory' || currentSnap.status === 'defeat') {
          const resultKey = `${currentSnap.mode}-${currentSnap.stageId}-${currentSnap.time.toFixed(2)}-${currentSnap.status}`;
          if (savedResultKeyRef.current !== resultKey) {
            savedResultKeyRef.current = resultKey;
            setArmory((prev) => {
              const nextStars = { ...prev.stageStars };
              let highest = prev.highestUnlocked;
              if (currentSnap.mode === 'campaign' && currentSnap.status === 'victory') {
                nextStars[currentSnap.stageId] = Math.max(nextStars[currentSnap.stageId] ?? 0, currentSnap.stars);
                highest = Math.max(highest, Math.min(CAMPAIGN_STAGES.length, currentSnap.stageId + 1));
              }
              return {
                ...prev,
                gold: prev.gold + currentSnap.goldEarned,
                stageStars: nextStars,
                highestUnlocked: highest,
                endlessBestWave:
                  currentSnap.mode === 'endless'
                    ? Math.max(prev.endlessBestWave, currentSnap.wave)
                    : prev.endlessBestWave,
                endlessBestKills:
                  currentSnap.mode === 'endless'
                    ? Math.max(prev.endlessBestKills, currentSnap.kills)
                    : prev.endlessBestKills,
              };
            });
          }
        }
      }

      // Cull expired callouts
      setCallouts((prev) => {
        if (prev.length === 0) return prev;
        const fresh = prev.filter((c) => now - c.born < 900);
        return fresh.length === prev.length ? prev : fresh;
      });
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', pauseWhenHidden);
      input.dispose();
      renderer.dispose();
      rendererRef.current = null;
      inputRef.current = null;
    };
  }, [seedTitleBackdrop]);

  const startStage = (stageId: number) => {
    soundRef.current.unlock();
    // Browsing the map must not change the current run or its retry settings.
    const options = draft ?? { rank, blitz, pureMode };
    if (draft) {
      setRank(draft.rank);
      setPureMode(draft.pureMode);
      choosePace(draft.blitz);
    }
    const stage = atRank(getStageById(stageId), options.rank);
    savedResultKeyRef.current = '';
    simRef.current.startCampaignStage(stage, armoryRef.current, options.pureMode, options.blitz);
    setDraft(null);
    setArmoryOpen(false);
    setPaused(false);
    setScreen('playing');
    setCallouts([]);
    setSnap(simRef.current.getSnapshot());
  };

  const startEndless = useCallback(() => {
    soundRef.current.unlock();
    savedResultKeyRef.current = '';
    simRef.current.startEndless(armoryRef.current, blitz);
    setDraft(null);
    setArmoryOpen(false);
    setPaused(false);
    setScreen('playing');
    setCallouts([]);
    setSnap(simRef.current.getSnapshot());
  }, [blitz]);

  const goTitle = useCallback(() => {
    setPaused(false);
    setDraft(null);
    setArmoryOpen(false);
    setScreen('title');
    setCallouts([]);
    seedTitleBackdrop();
  }, [seedTitleBackdrop]);

  const handleBuyUpgrade = useCallback((key: keyof ArmoryUpgrades) => {
    soundRef.current.unlock();
    setArmory((prev) => purchaseUpgrade(prev, key));
  }, []);

  const totalStars = useMemo(
    () => Object.values(armory.stageStars).reduce((sum, s) => sum + s, 0),
    [armory.stageStars],
  );

  const nextStageId = Math.min(CAMPAIGN_STAGES.length, Math.max(1, armory.highestUnlocked));
  const hasNextStage = snap.mode === 'campaign' && snap.stageId < CAMPAIGN_STAGES.length;

  return (
    <main className="app-shell">
      <div className="side-frame side-left" aria-hidden="true">
        <div className="side-plaque">
          <span className="side-eyebrow">VERTICAL VANGUARD</span>
          <p className="side-tip">
            Shoot <strong>red gates</strong> to flip them blue. Shatter <strong>weapon barrels</strong> early to snowball your squad.
          </p>
        </div>
      </div>

      <section className="battle-viewport" ref={viewportRef} aria-label="Game battlefield">
        <div className="callout-layer" aria-hidden="true">
          {callouts.map((c) => (
            <span
              key={c.id}
              className="floating-callout"
              style={{ left: `${c.xPct}%`, top: `${c.yPct}%`, color: c.color }}
            >
              {c.text}
            </span>
          ))}
        </div>

        {screen === 'title' && (
          <TitleScreen
            blitz={blitz}
            onToggleBlitz={() => choosePace(!blitz)}
            rank={rank}
            pureMode={pureMode}
            armory={armory}
            nextStageId={nextStageId}
            totalStars={totalStars}
            onPlayCampaign={() => startStage(nextStageId)}
            onOpenStages={openStages}
            onPlayEndless={startEndless}
            onOpenArmory={() => setArmoryOpen(true)}
            onToggleControlMode={() =>
              setArmory((p) => ({ ...p, controlMode: p.controlMode === 'drag' ? 'direct' : 'drag' }))
            }
          />
        )}

        {screen === 'playing' && (
          <HUD
            blitz={simRef.current.blitz}
            snap={snap}
            muted={armory.muted}
            onToggleMute={() => setArmory((p) => ({ ...p, muted: !p.muted }))}
            onPause={() => {
              if (snap.status === 'playing') setPaused(true);
            }}
            onOverdrive={() => simRef.current.triggerOverdrive()}
          />
        )}
      </section>

      <div className="side-frame side-right" aria-hidden="true">
        <div className="side-plaque">
          <span className="side-eyebrow">FIELD CONTROLS</span>
          <ul className="side-keys">
            <li><kbd>A</kbd> / <kbd>D</kbd> or Drag — Steer Squad</li>
            <li><kbd>Space</kbd> — Volley + Shield</li>
            <li><kbd>Esc</kbd> — Pause</li>
          </ul>
          {armory.endlessBestWave > 0 && (
            <div className="side-record">
              Endless Best: <strong>Wave {armory.endlessBestWave}</strong> ({armory.endlessBestKills} slain)
            </div>
          )}
        </div>
      </div>

      {draft && <StageSelectModal
        blitz={draft.blitz}
        onToggleBlitz={() => setDraft({ ...draft, blitz: !draft.blitz })}
        open
        armory={armory}
        rank={draft.rank}
        onRank={rank => setDraft({ ...draft, rank })}
        pureMode={draft.pureMode}
        onTogglePure={() => setDraft({ ...draft, pureMode: !draft.pureMode })}
        onSelectStage={startStage}
        onClose={() => setDraft(null)}
      />}

      <ArmoryModal
        open={armoryOpen}
        blitz={blitz}
        armory={armory}
        onBuy={handleBuyUpgrade}
        onClose={() => setArmoryOpen(false)}
      />

      <PauseModal
        open={screen === 'playing' && paused && !draft && snap.status === 'playing'}
        snap={snap}
        blitz={blitz}
        onResume={() => setPaused(false)}
        onRestart={() => (snap.mode === 'endless' ? startEndless() : startStage(snap.stageId))}
        onOpenStages={openStages}
        onTitle={goTitle}
      />

      <CardDraftModal
        open={screen === 'playing' && snap.status === 'card_draft'}
        wave={snap.wave}
        options={snap.draftOptions}
        onPick={(perkId) => {
          simRef.current.pickEndlessPerk(perkId);
          setSnap(simRef.current.getSnapshot());
        }}
      />

      <ResultModal
        blitz={blitz}
        open={screen === 'playing' && (snap.status === 'victory' || snap.status === 'defeat') && !armoryOpen}
        snap={snap}
        hasNextStage={hasNextStage}
        onNextStage={() => startStage(snap.stageId + 1)}
        onRetry={() => (snap.mode === 'endless' ? startEndless() : startStage(snap.stageId))}
        onOpenArmory={() => setArmoryOpen(true)}
        onTitle={goTitle}
      />
    </main>
  );
}
