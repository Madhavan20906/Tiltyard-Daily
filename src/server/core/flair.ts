import { context, reddit } from '@devvit/web/server';

export async function setStreakFlair(
  username: string,
  streak: number,
  isArchitect: boolean,
): Promise<void> {
  try {
    const base = streak <= 1 ? '🎱 Tiltyard Daily' : `🎱 ${streak}-day streak`;
    const text = isArchitect ? `${base} · Architect` : base;
    await reddit.setUserFlair({
      subredditName: context.subredditName,
      username,
      text,
      backgroundColor: '#173528',
      textColor: 'light',
    });
    console.log(`[tiltyarddaily] event: user flair for ${username} = "${text}"`);
  } catch (err) {
    console.error('[tiltyarddaily] flair error', err);
  }
}
