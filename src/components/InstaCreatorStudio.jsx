import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MintSelect } from '../mint-ui';

const STYLERS = {
  normal: (s) => s,
  bold: (s) => mapChars(s, 0x1d400, 0x1d41a, 0x1d7ce),
  italic: (s) => mapChars(s, 0x1d434, 0x1d44e),
  boldItalic: (s) => mapChars(s, 0x1d468, 0x1d482),
  mono: (s) => mapChars(s, 0x1d670, 0x1d68a, 0x1d7f6),
};

function mapChars(str, upperStart, lowerStart, digitStart) {
  return [...str].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
    if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
    if (digitStart && code >= 48 && code <= 57) return String.fromCodePoint(digitStart + (code - 48));
    return ch;
  }).join('');
}

const HASHTAG_BANK = {
  Tech: ['#techreels', '#codinglife', '#webdeveloper', '#ai2026', '#buildinpublic', '#reactjs', '#javascript', '#softwareengineer', '#devtips', '#productivitytools'],
  Finance: ['#personalfinance', '#stockmarketindia', '#investing101', '#sipinvesting', '#wealthbuilding', '#nifty50', '#ipowatch', '#financialfreedom', '#moneyhabits', '#taxsaving'],
  Creator: ['#contentcreator', '#reelstips', '#instagramgrowth', '#socialmediastrategy', '#ugcindia', '#videoediting', '#creatorlife', '#viralreels', '#hookideas', '#personalbrand'],
  Fitness: ['#fitnessindia', '#workoutmotivation', '#strengthtraining', '#fatlossjourney', '#gymreels', '#healthylifestyle', '#proteinrecipes', '#dailyhabits', '#mobility', '#fitcheck'],
  Travel: ['#travelreels', '#exploreindia', '#wanderlust', '#hiddenplaces', '#solotravel', '#weekendgetaway', '#travelphotography', '#roadtrip', '#mountainlovers', '#bucketlist'],
};

const HOOK_TEMPLATES = [
  'Stop scrolling if you still do [X] the old way…',
  '3 free tools that feel illegal to know in 2026:',
  'I tested [X] for 30 days — here is the honest result.',
  'Nobody talks about this [Niche] mistake costing you ₹50,000+.',
  'Save this before your next [Event/Post] — step-by-step checklist:',
];

function encodeWavFromAudioBuffer(audioBuffer) {
  const numCh = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const len = audioBuffer.length;
  const buffer = new ArrayBuffer(44 + len * numCh * 2);
  const view = new DataView(buffer);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + len * numCh * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, len * numCh * 2, true);
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const sample = Math.max(-1, Math.min(1, audioBuffer.getChannelData(c)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}

export default function InstaCreatorStudio() {
  const [tool, setTool] = useState('downloader');
  const [copied, setCopied] = useState('');

  // 0. Reel Link Downloader (Multi-Format)
  const [reelUrl, setReelUrl] = useState('');
  const [dlBusy, setDlBusy] = useState(false);
  const [dlFormat, setDlFormat] = useState('mp4');
  const [dlData, setDlData] = useState(null);
  const [dlError, setDlError] = useState('');
  const [localVideoUrl, setLocalVideoUrl] = useState('');

  const fetchReel = async (e) => {
    e.preventDefault();
    setDlError('');
    setDlData(null);
    const trimmed = reelUrl.trim();
    if (!/^https:\/\/(www\.|m\.)?instagram\.com\/(reel|reels|p|tv|share)\//i.test(trimmed)) {
      setDlError('Paste a valid public Instagram Reel, Post, or Share URL (e.g. https://www.instagram.com/reel/... or /share/...).');
      return;
    }
    setDlBusy(true);
    const apiBase = import.meta.env.VITE_MEDIA_API_URL || (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://127.0.0.1:5189' : 'https://mintkit.onrender.com');
    try {
      const r = await fetch(`${apiBase}/api/media/instagram?url=${encodeURIComponent(trimmed)}`);
      const data = await r.json();
      if (!r.ok || !data.ok) {
        setDlError(data.error || 'Instagram blocked unauthenticated access (login wall or rate limit).');
      } else {
        const mediaSrc = data.proxyUrl ? `${apiBase}${data.proxyUrl}` : data.videoUrl;
        setDlData({ ...data, mediaSrc });
      }
    } catch {
      setDlError('Could not reach media inspector backend. You can still load a saved Reel file below to extract Audio (.WAV) or WebM.');
    } finally {
      setDlBusy(false);
    }
  };

  const extractAudioFromUrl = async (srcUrl, name = 'instagram-reel-audio') => {
    try {
      const resp = await fetch(srcUrl);
      const arr = await resp.arrayBuffer();
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const decoded = await ctx.decodeAudioData(arr);
      const wavBlob = encodeWavFromAudioBuffer(decoded);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(wavBlob);
      a.download = `${name}.wav`;
      a.click();
    } catch {
      setDlError('Browser CORS or codec prevented direct audio extraction from remote CDN; download MP4 first, then drop the file below to extract WAV.');
    }
  };

  // 1. Grid Splitter
  const [gridRows, setGridRows] = useState(3);
  const [tiles, setTiles] = useState([]);
  const onGridFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const cols = 3;
      const rows = gridRows;
      const tileW = Math.floor(img.width / cols);
      const tileH = Math.floor(img.height / rows);
      const out = [];
      let num = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = tileW;
          canvas.height = tileH;
          canvas.getContext('2d').drawImage(img, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
          out.push({ id: num++, url: canvas.toDataURL('image/png') });
        }
      }
      setTiles(out);
    };
    img.src = URL.createObjectURL(file);
  };

  // 2. Reels Safe Zone
  const [reelImg, setReelImg] = useState('');

  // 3. Bio & Caption Formatter
  const [bioText, setBioText] = useState('Building local-first web apps\nMarkets • Tools • AI\nLink below');
  const [fontStyle, setFontStyle] = useState('bold');
  const styledBio = useMemo(() => STYLERS[fontStyle](bioText).replace(/\n\n/g, '\n⠀\n'), [bioText, fontStyle]);

  // 4. Hashtag Architect
  const [niche, setNiche] = useState('Tech');
  const [pickedTags, setPickedTags] = useState(HASHTAG_BANK.Tech);
  const switchNiche = (n) => {
    setNiche(n);
    setPickedTags(HASHTAG_BANK[n] || []);
  };
  const toggleTag = (tag) => setPickedTags((p) => (p.includes(tag) ? p.filter((t) => t !== tag) : [...p, tag]));

  // 5. Engagement & Rate Card
  const [followers, setFollowers] = useState(25000);
  const [likes, setLikes] = useState(980);
  const [comments, setComments] = useState(45);
  const [saves, setSaves] = useState(140);
  const er = followers > 0 ? (((+likes || 0) + (+comments || 0) + (+saves || 0)) / followers) * 100 : 0;
  const estReelInr = Math.round((followers / 1000) * (er >= 3 ? 650 : 380));

  // 6. Carousel Planner
  const [slides, setSlides] = useState([
    'Slide 1 (Hook): 5 Mistakes Killing Your Reach',
    'Slide 2 (Problem): Posting without a 3-sec visual hook',
    'Slide 3 (Fix): Use high-contrast captions in the top 60%',
    'Slide 4 (Proof): +42% average watch time in 14 days',
    'Slide 5 (CTA): Save & share with a creator friend',
  ]);

  // 7. DP Ring Studio
  const dpCanvasRef = useRef(null);
  const [dpImg, setDpImg] = useState(null);
  const [ringColor, setRingColor] = useState('#ec4899');
  useEffect(() => {
    if (!dpImg || !dpCanvasRef.current) return;
    const canvas = dpCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const size = 400;
    canvas.width = size;
    canvas.height = size;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#f59e0b');
    grad.addColorStop(0.5, ringColor);
    grad.addColorStop(1, '#6366f1');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 18, 0, Math.PI * 2);
    ctx.clip();
    const minSide = Math.min(dpImg.width, dpImg.height);
    const sx = (dpImg.width - minSide) / 2;
    const sy = (dpImg.height - minSide) / 2;
    ctx.drawImage(dpImg, sx, sy, minSide, minSide, 18, 18, size - 36, size - 36);
    ctx.restore();
  }, [dpImg, ringColor]);

  const copyText = (txt, label) => {
    navigator.clipboard?.writeText(txt);
    setCopied(label);
    setTimeout(() => setCopied(''), 1800);
  };

  const tools = [
    ['downloader', 'Reel Link Downloader'],
    ['grid', '3×3 Grid Splitter'],
    ['reels', 'Reels Safe-Zone'],
    ['bio', 'Bio & Fonts'],
    ['hashtags', 'Hashtag Mix'],
    ['rate', 'ER% & Rate Card'],
    ['hooks', 'Hooks & Timing'],
    ['carousel', 'Carousel Planner'],
    ['dp', 'DP Ring Maker'],
  ];

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '16px 0 40px' }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: 0 }}>Instagram Creator Studio</h2>
        <p style={{ margin: '6px 0 0', opacity: 0.78 }}>
          8 browser-local utilities for Reels, Carousels, Grid Splits, Bios, Hashtags, DP Rings &amp; Rate Cards — zero uploads, zero login.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {tools.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTool(id)}
            className={`nav-tab-btn ${tool === id ? 'active' : ''}`}
            style={{ border: '1px solid rgba(148,163,184,0.28)', borderRadius: 999, padding: '7px 14px' }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding: 20, borderRadius: 14, border: '1px solid rgba(148,163,184,0.25)', background: 'rgba(15,23,42,0.45)' }}>
        {tool === 'downloader' && (
          <div>
            <h3>Instagram Reel &amp; Video Link Downloader (Multi-Format)</h3>
            <p style={{ opacity: 0.78, fontSize: 13 }}>
              Paste a public Instagram Reel or Post link to inspect &amp; download in <strong>MP4 Video</strong> or extract <strong>Audio (.WAV)</strong> locally.
            </p>
            <form onSubmit={fetchReel} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              <input
                className="mint-input"
                style={{ flex: 1, minWidth: 240 }}
                placeholder="https://www.instagram.com/reel/..."
                value={reelUrl}
                onChange={(e) => setReelUrl(e.target.value)}
              />
              <MintSelect value={dlFormat} onChange={(e) => setDlFormat(e.target.value)}>
                <option value="mp4">MP4 (HD Video)</option>
                <option value="wav">WAV (Audio Track)</option>
              </MintSelect>
              <button type="submit" className="nav-tab-btn active" disabled={dlBusy}>
                {dlBusy ? 'Fetching…' : 'Fetch Reel'}
              </button>
            </form>

            {dlError && (
              <div style={{ padding: 12, borderRadius: 10, border: '1px solid rgba(248,113,113,0.4)', background: 'rgba(239,68,68,0.08)', marginBottom: 12, fontSize: 13 }}>
                {dlError}
              </div>
            )}

            {dlData?.videoUrl && (
              <div style={{ marginBottom: 14 }}>
                {dlData.title && <strong style={{ display: 'block', marginBottom: 8 }}>{dlData.title}</strong>}
                <video src={dlData.mediaSrc || dlData.videoUrl} controls style={{ width: '100%', maxHeight: 320, borderRadius: 10, marginBottom: 10 }} />
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <a href={dlData.mediaSrc || dlData.videoUrl} target="_blank" rel="noreferrer" download="instagram-reel.mp4" className="nav-tab-btn active" style={{ textDecoration: 'none' }}>
                    Download MP4 Video
                  </a>
                  <button type="button" className="nav-tab-btn" onClick={() => extractAudioFromUrl(dlData.mediaSrc || dlData.videoUrl)}>
                    Extract Audio (.WAV)
                  </button>
                </div>
              </div>
            )}

            <div style={{ paddingTop: 12, borderTop: '1px dashed rgba(148,163,184,0.28)' }}>
              <small style={{ display: 'block', opacity: 0.78, marginBottom: 6 }}>
                Or load any saved Reel/Video file from your device to extract Audio (.WAV) offline:
              </small>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setLocalVideoUrl(URL.createObjectURL(f));
                }}
              />
              {localVideoUrl && (
                <div style={{ marginTop: 10, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button type="button" className="nav-tab-btn active" onClick={() => extractAudioFromUrl(localVideoUrl, 'saved-reel-audio')}>
                    Download Extracted Audio (.WAV)
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tool === 'grid' && (
          <div>
            <h3>3×3 / 3×2 Profile Grid Splitter</h3>
            <p style={{ opacity: 0.75, fontSize: 13 }}>Split a photo into crisp grid tiles. Upload tile #9 first down to #1 on Instagram.</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <MintSelect value={gridRows} onChange={(e) => setGridRows(+e.target.value)}>
                <option value={3}>3×3 (9 Tiles)</option>
                <option value={2}>3×2 (6 Tiles)</option>
                <option value={1}>3×1 (3 Banner Tiles)</option>
              </MintSelect>
              <input type="file" accept="image/*" onChange={onGridFile} />
            </div>
            {tiles.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, maxWidth: 520 }}>
                {tiles.map((t) => (
                  <a key={t.id} href={t.url} download={`insta-grid-${t.id}.png`} style={{ position: 'relative', display: 'block' }}>
                    <img src={t.url} alt={`Tile ${t.id}`} style={{ width: '100%', borderRadius: 6, display: 'block' }} />
                    <span style={{ position: 'absolute', top: 6, left: 6, background: 'rgba(0,0,0,0.72)', color: '#fff', fontSize: 11, padding: '2px 6px', borderRadius: 4 }}>
                      #{t.id} ↓
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {tool === 'reels' && (
          <div>
            <h3>Reels 9:16 Safe-Zone &amp; Cover Previewer</h3>
            <p style={{ opacity: 0.75, fontSize: 13 }}>Check if your text/faces get covered by Instagram&apos;s bottom caption or right-side action buttons.</p>
            <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && setReelImg(URL.createObjectURL(e.target.files[0]))} />
            <div style={{ position: 'relative', width: 270, height: 480, marginTop: 14, borderRadius: 16, overflow: 'hidden', border: '2px solid rgba(148,163,184,0.35)', background: '#0b1120' }}>
              {reelImg && <img src={reelImg} alt="Reel preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
              <div style={{ position: 'absolute', inset: '14% 18% 26% 6%', border: '2px dashed #34d399', borderRadius: 10, pointerEvents: 'none' }}>
                <span style={{ background: 'rgba(16,185,129,0.88)', color: '#042f2e', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4 }}>SAFE TEXT ZONE</span>
              </div>
              <div style={{ position: 'absolute', right: 8, bottom: 80, fontSize: 11, color: '#fff', textAlign: 'center', opacity: 0.85 }}>♥<br />💬<br />✈</div>
              <div style={{ position: 'absolute', left: 10, right: 44, bottom: 14, fontSize: 11, color: '#fff', opacity: 0.85 }}>@yourhandle · Caption area covered by UI</div>
            </div>
          </div>
        )}

        {tool === 'bio' && (
          <div>
            <h3>Bio &amp; Caption Font Formatter (with Clean Line Breaks)</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
              {Object.keys(STYLERS).map((k) => (
                <button key={k} type="button" onClick={() => setFontStyle(k)} className={`nav-tab-btn ${fontStyle === k ? 'active' : ''}`} style={{ border: '1px solid rgba(148,163,184,0.28)', borderRadius: 8, padding: '5px 10px' }}>
                  {k}
                </button>
              ))}
            </div>
            <textarea className="mint-textarea" rows={4} style={{ width: '100%' }} value={bioText} onChange={(e) => setBioText(e.target.value)} />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, opacity: 0.8 }}>
              <span>Bio limit: {bioText.length}/150 · Caption limit: {bioText.length}/2200</span>
              <button type="button" className="nav-tab-btn active" onClick={() => copyText(styledBio, 'bio')}>
                {copied === 'bio' ? 'Copied!' : 'Copy Styled Bio'}
              </button>
            </div>
            <pre style={{ marginTop: 10, padding: 12, borderRadius: 8, background: 'rgba(2,6,23,0.6)', whiteSpace: 'pre-wrap' }}>{styledBio}</pre>
          </div>
        )}

        {tool === 'hashtags' && (
          <div>
            <h3>Niche Hashtag Mix Architect</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {Object.keys(HASHTAG_BANK).map((n) => (
                <button key={n} type="button" onClick={() => switchNiche(n)} className={`nav-tab-btn ${niche === n ? 'active' : ''}`} style={{ border: '1px solid rgba(148,163,184,0.28)', borderRadius: 8, padding: '5px 12px' }}>
                  {n}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {(HASHTAG_BANK[niche] || []).map((tag) => {
                const on = pickedTags.includes(tag);
                return (
                  <button key={tag} type="button" onClick={() => toggleTag(tag)} style={{ padding: '5px 10px', borderRadius: 999, border: '1px solid rgba(148,163,184,0.3)', background: on ? '#6366f1' : 'transparent', color: '#fff', cursor: 'pointer', fontSize: 12.5 }}>
                    {tag}
                  </button>
                );
              })}
            </div>
            <button type="button" className="nav-tab-btn active" onClick={() => copyText(pickedTags.join(' '), 'tags')}>
              {copied === 'tags' ? 'Copied!' : `Copy ${pickedTags.length} Hashtags`}
            </button>
          </div>
        )}

        {tool === 'rate' && (
          <div>
            <h3>Engagement Rate &amp; Sponsor Rate Card</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
              <label>Followers<input className="mint-input" type="number" value={followers} onChange={(e) => setFollowers(+e.target.value)} /></label>
              <label>Avg Likes<input className="mint-input" type="number" value={likes} onChange={(e) => setLikes(+e.target.value)} /></label>
              <label>Avg Comments<input className="mint-input" type="number" value={comments} onChange={(e) => setComments(+e.target.value)} /></label>
              <label>Avg Saves/Shares<input className="mint-input" type="number" value={saves} onChange={(e) => setSaves(+e.target.value)} /></label>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(2,6,23,0.5)' }}><small>Engagement Rate</small><div style={{ fontSize: 20, fontWeight: 700 }}>{er.toFixed(2)}%</div></div>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(2,6,23,0.5)' }}><small>Est. Sponsored Reel</small><div style={{ fontSize: 20, fontWeight: 700 }}>₹{estReelInr.toLocaleString('en-IN')}</div></div>
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(2,6,23,0.5)' }}><small>Est. Story Set (3 frames)</small><div style={{ fontSize: 20, fontWeight: 700 }}>₹{Math.round(estReelInr * 0.45).toLocaleString('en-IN')}</div></div>
            </div>
          </div>
        )}

        {tool === 'hooks' && (
          <div>
            <h3>Proven 3-Second Reel Hooks &amp; Best Posting Windows</h3>
            <ul style={{ paddingLeft: 18, lineHeight: 1.7 }}>
              {HOOK_TEMPLATES.map((h) => (
                <li key={h}>
                  {h} <button type="button" onClick={() => copyText(h, h)} style={{ marginLeft: 8, fontSize: 11 }}>{copied === h ? 'Copied' : 'Copy'}</button>
                </li>
              ))}
            </ul>
            <p style={{ fontSize: 13, opacity: 0.85, marginBottom: 0 }}>
              <strong>Peak IST Windows:</strong> Tue–Thu 12:30–13:30 &amp; 19:30–21:00 · Sat 11:00–13:00 · Sun 18:00–21:00.
            </p>
          </div>
        )}

        {tool === 'carousel' && (
          <div>
            <h3>Carousel Slide-by-Slide Script Planner</h3>
            {slides.map((s, idx) => (
              <input
                key={idx}
                className="mint-input"
                style={{ width: '100%', marginBottom: 8 }}
                value={s}
                onChange={(e) => setSlides((p) => p.map((x, i) => (i === idx ? e.target.value : x)))}
              />
            ))}
            <button type="button" className="nav-tab-btn active" onClick={() => copyText(slides.join('\n\n'), 'car')}>
              {copied === 'car' ? 'Copied!' : 'Copy Full Carousel Script'}
            </button>
          </div>
        )}

        {tool === 'dp' && (
          <div>
            <h3>Profile Picture (DP) Gradient Ring Studio</h3>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 14 }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const img = new Image();
                  img.onload = () => setDpImg(img);
                  img.src = URL.createObjectURL(f);
                }}
              />
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                Accent Color <input type="color" value={ringColor} onChange={(e) => setRingColor(e.target.value)} />
              </label>
            </div>
            <canvas ref={dpCanvasRef} style={{ width: 200, height: 200, borderRadius: '50%', border: '1px dashed rgba(148,163,184,0.35)' }} />
            {dpImg && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="nav-tab-btn active"
                  onClick={() => {
                    const a = document.createElement('a');
                    a.href = dpCanvasRef.current.toDataURL('image/png');
                    a.download = 'insta-dp-ring.png';
                    a.click();
                  }}
                >
                  Download HD DP (.PNG)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
