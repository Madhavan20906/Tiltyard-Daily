// Design Lab: dev-only harness (not in the production build) that renders real
// components with sample boards. Open /src/client/lab.html?view=woods|play|result&day=N
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { generate } from '../shared/generator.ts';
import { specForDay, seedForDay, labelForDay, formatDay } from '../shared/daily.ts';
import { initialState } from '../shared/engine.ts';
import { Board } from './components/Board.tsx';
import { Play } from './screens/Play.tsx';
import { Result } from './screens/Result.tsx';
import { WOOD_LABEL, woodForDay, type WoodSpecies } from './lib/wood.ts';
import './index.css';

const params = new URLSearchParams(location.search);
const view = params.get('view') ?? 'woods';
const day = parseInt(params.get('day') ?? '3', 10);

function boardFor(n: number) {
  const g = generate(specForDay(n), seedForDay(n), 1500);
  if (!g) throw new Error(`no board for day ${n}`);
  return g;
}

function Woods() {
  const species: (WoodSpecies | number)[] = [0, 1, 2, 3, 4, 5, 6, 'ash'];
  return (
    <div className="scroll-y" style={{ height: '100dvh', padding: 20 }}>
      <h1 style={{ fontFamily: 'var(--font-display)', color: 'var(--brass-100)', margin: '0 0 16px' }}>Design Lab · Woods</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
        {species.map(s => {
          const n = typeof s === 'number' ? s : 2;
          const wood = typeof s === 'number' ? woodForDay(s) : s;
          const g = boardFor(n);
          return (
            <figure key={String(s)} style={{ margin: 0 }}>
              <div style={{ height: 260 }}>
                <Board puzzle={g.puzzle} state={initialState(g.puzzle)} tiltDir={null} moves={[]} onSwipe={() => {}} onUndo={() => {}} onRestart={() => {}} locked={false} reducedMotion wood={wood} />
              </div>
              <figcaption style={{ textAlign: 'center', fontSize: 13, color: 'var(--muted-text)', marginTop: 6 }}>
                {WOOD_LABEL[wood]} · {typeof s === 'number' ? labelForDay(s) : 'Community'}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </div>
  );
}

function App() {
  if (view === 'woods') return <Woods />;
  const g = boardFor(day);
  const title = `Tiltyard #${day}`;
  const subtitle = formatDay(day);
  (window as unknown as { __solution: string }).__solution = g.path;
  if (view === 'play') {
    return <Play puzzle={g.puzzle} par={g.par} title={title} subtitle={subtitle} day={day} onComplete={() => {}} onBack={() => {}} onLeaderboard={() => {}} onHowTo={() => {}} />;
  }
  return (
    <Result
      result={{ tilts: g.par + 1, timeMs: 74_000, stars: 2, undos: 0, hints: 0, shared: false, rank: 41 }}
      community={{ solvers: 1284, parHitters: 503, marbles: 3100, first: 'marble_mason' }}
      histogram={{ [g.par - 1]: 40, [g.par]: 463, [g.par + 1]: 380, [g.par + 2]: 210, [g.par + 3]: 120, [g.par + 4]: 71 }}
      puzzle={{ key: `d${day}`, kind: 'daily', code: g.code, par: g.par, title, subtitle, day }}
      msUntilNext={5 * 3600_000 + 12 * 60_000}
      onShare={async () => {}}
      onLeaderboard={() => {}}
      onPick={() => {}}
      onBuild={() => {}}
      pick={{ title: 'The Long Hallway', author: 'tiltsmith' }}
      username="demo_player"
    />
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
