/** The browser's own install window (Chrome, Edge, Samsung Internet); not every browser offers one. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offered: InstallPromptEvent | null = null;

/** Call at start: the browser offers the window once, early, and it must be kept for the button. */
export function watchInstall(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offered = e as InstallPromptEvent;
  });
  window.addEventListener('appinstalled', () => (offered = null));
}

export function canInstall(): boolean {
  return offered !== null;
}

/** Opens the browser's install window (once per offer); true when the player agreed. */
export async function install(): Promise<boolean> {
  const event = offered;
  if (!event) return false;
  offered = null;
  await event.prompt();
  return (await event.userChoice).outcome === 'accepted';
}

/** The game already runs from its icon. */
export function runsInstalled(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';

/** Which "add it by hand" steps fit. An iPad says it is a Mac, but Macs have no touch screen. */
export function installPlatform(userAgent = navigator.userAgent, touchPoints = navigator.maxTouchPoints): InstallPlatform {
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) return 'ios';
  return /Android/.test(userAgent) ? 'android' : 'desktop';
}
