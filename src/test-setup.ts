// Node 25+ defines its own global `localStorage`/`sessionStorage`, which are undefined unless
// Node is started with --localstorage-file. They hide jsdom's working implementations,
// so point the globals back at jsdom's.
const jsdomWindow = (globalThis as { jsdom?: { window: Window } }).jsdom?.window;

if (jsdomWindow) {
	for (const key of ['localStorage', 'sessionStorage'] as const) {
		Object.defineProperty(globalThis, key, { configurable: true, value: jsdomWindow[key] });
	}
}
