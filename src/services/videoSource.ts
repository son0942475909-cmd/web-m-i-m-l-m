import { MEDIA_ORIGIN } from '../config/media.ts';

export type VideoSource =
  | { host: 'MP4'; open: string }
  | { host: 'Google Drive' | 'YouTube'; open: string; embed: string };

// Only our local MP4 directory, configured Cloudflare R2 media origin, or canonical URLs built from verified host + ID.
// Never put a pasted share link, embed markup or arbitrary domain in an iframe.
export function resolveVideo(raw: string): VideoSource | null {
  const link = raw.trim();
  if (/^\/videos\/[a-z\d][a-z\d._-]*\.mp4$/i.test(link)) return { host: 'MP4', open: link };
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const { hostname, pathname, searchParams } = url;
  if (
    url.origin === MEDIA_ORIGIN &&
    !link.includes('..') &&
    /^\/(?:Video|videos)\/[a-z\d][a-z\d._-]*\.mp4$/i.test(pathname)
  ) {
    return { host: 'MP4', open: url.origin + pathname };
  }
  if (hostname === 'drive.google.com') {
    const pathId = /^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/(?:view|preview|edit))?\/?$/.exec(pathname)?.[1];
    const id = pathId ?? (pathname === '/open' ? searchParams.get('id') : null);
    if (!id || !/^[\w-]{10,200}$/.test(id)) return null;
    const key = searchParams.get('resourcekey');
    const query = key && /^[\w-]{1,256}$/.test(key) ? '?resourcekey=' + key : '';
    const base = 'https://drive.google.com/file/d/' + id;
    return { host: 'Google Drive', embed: base + '/preview' + query, open: base + '/view' + query };
  }
  let id: string | null | undefined;
  if (hostname === 'youtu.be') id = pathname.slice(1);
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(hostname)) {
    id = pathname === '/watch' ? searchParams.get('v') : /^\/(?:shorts|embed|live)\/([\w-]+)\/?$/.exec(pathname)?.[1];
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return {
    host: 'YouTube',
    embed: 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1',
    open: 'https://www.youtube.com/watch?v=' + id,
  };
}
