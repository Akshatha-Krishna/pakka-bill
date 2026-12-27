import { describe, expect, it, vi } from 'vitest';
import swSource from '../../public/sw.js?raw';
import mainSource from '../main.tsx?raw';

const SCOPE = 'https://example.test/pakka-bill/';
const SW_URL = `${SCOPE}sw.js`;
const CURRENT_CACHE = 'pakka-bill-v2';

const HTML_V2 = [
  '<!doctype html>',
  '<script type="module" src="./assets/index-new.js"></script>',
  '<link rel="stylesheet" href="./assets/index-new.css">',
].join('\n');

const HTML_V3 = [
  '<!doctype html>',
  '<script type="module" src="./assets/index-newer.js"></script>',
  '<link rel="stylesheet" href="./assets/index-newer.css">',
].join('\n');

type RequestLike = {
  url: string;
  method: string;
  mode: string;
};

class FakeCache {
  readonly entries = new Map<string, Response>();

  constructor(private readonly baseUrl: string) {}

  private key(input: string | URL | RequestLike): string {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    return new URL(raw, this.baseUrl).href;
  }

  async put(
    input: string | URL | RequestLike,
    response: Response,
  ): Promise<void> {
    this.entries.set(this.key(input), response.clone());
  }

  async match(
    input: string | URL | RequestLike,
  ): Promise<Response | undefined> {
    const response = this.entries.get(this.key(input));
    return response?.clone();
  }
}

class FakeCaches {
  private readonly stores = new Map<string, FakeCache>();

  constructor(private readonly baseUrl: string) {}

  async open(name: string): Promise<FakeCache> {
    let cache = this.stores.get(name);
    if (!cache) {
      cache = new FakeCache(this.baseUrl);
      this.stores.set(name, cache);
    }
    return cache;
  }

  async keys(): Promise<string[]> {
    return Array.from(this.stores.keys());
  }

  async delete(name: string): Promise<boolean> {
    return this.stores.delete(name);
  }
}

function makeResponse(
  body: string,
  init: ResponseInit = {},
): Response {
  const response = new Response(body, init);
  Object.defineProperty(response, 'type', { value: 'basic' });
  return response;
}

type WorkerEnvironment = {
  worker: {
    self: {
      skipWaiting: ReturnType<typeof vi.fn>;
      clients: { claim: ReturnType<typeof vi.fn> };
    };
    listeners: Map<string, Array<(event: unknown) => void>>;
  };
  caches: FakeCaches;
  fetch: ReturnType<typeof vi.fn>;
  routes: Map<string, string>;
  state: { online: boolean };
  fetchCalls: Array<{ url: string; init?: RequestInit }>;
};

function createWorkerEnvironment(): WorkerEnvironment {
  const routes = new Map<string, string>();
  const html = HTML_V2;
  const css = [
    '@font-face {',
    "  font-family: 'Test';",
    "  src: url('./font-test.woff2') format('woff2');",
    '}',
  ].join('\n');
  for (const file of [
    'index.html',
    'manifest.webmanifest',
    'favicon.svg',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png',
  ]) {
    routes.set(new URL(file, SCOPE).href, file === 'index.html' ? html : file);
  }
  routes.set(SCOPE, html);
  routes.set(`${SCOPE}assets/index-new.js`, 'console.log("new");');
  routes.set(`${SCOPE}assets/index-new.css`, css);
  routes.set(`${SCOPE}assets/font-test.woff2`, 'font-bytes');

  const state = { online: true };
  const fetchCalls: Array<{ url: string; init?: RequestInit }> = [];
  const fetch = vi.fn(async (input: string | URL | RequestLike, init?: RequestInit) => {
    const raw =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
    const url = new URL(raw, SCOPE).href;
    fetchCalls.push({ url, init });
    if (!state.online) {
      throw new TypeError('Failed to fetch');
    }
    const body = routes.get(url);
    if (body === undefined) {
      return makeResponse('', { status: 404 });
    }
    return makeResponse(body, {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  });

  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const self = {
    location: new URL(SW_URL),
    registration: { scope: SCOPE },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      const existing = listeners.get(type) ?? [];
      existing.push(listener);
      listeners.set(type, existing);
    },
  };
  const caches = new FakeCaches(SW_URL);

  const run = new Function(
    'self',
    'caches',
    'fetch',
    'Response',
    'URL',
    'TextEncoder',
    swSource,
  );
  run(self, caches, fetch, Response, URL, TextEncoder);

  return { worker: { self, listeners }, caches, fetch, routes, state, fetchCalls };
}

async function dispatchLifecycle(
  env: WorkerEnvironment,
  type: 'install' | 'activate',
): Promise<void> {
  const pending: Array<Promise<unknown>> = [];
  for (const listener of env.worker.listeners.get(type) ?? []) {
    listener({
      waitUntil: (promise: Promise<unknown>) => pending.push(promise),
    });
  }
  await Promise.all(pending);
}

async function dispatchFetch(
  env: WorkerEnvironment,
  url: string,
  mode: 'navigate' | 'cors' = 'cors',
): Promise<Response> {
  let responded: Promise<Response> | undefined;
  const event = {
    request: { url, method: 'GET', mode } satisfies RequestLike,
    respondWith: (promise: Promise<Response>) => {
      responded = Promise.resolve(promise);
    },
  };
  for (const listener of env.worker.listeners.get('fetch') ?? []) {
    listener(event);
  }
  if (!responded) {
    throw new Error('Fetch event was not handled');
  }
  return responded;
}

describe('service worker updates and offline use', () => {
  it('uses a newer cache version than the original v1 cache', () => {
    expect(swSource).toContain("const CACHE_NAME = 'pakka-bill-v2';");
    expect(CURRENT_CACHE).toBe('pakka-bill-v2');
    expect(swSource).toContain("cache: 'no-store'");
    expect(mainSource).toContain("updateViaCache: 'none'");
    expect(mainSource).toContain('registration.update()');
  });

  it('precaches the updated app and removes old app caches without touching other apps', async () => {
    const env = createWorkerEnvironment();
    const oldCache = await env.caches.open('pakka-bill-v1');
    await oldCache.put(
      `${SCOPE}assets/index-old.js`,
      makeResponse('console.log("old");'),
    );
    const otherApp = await env.caches.open('another-app-cache');
    await otherApp.put('https://example.test/other/app.js', makeResponse('other'));

    await dispatchLifecycle(env, 'install');
    expect(env.worker.self.skipWaiting).toHaveBeenCalledTimes(1);
    expect(await env.caches.keys()).toContain('pakka-bill-v1');

    await dispatchLifecycle(env, 'activate');
    expect(env.worker.self.clients.claim).toHaveBeenCalledTimes(1);
    expect(env.caches.keys()).not.toContain('pakka-bill-v1');
    expect(await env.caches.keys()).toContain(CURRENT_CACHE);
    expect(await env.caches.keys()).toContain('another-app-cache');

    const current = await env.caches.open(CURRENT_CACHE);
    const cachedUrls = Array.from(current.entries.keys());
    expect(cachedUrls).toContain(SCOPE);
    expect(cachedUrls).toContain(`${SCOPE}assets/index-new.js`);
    expect(cachedUrls).toContain(`${SCOPE}assets/index-new.css`);
    expect(cachedUrls).toContain(`${SCOPE}assets/font-test.woff2`);
    expect(cachedUrls).not.toContain(`${SCOPE}assets/index-old.js`);

    env.state.online = false;
    const navigation = await dispatchFetch(env, SCOPE, 'navigate');
    expect(await navigation.text()).toContain('./assets/index-new.js');
    const asset = await dispatchFetch(env, `${SCOPE}assets/index-new.js`);
    expect(await asset.text()).toBe('console.log("new");');
    const oldAsset = await dispatchFetch(env, `${SCOPE}assets/index-old.js`);
    expect(oldAsset.status).toBe(504);
  });

  it('fetches fresh HTML for returning users and keeps it available offline afterwards', async () => {
    const env = createWorkerEnvironment();
    await dispatchLifecycle(env, 'install');
    await dispatchLifecycle(env, 'activate');

    env.routes.set(`${SCOPE}assets/index-newer.js`, 'console.log("newer");');
    env.routes.set(`${SCOPE}assets/index-newer.css`, 'body { color: black; }');
    env.routes.set(SCOPE, HTML_V3);
    env.routes.set(`${SCOPE}index.html`, HTML_V3);

    const onlineNavigation = await dispatchFetch(env, SCOPE, 'navigate');
    expect(await onlineNavigation.text()).toContain('./assets/index-newer.js');
    expect(env.fetchCalls.at(-1)?.init).toMatchObject({ cache: 'no-store' });

    const current = await env.caches.open(CURRENT_CACHE);
    expect(
      await (await current.match(`${SCOPE}index.html`))?.text(),
    ).toContain('./assets/index-newer.js');

    env.state.online = false;
    const offlineNavigation = await dispatchFetch(env, SCOPE, 'navigate');
    expect(await offlineNavigation.text()).toContain('./assets/index-newer.js');
  });
});
