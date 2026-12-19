import { useEffect, useState } from 'react';

export interface GitHubRepo {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  fork: boolean;
}

export interface GitHubStats {
  login: string;
  publicRepos: number;
  followers: number;
  stars: number;
  languages: { name: string; count: number }[];
  repos: GitHubRepo[];
}

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; stats: GitHubStats };

const CACHE_TTL_MS = 30 * 60 * 1000;
const CACHE_KEY = 'gh-stats-v1';

function readCache(username: string): GitHubStats | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as { at: number; username: string; stats: GitHubStats };
    if (cached.username !== username || Date.now() - cached.at > CACHE_TTL_MS) return null;
    return cached.stats;
  } catch {
    return null;
  }
}

function writeCache(username: string, stats: GitHubStats) {
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), username, stats }));
  } catch {
    /* storage blocked */
  }
}

/** Username from a profile URL like https://github.com/mohssine0e, else 'mohssine0e'. */
export function githubUsername(profileUrl: string): string {
  try {
    const segment = new URL(profileUrl).pathname.replace(/^\/|\/$/g, '').split('/')[0];
    return segment || 'mohssine0e';
  } catch {
    return 'mohssine0e';
  }
}

/**
 * Public, unauthenticated GitHub stats. Fails silently (status: 'error') so
 * the section can hide itself when the API is rate-limited or offline.
 */
export function useGitHubStats(username: string): State {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const cached = readCache(username);
    if (cached) {
      setState({ status: 'ready', stats: cached });
      return;
    }

    const controller = new AbortController();
    const headers = { Accept: 'application/vnd.github+json' };

    Promise.all([
      fetch(`https://api.github.com/users/${username}`, { headers, signal: controller.signal }).then((r) => {
        if (!r.ok) throw new Error(`user ${r.status}`);
        return r.json() as Promise<{ login: string; public_repos: number; followers: number }>;
      }),
      fetch(
        `https://api.github.com/users/${username}/repos?per_page=100&sort=pushed&type=owner`,
        { headers, signal: controller.signal },
      ).then((r) => {
        if (!r.ok) throw new Error(`repos ${r.status}`);
        return r.json() as Promise<GitHubRepo[]>;
      }),
    ])
      .then(([user, repos]) => {
        if (cancelled) return;
        const owned = repos.filter((r) => !r.fork);
        const langCounts = new Map<string, number>();
        for (const r of owned) {
          if (r.language) langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
        }
        const stats: GitHubStats = {
          login: user.login,
          publicRepos: user.public_repos,
          followers: user.followers,
          stars: owned.reduce((sum, r) => sum + r.stargazers_count, 0),
          languages: [...langCounts.entries()]
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 6),
          repos: owned.slice(0, 4),
        };
        setState({ status: 'ready', stats });
        writeCache(username, stats);
      })
      .catch(() => {
        if (!cancelled) setState({ status: 'error' });
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [username]);

  return state;
}
