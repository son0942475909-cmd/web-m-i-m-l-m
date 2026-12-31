import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, CirclePlay, Eye, EyeOff, Film, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { useSpringTown } from '../../services/store';
import { db } from '../../services/publicDb';
import { loadVideoPosts, saveVideoChange } from '../../services/videoRepository';
import {
  checkChange, createVideoPost, externalSource, newestFirst, readDemoVideos, saveDemoChange,
  VideoInputError, type VideoChange, type VideoPost,
} from '../../services/videoPosts';
import { asProjectVideo, projectVideos, type ProjectVideo } from '../../services/videoLibrary';
import { VideoPlayer } from '../public/ProjectVideos';
import './video-admin.css';

function describeError(error: unknown) {
  if (error instanceof VideoInputError) return error.message;
  if (error instanceof DOMException) return 'Không lưu được bản thử. Hãy kiểm tra quyền lưu dữ liệu của trình duyệt.';
  if (typeof error === 'object' && error && 'code' in error && error.code === 'permission-denied') {
    return 'Tài khoản không có quyền quản lý video. Hãy đăng nhập lại bằng tài khoản quản trị.';
  }
  return 'Không nhận được xác nhận từ máy chủ. Kiểm tra kết nối rồi tải lại danh sách trước khi thử lại.';
}

export function VideoManager() {
  const { user, authReady, isCloudAdmin, isDemoAdmin, demoModeEnabled, siteConfig } = useSpringTown();
  if (!authReady) return <p role="status">Đang xác nhận quyền quản trị…</p>;
  const demo = demoModeEnabled && isDemoAdmin && !user;
  if (!demo && !(isCloudAdmin && user?.emailVerified && !isDemoAdmin)) {
    return <p role="alert">Vui lòng đăng nhập bằng tài khoản quản trị để quản lý video.</p>;
  }
  const galleryHidden = siteConfig.hiddenSections.includes('gallery') || !siteConfig.sectionOrder.includes('gallery');
  return <VideoEditor key={user?.uid ?? 'demo'} demo={demo} galleryHidden={galleryHidden} />;
}

function VideoEditor({ demo, galleryHidden }: { demo: boolean; galleryHidden: boolean }) {
  const [posts, setPosts] = useState<VideoPost[]>([]);
  const [reload, setReload] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<VideoPost | null>(null);
  const [removing, setRemoving] = useState<VideoPost | null>(null);
  const [preview, setPreview] = useState<ProjectVideo | null>(null);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [portrait, setPortrait] = useState(false);
  const linkField = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const source = externalSource(url);
  const busy = !loaded || pending;

  useEffect(() => {
    let active = true;
    setError('');
    setMessage('');
    setLoaded(false);
    setLoadError('');
    async function load() {
      const rows = demo ? readDemoVideos() : await loadVideoPosts(db);
      if (active) {
        setPosts(rows);
        setLoaded(true);
      }
    }
    void load().catch(err => { if (active) setLoadError(describeError(err)); });
    return () => { active = false; };
  }, [demo, reload]);

  useEffect(() => {
    if (message || error) feedback.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, [message, error]);

  function fill(post?: VideoPost, focus = true) {
    setEditing(post ?? null);
    setRemoving(null);
    setUrl(post?.summary ?? '');
    setTitle(post?.title ?? '');
    setPortrait(post ? asProjectVideo(post).portrait === true : false);
    setMessage('');
    setError('');
    if (focus) {
      linkField.current?.focus({ preventScroll: true });
      form.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  async function commit(change: VideoChange, success: string, resetForm = false) {
    if (busy) return;
    setPending(true);
    setError('');
    setMessage('');
    try {
      checkChange(change, posts);
      if (demo) {
        setPosts(saveDemoChange(change));
      } else {
        await saveVideoChange(db, change);
        const next = posts.filter(post => post.id !== change.previous?.id);
        if (change.next) next.push(change.next);
        setPosts(next.sort(newestFirst));
      }
      if (resetForm) fill(undefined, false);
      setRemoving(null);
      setMessage(success + (demo ? ' Chỉ lưu trên trình duyệt này.' : ''));
    } catch (err) {
      setError(describeError(err));
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    try {
      const next = createVideoPost({ url, title, portrait });
      if (editing) {
        next.published = editing.published;
        if (next.id === editing.id) {
          next.createdMs = editing.createdMs;
          next.dateLabel = editing.dateLabel;
        }
      }
      void commit({ previous: editing ?? undefined, next }, editing ? 'Đã lưu thay đổi.' : demo ? 'Đã thêm video vào thư viện.' : 'Đã đăng video lên máy chủ.', true);
    } catch (err) {
      setMessage('');
      setError(describeError(err));
      if (!source) linkField.current?.focus();
    }
  }

  function playDraft() {
    if (source) setPreview({ url: source.open, source, title: title.trim() || 'Xem trước video', portrait });
  }

  const badLink = Boolean(url.trim() && !source);
  return (
    <section className="vm" aria-labelledby="vm-title">
      <div className="vm-heading">
        <h1 id="vm-title">Video dự án</h1>
        {!galleryHidden && <a href="/#video-du-an" target="_blank" rel="noopener noreferrer">
          Xem trên web <ArrowUpRight size={17} aria-hidden />
        </a>}
      </div>
      {demo && <p className="vm-warning">Chế độ dùng thử. Chỉ lưu trên trình duyệt này. Để đăng cho khách xem, hãy dùng tài khoản quản trị Google.</p>}
      {galleryHidden && <p className="vm-warning">Thư viện đang ẩn. Bật mục Hình ảnh trong Web dự án để khách thấy các video.</p>}
      <form ref={form} onSubmit={submit} className="vm-box" noValidate>
        <div className="vm-heading">
          <h2>{editing ? 'Sửa video' : 'Thêm video bằng liên kết'}</h2>
          {editing && <button type="button" disabled={pending} onClick={() => fill()}><X size={17} aria-hidden /> Hủy sửa</button>}
        </div>
        <label htmlFor="vm-url">Liên kết Google Drive hoặc YouTube</label>
        <input id="vm-url" ref={linkField} type="url" inputMode="url" value={url} disabled={pending}
          placeholder="Dán liên kết video tại đây" autoComplete="off" required
          aria-invalid={badLink} aria-describedby="vm-hint"
          onChange={e => {
            const value = e.currentTarget.value;
            setUrl(value);
            if (externalSource(value)?.host === 'YouTube' && /youtube\.com\/shorts\//i.test(value)) setPortrait(true);
            else if (!editing) setPortrait(false);
            setError('');
            setMessage('');
          }} />
        <p id="vm-hint" className={badLink ? 'vm-error' : 'vm-hint'}>
          {badLink ? 'Cần liên kết HTTPS của một tệp Drive hoặc video YouTube, không dùng đường dẫn thư mục.'
            : source?.host === 'YouTube' ? 'YouTube · Cho phép nhúng video. Có thể đặt chế độ Không công khai.'
            : 'Google Drive · Chia sẻ từng tệp với quyền “Bất kỳ ai có đường liên kết” và chọn “Người xem”.'}
        </p>
        <div className="vm-fields">
          <label htmlFor="vm-name">Tên video <span>(không bắt buộc)</span>
            <input id="vm-name" value={title} disabled={pending} minLength={4} maxLength={160}
              onChange={e => { setTitle(e.currentTarget.value); setError(''); }}
              placeholder="Để trống để dùng tên tự động" />
          </label>
          <label htmlFor="vm-frame">Khung hình
            <select id="vm-frame" value={portrait ? 'portrait' : 'landscape'} disabled={pending}
              onChange={e => setPortrait(e.currentTarget.value === 'portrait')}>
              <option value="landscape">Ngang (16∶9)</option>
              <option value="portrait">Dọc (9∶16)</option>
            </select>
          </label>
        </div>
        <div className="vm-actions">
          <button type="submit" className="vm-primary" disabled={!source || busy}>
            <Plus size={17} aria-hidden />{pending ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : demo ? 'Thêm bản thử' : 'Đăng video'}
          </button>
          <button type="button" onClick={playDraft} disabled={!source || pending}>
            <CirclePlay size={18} aria-hidden />Xem trước
          </button>
        </div>
        {editing && !editing.published && <p className="vm-hint">Sau khi sửa, video vẫn ẩn cho đến khi bạn chọn Hiện.</p>}
      </form>
      <div className="vm-box">
        <div className="vm-heading">
          <h2>Video từ liên kết ({posts.length})</h2>
          <button type="button" disabled={pending || (!loaded && !loadError)}
            onClick={() => { setRemoving(null); setReload(value => value + 1); }}>
            <RefreshCw size={16} aria-hidden /> Tải lại
          </button>
        </div>
        <div ref={feedback} className="vm-feedback">
          {(loadError || error) && <p role="alert" className="vm-error">{loadError || error}</p>}
          <p role="status" className="vm-status">{!loaded && !loadError ? 'Đang tải danh sách…' : message}</p>
        </div>
        {loaded && !posts.length && <p className="vm-hint">Chưa có video từ liên kết. Video kèm website vẫn có trong thư viện bên dưới.</p>}
        {posts.map(post => {
          const film = asProjectVideo(post);
          return (
            <article key={post.id} className="vm-item">
              <button type="button" className="vm-play" onClick={() => setPreview(film)} aria-label={'Xem ' + post.title}>
                <CirclePlay size={23} aria-hidden />
              </button>
              <div className="vm-summary">
                <h3>{post.title}</h3>
                <p>{film.source.host} · {post.category} · {post.dateLabel}</p>
                <span data-public={post.published}>{post.published ? 'Đang hiện' : 'Đã ẩn'}</span>
              </div>
              <div className="vm-actions">
                <button type="button" disabled={busy} onClick={() => fill(post)}><Pencil size={15} aria-hidden />Sửa</button>
                <button type="button" disabled={busy || Boolean(editing)}
                  onClick={() => void commit({ previous: post, next: { ...post, published: !post.published } }, post.published ? 'Đã ẩn video.' : 'Đã hiện video.')}>
                  {post.published ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}{post.published ? 'Ẩn' : 'Hiện'}
                </button>
                <button type="button" className="vm-remove" disabled={busy || Boolean(editing)}
                  onClick={() => setRemoving(post)}><Trash2 size={16} aria-hidden />Gỡ</button>
              </div>
              {removing?.id === post.id && (
                <div className="vm-confirm">
                  <p>Gỡ video khỏi website? Tệp gốc trên {film.source.host} vẫn được giữ.</p>
                  <div className="vm-actions">
                    <button type="button" disabled={pending} onClick={() => setRemoving(null)}>Hủy</button>
                    <button type="button" disabled={busy} className="vm-remove"
                      onClick={() => void commit({ previous: post }, 'Đã gỡ liên kết khỏi website.')}>Xác nhận gỡ</button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <div className="vm-box">
        <h2>Video kèm website ({projectVideos.length})</h2>
        <div className="vm-bundled">
          {projectVideos.map(film => (
            <button type="button" key={film.url} onClick={() => setPreview(film)}>
              {film.poster ? <img src={film.poster} alt="" width={72} height={64} loading="lazy" /> : <Film aria-hidden />}
              <span>{film.title}<small>{film.portrait ? 'Video dọc' : 'Video ngang'} · {film.duration}</small></span>
              <CirclePlay size={21} aria-hidden />
            </button>
          ))}
        </div>
      </div>
      {preview && <VideoPlayer video={preview} close={() => setPreview(null)} />}
    </section>
  );
}
