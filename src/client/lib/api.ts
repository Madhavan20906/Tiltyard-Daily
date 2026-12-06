import type {
  InitResponse, CompleteRequest, CompleteResponse, LeaderboardResponse,
  PublishRequest, PublishResponse, HubResponse, ErrorResponse, HintResponse,
} from '../../shared/api.ts';

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : null,
  });
  return res.json() as Promise<T>;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path);
  return res.json() as Promise<T>;
}

export async function initPost(): Promise<InitResponse> {
  return get('/api/init');
}

export async function completeBoard(req: CompleteRequest): Promise<CompleteResponse> {
  return post('/api/complete', req);
}

export async function startBoard(key: string): Promise<void> {
  await post('/api/start', { key });
}

export async function getHint(key: string, moves: string): Promise<HintResponse | ErrorResponse> {
  return post('/api/hint', { key, moves });
}

export async function joinSubreddit(): Promise<{ status: 'ok' } | ErrorResponse> {
  return post('/api/subscribe');
}

export async function getLeaderboard(key: string): Promise<LeaderboardResponse> {
  return get(`/api/leaderboard?key=${encodeURIComponent(key)}`);
}

export async function shareResult(key: string): Promise<{ status: 'ok' } | ErrorResponse> {
  return post('/api/share', { key });
}

export async function publishBoard(req: PublishRequest): Promise<PublishResponse> {
  return post('/api/board/publish', req);
}

export async function likeBoard(id: string): Promise<{ liked: boolean; likes: number; status?: string; message?: string }> {
  return post('/api/board/like', { id });
}

export async function getHub(): Promise<HubResponse> {
  return get('/api/hub');
}

export async function markTutorialDone(): Promise<void> {
  await post('/api/tutorial-done');
}
