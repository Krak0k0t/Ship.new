export const CRAZYGAMES_SITELOCK_MESSAGE = 'This game is available only on CrazyGames';

export function isCrazyGamesHostAllowed(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!normalized || normalized.startsWith('.')) {
    return false;
  }

  return (
    normalized === 'crazygames.com' ||
    normalized.endsWith('.crazygames.com') ||
    normalized === 'localhost' ||
    normalized === '127.0.0.1'
  );
}

export function enforceCrazyGamesSitelock(hostname: string, doc: Document): void {
  if (isCrazyGamesHostAllowed(hostname)) {
    return;
  }

  const body = doc.body;
  if (body) {
    const container = doc.createElement('div');
    container.setAttribute('role', 'alert');
    container.style.minHeight = '100vh';
    container.style.display = 'flex';
    container.style.alignItems = 'center';
    container.style.justifyContent = 'center';
    container.style.padding = '24px';
    container.style.backgroundColor = '#060916';
    container.style.color = '#F5EAD2';
    container.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    container.style.fontSize = '20px';
    container.style.fontWeight = '600';
    container.style.textAlign = 'center';
    container.textContent = CRAZYGAMES_SITELOCK_MESSAGE;

    body.replaceChildren(container);
  }

  throw new Error(CRAZYGAMES_SITELOCK_MESSAGE);
}
