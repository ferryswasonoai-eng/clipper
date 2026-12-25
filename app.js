import { TOPICS, SOURCES } from './content.js';

const $ = (id) => document.getElementById(id);
const video = $('src'), canvas = $('cv'), ctx = canvas.getContext('2d');
let audio, audioOut, busy = false;

TOPICS.forEach((x, i) => $('topic').add(new Option(`${i + 1}. ${x.t}`, i)));
for (const [name, url] of SOURCES) {
  const a = Object.assign(document.createElement('a'), { href: url, textContent: name, target: '_blank', rel: 'noopener' });
  $('sources').appendChild(document.createElement('li')).appendChild(a);
}

function fill() {
  const topic = TOPICS[$('topic').value];
  const [hook, post] = topic.f[$('stage').value];
  $('hook').value = hook;
  $('post').value = post.replace('{cta}', $('cta').value);
  const q = encodeURIComponent(topic.t);
  $('yt').href = `https://www.youtube.com/results?search_query=${q}`;
  $('tt').href = `https://www.tiktok.com/search?q=${q}`;
  draw();
}

function wrap(text, max) {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(next).width > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

function draw() {
  const { width: W, height: H } = canvas;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  const vw = video.videoWidth, vh = video.videoHeight;
  if (vw) { // isi penuh 9:16, potong tengah
    const s = Math.max(W / vw, H / vh);
    ctx.drawImage(video, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s);
  }
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const lines = wrap($('hook').value, W - 120);
  ctx.fillStyle = 'rgba(0,0,0,.65)';
  ctx.fillRect(30, 150, W - 60, lines.length * 68 + 36);
  ctx.fillStyle = '#fff';
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 218 + i * 68));
}

const seek = (t) => new Promise((done) => {
  if (Math.abs(video.currentTime - t) < 0.01) return done();
  video.addEventListener('seeked', done, { once: true });
  video.currentTime = t;
});

async function render() {
  const start = Math.max(0, Number($('start').value) || 0);
  if (start >= video.duration) return void ($('status').textContent = 'Titik mulai melewati panjang video.');
  const length = Math.min(Number($('dur').value), video.duration - start);
  busy = true;
  $('render').disabled = true;
  try {
    if (!audio) { // sekali saja per elemen video
      audio = new AudioContext();
      audioOut = audio.createMediaStreamDestination();
      audio.createMediaElementSource(video).connect(audioOut);
    }
    await audio.resume();
    await seek(start);
    draw();
    const stream = canvas.captureStream(30);
    audioOut.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm']
      .find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((done, fail) => { rec.onstop = done; rec.onerror = (e) => fail(e.error); });
    await video.play();
    rec.start(1000);
    const tick = () => {
      draw();
      const t = video.currentTime - start;
      $('status').textContent = `Merekam ${Math.min(t, length).toFixed(0)}/${length.toFixed(0)} dtk. Jangan pindah tab.`;
      if (t < length && !video.ended) requestAnimationFrame(tick);
      else { rec.stop(); video.pause(); }
    };
    tick();
    await stopped;
    const blob = new Blob(chunks, { type });
    const url = URL.createObjectURL(blob);
    URL.revokeObjectURL($('out').src);
    $('out').src = url;
    Object.assign($('dl'), { href: url, download: `klip-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}` });
    $('out').hidden = $('dl').hidden = false;
    $('status').textContent = `Selesai (${(blob.size / 1e6).toFixed(1)} MB).`;
  } catch (e) {
    $('status').textContent = `Gagal merekam: ${e.message}`;
  } finally {
    busy = false;
    $('render').disabled = false;
  }
}

$('file').onchange = () => {
  const file = $('file').files[0];
  if (!file) return;
  URL.revokeObjectURL(video.src);
  video.src = URL.createObjectURL(file);
  video.hidden = false;
};
video.onloadeddata = () => { $('render').disabled = false; draw(); };
video.onseeked = video.ontimeupdate = () => { if (!busy) draw(); };
video.onerror = () => { $('status').textContent = 'Format video tidak didukung browser ini.'; };
$('render').onclick = render;
$('topic').onchange = $('stage').onchange = $('cta').oninput = fill;
$('hook').oninput = draw;
$('copy').onclick = async () => {
  await navigator.clipboard.writeText($('post').value);
  $('copy').textContent = 'Tersalin';
  setTimeout(() => { $('copy').textContent = 'Salin caption'; }, 1500);
};

fill();
navigator.serviceWorker?.register('sw.js');
