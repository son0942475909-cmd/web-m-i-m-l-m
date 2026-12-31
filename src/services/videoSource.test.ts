import assert from 'node:assert/strict';
import { openSync, readSync, closeSync, statSync } from 'node:fs';
import test from 'node:test';
import { resolveVideo } from './videoSource.ts';
import { checkChange, createVideoPost, externalSource, newestFirst, readVideoPost } from './videoPosts.ts';
import { buildPathForRoute, getRouteMetadata, resolveRouteFromLocation } from './routing.ts';
import { projectVideos } from './videoLibrary.ts';

test('A shared Drive file keeps its resource key and has a direct viewing fallback', () => {
  const file = 'https://drive.google.com/file/d/Example_File-12345';
  const result = resolveVideo(' ' + file + '/view?usp=sharing&resourcekey=0-q_we4 ');
  assert.deepEqual(result, {
    host: 'Google Drive',
    embed: file + '/preview?resourcekey=0-q_we4',
    open: file + '/view?resourcekey=0-q_we4',
  });
  assert.deepEqual(resolveVideo(file + '/preview'), resolveVideo('https://drive.google.com/open?id=Example_File-12345'));
});

test('YouTube links are normalized to the privacy-enhanced player and no autoplay', () => {
  const id = 'example_123';
  for (const base of ['https://youtu.be/', 'https://www.youtube.com/shorts/', 'https://m.youtube.com/watch?v=']) {
    assert.deepEqual(resolveVideo(base + id), {
      host: 'YouTube',
      embed: 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1',
      open: 'https://www.youtube.com/watch?v=' + id,
    });
  }
});

test('A local MP4 or configured R2 MP4 is allowed, while untrusted hosts are rejected', () => {
  const path = '/videos/my-lam-doc.mp4';
  assert.deepEqual(resolveVideo(path), { host: 'MP4', open: path });
  const r2 = 'https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev/Video/my-lam-doc.mp4.mp4';
  assert.deepEqual(resolveVideo(r2), { host: 'MP4', open: r2 });
  for (const invalid of ['', 'hello', '/assets/file.mp4', '/videos/../file.mp4', '/videos/file.html',
    'https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev/Video/../secret.mp4',
    'https://pub-3c1239e561c44b9d85d1d4ce62d02be7.r2.dev/Video/file.html',
    'https://untrusted.example.com/Video/my-lam-doc.mp4',
    'https://drive.google.com/drive/folders/Example_File-12345', 'https://example.org/watch?v=example_123',
    'http://youtu.be/example_123', 'https://drive.google.com.example.com/file/d/Example_File-12345/view']) {
    assert.equal(resolveVideo(invalid), null);
  }
});


const date = new Date('2026-12-31T20:05:00Z');
const yt = { url: 'https://youtu.be/example_123?si=tracking', portrait: false, title: '' };
const drive = { url: 'https://drive.google.com/open?id=Example_File-12345', portrait: true, title: 'Bản đồ Mỹ Lâm' };

test('The two featured MP4s resolve to Cloudflare R2 URLs with intact local WebP covers', () => {
  const mp4s = projectVideos.filter(video => video.source.host === 'MP4');
  assert.deepEqual(mp4s.map(video => video.portrait), [true, false]);
  for (const video of mp4s) {
    assert.ok(video.poster?.startsWith('/bia-video/'));
    assert.ok(statSync('public' + video.poster).size > 0);
    if (video.url.startsWith('/videos/')) {
      const fd = openSync('public' + video.url, 'r');
      try {
        const header = Buffer.alloc(256);
        assert.equal(readSync(fd, header), header.length);
        assert.equal(header.toString('ascii', 4, 8), 'ftyp');
        assert.ok(header.includes('moov'), 'The MP4 metadata must be at the beginning of the file');
      } finally {
        closeSync(fd);
      }
    } else {
      assert.match(video.url, /^https:\/\/pub-[a-z0-9]+\.r2\.dev\/Video\/[\w.-]+\.mp4$/i);
      assert.equal(video.source.open, video.url);
    }
  }
});

test('An admin can publish with just a URL, in Vietnamese local time', () => {
  const post = createVideoPost(yt, date);
  assert.equal(post.id, 'video-yt-example_123');
  assert.equal(post.summary, 'https://www.youtube.com/watch?v=example_123');
  assert.equal(post.published, true);
  assert.ok(post.title.includes(post.dateLabel));
  assert.ok(post.dateLabel.endsWith('2027'));
  assert.equal(post.category, 'Video ngang');
  assert.equal(createVideoPost(drive).category, 'Video dọc');
  assert.deepEqual(readVideoPost(post.id, { ...post }, post.createdMs), post);
  assert.throws(() => createVideoPost({ ...yt, title: 'abc' }), /160/);
  assert.throws(() => createVideoPost({ ...yt, title: 'a'.repeat(161) }), /160/);
  assert.equal(externalSource('/videos/my-lam-doc.mp4'), null);
  assert.throws(() => createVideoPost({ ...yt, url: 'https://drive.google.com/drive/folders/Example_File-12345' }));
});

test('Changing URL format or a Drive resource key does not create duplicates, even if hidden', () => {
  const pairs = [
    [yt, 'https://www.youtube.com/shorts/example_123?feature=share'],
    [drive, 'https://drive.google.com/file/d/Example_File-12345/view?resourcekey=0-resource'],
  ] as const;
  for (const [input, url] of pairs) {
    const previous = { ...createVideoPost(input), published: false };
    const next = createVideoPost({ ...input, url });
    assert.equal(previous.id, next.id);
    assert.throws(() => checkChange({ next }, [previous]), /đã có/);
    assert.doesNotThrow(() => checkChange({ previous, next }, [previous]));
  }
});

test('Editing cannot overwrite another film or an updated record', () => {
  const previous = createVideoPost(yt, date);
  const next = createVideoPost(drive, new Date(date.getTime() + 1000));
  assert.deepEqual([previous, next].sort(newestFirst), [next, previous]);
  assert.doesNotThrow(() => checkChange({ previous, next }, [previous]));
  assert.throws(() => checkChange({ previous, next }, [previous, next]), /đã có/);
  assert.throws(() => checkChange({ previous }, [{ ...previous, published: false }]), /nơi khác/);
  assert.throws(() => checkChange({ previous }, []), /nơi khác/);
});

test('Invalid records, embedded markup, and ordinary articles cannot become video players', () => {
  const post = createVideoPost(yt);
  assert.equal(readVideoPost('news-123', { ...post }, 0), null);
  for (const invalid of [
    { category: 'Tin tức' }, { published: 'false' }, { summary: drive.url }, { summary: '<iframe src="bad">' },
    { title: '' }, { summary: 'https://youtu.be@other.example/example_123' },
  ]) assert.equal(readVideoPost(post.id, { ...post, ...invalid }, 0), null);
});

test('The media manager has its own non-indexable admin route', () => {
  const path = buildPathForRoute('admin', 'media');
  assert.equal(path, '/quan-tri/video');
  assert.deepEqual(resolveRouteFromLocation(path + '/'), { view: 'admin', tab: 'media', partnerTab: 'overview' });
  const metadata = getRouteMetadata('admin', 'media');
  assert.equal(metadata.robots, 'noindex, nofollow');
  assert.equal(metadata.canonicalPath, path);
});
