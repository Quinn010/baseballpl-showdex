/**
 * @file `main.ts`
 * @author Keith Choison <keith@tize.io>
 * @since 0.1.0
 */

import { env } from '@showdex/utils/core';
import { logger, wtf } from '@showdex/utils/debug';
import { detectClassicHost, detectPreactHost } from '@showdex/utils/host';

const l = logger('@showdex/main');

l.debug('Starting', env('build-name', 'showdex'));

// first gotta make sure we're in Showdown
if (
  typeof window?.Dex?.gen !== 'number'
    || typeof window.Dex.forGen !== 'function'
    || (
      typeof window.app?.receive !== 'function'
        && typeof window.PS?.startTime !== 'number'
    )
) {
  l.error(
    'main may have executed too fast or we\'re not in Showdown anymore...',
    '\n', 'window.Dex', '(typeof)', wtf(window?.Dex), window?.Dex,
    '\n', 'window.app', '(typeof)', wtf(window?.app), window?.app,
    '\n', 'window.PS', '(typeof)', wtf(window?.PS), window?.PS,
  );

  throw new Error('Showdex attempted to start in an unsupported website.');
}

// not sure when we'll run into this, but it's entirely possible now that standalone builds are a thing
if (window.__SHOWDEX_INIT) {
  l.error(
    'yo dawg I heard you wanted Showdex with your Showdex',
    '\n', '__SHOWDEX_INIT', window.__SHOWDEX_INIT,
    '\n', '__SHOWDEX_HOST', window.__SHOWDEX_HOST,
    '\n', 'BUILD_NAME', env('build-name'),
  );

  throw new Error('Another Showdex tried to load despite one already being loaded.');
}

// basically using this as a Showdex init mutex lock lol
window.__SHOWDEX_INIT = env('build-name', 'showdex');

// determine if we're in that new new preact mode or nahhhhh
// ("new" at the time of me writing this on 2025/08/08, anyway)
window.__SHOWDEX_HOST = (detectPreactHost(window) && 'preact')
  || (detectClassicHost(window) && 'classic')
  || null;

// note: don't inline await, otherwise, there'll be a race condition with the login
// (also makes the Hellodex not appear immediately when Showdown first opens)
void (async () => {
  const { startShowdex } = await import(/* webpackChunkName: "showdex-app" */ './bootstrap');
  await startShowdex();
})();
