// Pure text for the pinned daily results comment (no Reddit imports, so it can be unit-tested).

const MEDALS = ['🥇', '🥈', '🥉'];

function formatTime(ms: number | null): string {
  if (ms === null) return 'time unverified';
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

/** Builds the recap text for day n from what is stored; exported for the self-check test. */
export function recapText(args: {
  n: number; par: number; solvers: number; parHitters: number;
  top: Array<{ username: string; tilts: number; timeMs: number | null; hinted: boolean }>;
  histogram: Record<string, number>; nextPostId?: string;
}): string {
  const { n, par, solvers, parHitters, top, histogram, nextPostId } = args;
  const lines = [`**Tiltyard Daily #${n + 1} — final results**`, ''];
  if (solvers === 0) {
    lines.push('Nobody sank every marble on this one. It stays playable from the Yard\'s archive.');
  } else {
    const pct = Math.round((parHitters / solvers) * 100);
    lines.push(`${solvers.toLocaleString('en-US')} ${solvers === 1 ? 'player' : 'players'} solved it · ${pct}% hit par ${par} without hints`);
    const common = Object.entries(histogram).sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))[0];
    if (common) lines.push(`Most common score: ${common[0]} tilts`);
    lines.push('');
    top.forEach((r, i) => {
      lines.push(`${MEDALS[i]} u/${r.username} — ${r.tilts} tilts · ${formatTime(r.timeMs)}${r.hinted ? ' · 💡 hinted' : ''}`);
    });
    lines.push('', '_Ranked by solves without hints first, then fewest tilts, then fastest server-timed solve._');
  }
  if (nextPostId) lines.push('', `Today's board is up: https://www.reddit.com/comments/${nextPostId.replace(/^t3_/, '')}/`);
  return lines.filter(Boolean).join('\n\n'); // Reddit merges single newlines into one paragraph
}

