export function getReviewUrl(googleLink: string | null | undefined) {
  if (!googleLink) return null;

  try {
    const url = new URL(googleLink);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

    if (url.hostname === 'g.page' && /^\/r\/[\w-]+\/review\/?$/.test(url.pathname)) {
      return url.origin + url.pathname;
    }

    let placeId: string | null | undefined;
    if (url.hostname === 'search.google.com' && url.pathname === '/local/writereview') {
      placeId = url.searchParams.get('placeid');
    }

    if (url.hostname === 'www.google.com' && url.pathname === '/maps/place/') {
      const query = url.searchParams.get('q');
      if (query?.startsWith('place_id:')) placeId = query.slice('place_id:'.length);
    }

    if (placeId && /^[\w-]+$/.test(placeId)) {
      return 'https://search.google.com/local/writereview?placeid=' + placeId;
    }
  } catch {
    return null;
  }

  return null;
}
