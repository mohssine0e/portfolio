import type { CSSProperties } from 'react';
import { githubUsername, useGitHubStats } from '../hooks/useGitHubStats';
import { Icon } from './Icon';
import { TerminalSection } from './TerminalSection';

const LANG_COLORS: Record<string, string> = {
  Java: '#f89820',
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  PHP: '#777bb4',
  Python: '#3776ab',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Dockerfile: '#384d54',
  'C++': '#f34b7d',
  C: '#555555',
  Blade: '#f7523f',
  Vue: '#41b883',
  Go: '#00add8',
};

function timeAgo(iso: string): string {
  const seconds = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [30, 'day'],
    [12, 'month'],
    [Number.POSITIVE_INFINITY, 'year'],
  ];
  let value = seconds;
  let label = 'second';
  for (const [size, name] of units) {
    if (value < size) {
      label = name;
      break;
    }
    value = Math.floor(value / size);
    label = name;
  }
  const rounded = Math.max(1, value);
  return `${rounded} ${label}${rounded === 1 ? '' : 's'} ago`;
}

function JsonRow({ k, value, last = false }: { k: string; value: string | number; last?: boolean }) {
  return (
    <p>
      <span className="text-accent">&quot;{k}&quot;</span>
      <span className="text-ink-mute">: </span>
      {typeof value === 'number' ? (
        <span className="text-ink">{value}</span>
      ) : (
        <span className="text-ink">&quot;{value}&quot;</span>
      )}
      {!last && <span className="text-ink-mute">,</span>}
    </p>
  );
}

/**
 * Live GitHub snapshot fetched from the public API at runtime. Hides itself
 * when the API is unreachable or rate-limited, so it can never break the page.
 */
export function GitHubActivity({ githubUrl }: { githubUrl: string }) {
  const username = githubUsername(githubUrl);
  const state = useGitHubStats(username);

  if (state.status !== 'ready') return null;

  const { stats } = state;
  const totalLangRepos = stats.languages.reduce((sum, l) => sum + l.count, 0) || 1;

  return (
    <TerminalSection
      id="github"
      label="04.2 — Open Source"
      title="GitHub activity"
      command={`curl -s api.github.com/users/${username}`}
      exitLine={`live from the GitHub API · cached for 30 minutes`}
    >
      <div className="grid gap-5 md:grid-cols-[0.9fr_1.1fr]">
        <div className="spotlight-parent relative z-0 overflow-hidden rounded-xl border border-line bg-bg-tint p-5 sm:p-6">
          <span className="spotlight" />
          <p className="mb-2 font-mono text-xs text-ink-mute">
            <span className="text-accent">$</span> curl -s api.github.com/users/{username}
          </p>
          <div className="rounded-lg border border-line bg-bg p-4 font-mono text-[0.82rem] leading-relaxed">
            <p className="text-ink-mute">{'{'}</p>
            <div className="space-y-1 pl-4">
              <JsonRow k="public_repos" value={stats.publicRepos} />
              <JsonRow k="total_stars" value={stats.stars} />
              <JsonRow k="followers" value={stats.followers} />
              <JsonRow k="top_language" value={stats.languages[0]?.name ?? '—'} last />
            </div>
            <p className="text-ink-mute">{'}'}</p>
          </div>

          {stats.languages.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 font-mono text-xs font-semibold tracking-widest text-ink-mute uppercase">
                <span className="text-accent"># </span>languages
              </p>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-bg">
                {stats.languages.map((l) => (
                  <span
                    key={l.name}
                    title={`${l.name} (${l.count})`}
                    style={{
                      width: `${(l.count / totalLangRepos) * 100}%`,
                      backgroundColor: LANG_COLORS[l.name] ?? '#00e5a0',
                    }}
                  />
                ))}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.72rem] text-ink-soft">
                {stats.languages.map((l) => (
                  <span key={l.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: LANG_COLORS[l.name] ?? '#00e5a0' }}
                      aria-hidden="true"
                    />
                    {l.name} <span className="text-ink-mute">· {l.count}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="spotlight-parent relative z-0 overflow-hidden rounded-xl border border-line bg-bg-tint p-5 sm:p-6">
          <span className="spotlight" />
          <p className="mb-3 font-mono text-xs font-semibold tracking-widest text-ink-mute uppercase">
            <span className="text-accent"># </span>recently pushed
          </p>
          <ul className="space-y-2.5">
            {stats.repos.map((repo, i) => (
              <li key={repo.name}>
                <a
                  href={repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ '--i': i } as CSSProperties}
                  className="group block rounded-lg border border-transparent px-2.5 py-2 no-underline transition-colors hover:border-accent/40 hover:bg-bg-raised"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-mono text-sm font-medium text-accent group-hover:underline">
                      {repo.name}
                    </span>
                    <span className="shrink-0 font-mono text-[0.68rem] text-ink-mute">
                      {timeAgo(repo.pushed_at)}
                    </span>
                  </div>
                  {repo.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-ink-soft">{repo.description}</p>
                  )}
                  <div className="mt-1.5 flex items-center gap-3 font-mono text-[0.68rem] text-ink-mute">
                    {repo.language && (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: LANG_COLORS[repo.language] ?? '#00e5a0' }}
                          aria-hidden="true"
                        />
                        {repo.language}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      ★ {repo.stargazers_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Icon name="github" className="h-3 w-3" /> {repo.forks_count} forks
                    </span>
                  </div>
                </a>
              </li>
            ))}
          </ul>
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hv-icon mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-ink-soft no-underline transition-colors hover:text-accent"
          >
            <Icon name="external-link" className="h-3.5 w-3.5" /> view all repositories on GitHub
          </a>
        </div>
      </div>
    </TerminalSection>
  );
}
