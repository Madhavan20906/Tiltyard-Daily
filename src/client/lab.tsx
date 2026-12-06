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
import { Tutorial } from './screens/Tutorial.tsx';
import { Hub } from './screens/Hub.tsx';
import { Leaderboard } from './screens/Leaderboard.tsx';
import { Stats } from './screens/Stats.tsx';
import { Workshop } from './screens/Workshop.tsx';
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

// Placeholder snoovatar so avatar placement can be checked without Reddit.
const LAB_AVATAR = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><circle cx='10' cy='10' r='10' fill='#FF4500'/><circle cx='10' cy='8' r='4' fill='white'/></svg>")}`;

const STATS = { solved: 23, threeStars: 9, streak: 6, maxStreak: 11, boardsBuilt: 2, architect: true, lastDay: day };
const NAMES = ['marble_mason', 'tiltsmith', 'demo_player', 'walnut_wizard', 'par_for_course', 'brassknob', 'u_rolling', 'felt_tip', 'sinkhole_sam', 'gravity_gal', 'oak_and_awe', 'ebony_ivory'];

// Serve canned /api responses so data-fetching screens render without a server.
const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = String(input instanceof Request ? input.url : input);
  const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { 'Content-Type': 'application/json' } });
  if (url.includes('/api/hub')) {
    const days = Array.from({ length: Math.min(day, 9) }, (_, i) => {
      const n = day - 1 - i; const g = boardFor(n);
      return { day: n, label: labelForDay(n), code: g.code, par: g.par, solvers: 1400 - i * 90, postId: `t3_d${n}`, ...(i % 3 !== 2 ? { yourStars: (3 - (i % 3)) as 1 | 2 | 3 } : {}) };
    });
    const boards = NAMES.slice(0, 6).map((a, i) => { const g = boardFor(i + 1); return { id: `b${i}`, title: ['The Long Hallway', 'Four Corners', 'Pit Stop', 'Ebony Spiral', 'Brass Tacks', 'Two-Step'][i]!, author: a, par: g.par, likes: 120 - i * 17, code: g.code, postId: `t3_b${i}`, authorAvatar: LAB_AVATAR }; });
    return json({ status: 'ok', today: day - 1, days, topBoards: boards, newBoards: [...boards].reverse() });
  }
  if (url.includes('/api/leaderboard')) {
    const rows = NAMES.map((u, i) => ({ rank: i + 1, username: u, tilts: 5 + Math.floor(i / 3), timeMs: 31_000 + i * 6_500 }));
    return json({ status: 'ok', rows, me: { rank: 41, username: 'demo_player', tilts: 7, timeMs: 74_000 } });
  }
  if (url.includes('/api/')) return json({ status: 'ok', liked: true, likes: 1, boardId: 'b9', postId: 't3_x', par: 6 });
  return realFetch(input, init);
};

function App() {
  if (view === 'woods') return <Woods />;
  if (view === 'tutorial') return <Tutorial onDone={() => {}} onSkip={() => {}} />;
  if (view === 'hub') return <Hub onPlay={() => {}} onBuild={() => {}} marbles={5136} stats={STATS} />;
  if (view === 'leaderboard') return <Leaderboard puzzleKey={`d${day}`} username="demo_player" onBack={() => {}} />;
  if (view === 'stats') return <div style={{ padding: 20 }}><Stats stats={STATS} /></div>;
  if (view === 'workshop') return <Workshop onBack={() => {}} />;
  const g = boardFor(day);
  const title = `Tiltyard Daily #${day + 1}`;
  const subtitle = formatDay(day);
  (window as unknown as { __solution: string }).__solution = g.path;
  if (view === 'play') {
    return <Play puzzle={g.puzzle} par={g.par} title={title} subtitle={subtitle} day={day} onComplete={() => {}} onBack={() => {}} onLeaderboard={() => {}} onHowTo={() => {}} />;
  }
  return (
    <Result
      result={{ tilts: g.par + 1, timeMs: 74_000, stars: 2, undos: 0, hints: parseInt(params.get('hints') ?? '0', 10), shared: false, rank: 41 }}
      community={{ solvers: 1284, parHitters: 503, marbles: 3100, first: 'marble_mason' }}
      histogram={{ [g.par - 1]: 40, [g.par]: 463, [g.par + 1]: 380, [g.par + 2]: 210, [g.par + 3]: 120, [g.par + 4]: 71 }}
      puzzle={{ key: `d${day}`, kind: 'daily', code: g.code, par: g.par, title, subtitle, day }}
      msUntilNext={5 * 3600_000 + 12 * 60_000}
      onShare={async () => {}}
      onLeaderboard={() => {}}
      onPick={() => {}}
      onBuild={() => {}}
      onPractice={() => {}}
      pick={{ title: 'The Long Hallway', author: 'tiltsmith' }}
      username="demo_player"
      streak={{ current: 6, best: 11 }}
      join={{ subreddit: 'tiltyarddaily_dev', onJoin: async () => true }}
    />
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
