'use strict';
// Private, one-frame scratch space on the HU RAM filesystem. No network,
// audio handling, saved recording or attempt to read protected video.
const fs = require('fs');
const W = 384, H = 224, N = W * H;
const RAW = 1920 * 720 * 4;
// Accept only a 1920x720 8-bit RGB(A) screenshot. Inflate with a hard byte
// limit and unfilter in short slices so the cluster can keep processing BC and P.
function screenshot(bytes, s, finish) {
    const sig = '89504e470d0a1a0a';
    if (bytes.length < 33 || bytes.toString('hex',0,8) !== sig || bytes.toString('ascii',12,16) !== 'IHDR' ||
        bytes.readUInt32BE(16) !== 1920 || bytes.readUInt32BE(20) !== 720 || bytes[24] !== 8 ||
        (bytes[25] !== 2 && bytes[25] !== 6) || bytes[26] || bytes[27] || bytes[28]) return finish(new Error('PNG formatı veya boyutu uyumsuz'));
    const n = bytes[25] === 6 ? 4 : 3, stride = n * 1920, limit = (stride + 1) * 720;
    const compressed = [];
    for (let p = 8; p + 12 <= bytes.length;) {
        const len = bytes.readUInt32BE(p), name = bytes.toString('ascii',p+4,p+8);
        if (len > bytes.length-p-12) return finish(new Error('PNG eksik'));
        if (name === 'IDAT') compressed.push(bytes.slice(p+8,p+8+len));
        p += 12 + len;
        if (name === 'IEND') break;
    }
    const z = require('zlib').createInflate(), data = Buffer.allocUnsafe(limit);
    let used = 0, y = 0, ended = false;
    function end(e) {
        if (ended) return;
        ended = true;
        finish(e, e ? null : s.raw);
    }
    function rows() {
        if (s.cancelled) return end(new Error('iptal'));
        const until = Math.min(y+12,720);
        for (; y < until; y++) {
            const start = y*(stride+1)+1, filter = data[start-1];
            if (filter > 4) return end(new Error('PNG filtresi'));
            for (let j = 0; j < stride; j++) {
                const i = start+j, a = j<n?0:data[i-n], b = y?data[i-stride-1]:0, c = y && j>=n?data[i-stride-1-n]:0;
                let d = 0;
                if (filter === 1) d = a;
                if (filter === 2) d = b;
                if (filter === 3) d = (a+b)>>1;
                if (filter === 4) {
                    const pa=Math.abs(b-c), pb=Math.abs(a-c), pc=Math.abs(a+b-2*c);
                    d = pa<=pb && pa<=pc ? a : pb<=pc ? b : c;
                }
                data[i] += d;
            }
            for (let x=0; x<1920; x++) {
                const i=start+x*n, k=(y*1920+x)*4;
                s.raw[k]=data[i+2]; s.raw[k+1]=data[i+1]; s.raw[k+2]=data[i]; s.raw[k+3]=255;
            }
        }
        if (y < 720) setImmediate(rows);
        else end(null);
    }
    z.on('error', end);
    z.on('data', part => {
        if (ended) return;
        if (used+part.length > limit) { z.destroy(); return end(new Error('PNG sınırı')); }
        part.copy(data,used); used += part.length;
    });
    z.on('end', () => {
        if (ended) return;
        if (used !== limit) return end(new Error('PNG eksik'));
        rows();
    });
    z.end(Buffer.concat(compressed));
}

function explain(err, stdout, stderr) {
    const text = String(stderr || stdout || '').replace(/\/dev\/shm\/nsk-tv-[^\s]+/g,'[frame]').replace(/[^\x20-\x7e]/g,' ').replace(/\s+/g,' ').trim();
    const code = err.killed ? 'timeout' : String(err.code || err.signal || 'error');
    const denied = /EACCES|EPERM|denied|not permitted|not allowed|unauthori[sz]ed|protected|HDCP|DRM/i.test(code+' '+text);
    const why = denied ? 'erişim reddi veya koruma' : /wayland|display|compositor/i.test(text) ? 'ekran bağlantısı' :
        /usage:|invalid option|unknown option/i.test(text) ? 'komut seçeneği' : code === 'ENOENT' ? 'araç yok' : '';
    const error = new Error([code,why,text.slice(-76)].filter(Boolean).join(' '));
    error.denied = denied;
    error.retryPNG = !denied && (err.code === 1 || err.code === 'ENOENT' || err.killed);
    return error;
}

function capture(done, session) {
    const execFile = require('child_process').execFile;
    const dir = fs.mkdtempSync('/dev/shm/nsk-tv-');
    const png = !!session.png, file = dir + (png ? '/center.png' : '/center.rgb');
    const finish = (err, buf) => {
        try { fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') err = e; }
        try { fs.rmdirSync(dir); } catch (e) { err = e; }
        done(err, buf);
    };
    try {
        const cmd = png ? 'ivi-screenshot-control' : 'winston-grabber';
        const args = png ? ['--screenshot', 'center', '-f', file] : ['-s', 'center', '-n', '1', file];
        return execFile(cmd, args, {
            timeout: png ? 1850 : 850, maxBuffer: 65536, env: Object.assign({}, process.env,
                { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', WAYLAND_DISPLAY: process.env.WAYLAND_DISPLAY || 'wayland-0', XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || '/run/wayland' })
        }, (err, stdout, stderr) => {
            if (err) return finish(explain(err, stdout, stderr));
            if (session.cancelled) return finish(new Error('iptal'));
            fs.stat(file, (e, st) => {
                if (!e && png) {
                    if (!st.isFile() || !st.size || st.size > 8*1024*1024) return finish(new Error('PNG dosya boyutu'));
                    return fs.readFile(file, (bad, bytes) => {
                        if (bad) return finish(bad);
                        try { screenshot(bytes,session,finish); } catch (ex) { finish(ex); }
                    });
                }
                if (e || st.size !== RAW) return finish(e || new Error('1920x720 bekleniyor'));
                // Reuse one raw frame instead of allocating 166 MB/s at 30 fps.
                fs.open(file, 'r', (openError, fd) => {
                    if (openError) return finish(openError);
                    const read = offset => fs.read(fd, session.raw, offset, RAW - offset, offset, (readError, n) => {
                        if (!readError && n && offset + n < RAW) return read(offset + n);
                        fs.close(fd, closeError => finish(readError || closeError ||
                            (offset + n !== RAW ? new Error('Eksik kare') : null), session.raw));
                    });
                    read(0);
                });
            });
        });
    } catch (e) { finish(e); return null; }
}

// Central 1236x720 crop matches the existing 824x480 aperture.
// BGRA to full-range BT.601, U and V side by side below luma.
function atlas(raw, out) {
    if (!raw || raw.length !== RAW) throw new Error('Görüntü boyutu uyumsuz');
    for (let y = 0; y < H; y++) {
        const row = Math.floor((y + 0.5) * 720 / H) * 1920 + 342;
        for (let x = 0; x < W; x++) {
            const k = (row + Math.floor((x + 0.5) * 1236 / W)) * 4;
            const b = raw[k], g = raw[k + 1], r = raw[k + 2];
            out[y * W + x] = (77 * r + 150 * g + 29 * b + 128) >> 8;
            if (!((x | y) & 1)) {
                const u = N + (y >> 1) * W + (x >> 1);
                out[u] = 128 + ((128 * b - 43 * r - 85 * g) >> 8);
                out[u + W / 2] = 128 + ((128 * r - 107 * g - 21 * b) >> 8);
            }
        }
    }
    return out;
}

class CarTV {
    constructor(log, now, grab) {
        this.log = log;
        this.now = now;
        this.grab = grab || capture;
        this.denied = false;
        this.session = null;
    }
    start(cr, rect) {
        if (this.denied) return;
        const now = this.now();
        this.session = { cr, rect, ref: null, next: now, since: now, last: now, count: 0, id: 0,
            buffer: Buffer.alloc(N * 3 / 2) };
        this.log.info('CarTV | BC açık, merkez ekran bekleniyor');
    }
    stop(why) {
        const s = this.session;
        if (!s) return;
        this.session = null;
        s.cancelled = true;
        if (s.job) { try { s.job.kill(); } catch (e) { /* already done */ } }
        if (s.ref !== null) s.cr.drop(s.ref);
        this.log.info('CarTV | ' + why);
    }
    step(allowed) {
        const s = this.session, now = this.now();
        if (!s) return false;
        if (!allowed() || now < s.last || now - s.last > (s.png ? 2600 : 950)) {
            this.stop('P, hız, CarPlay veya kare akışı kesildi');
            return false;
        }
        if (!s.busy && now + 1 >= s.next && !s.cr.blocked) {
            s.busy = true;
            const fps = Math.min(s.png ? 6 : 30, s.cr.fpsCap > 0 ? s.cr.fpsCap : 30);
            s.next = Math.max(now + 1000 / fps - 12, s.next + 1000 / fps);
            const done = (err, raw) => {
                if (this.session !== s) return;
                s.job = null;
                s.busy = false;
                try {
                    if (err && err.denied) {
                        this.denied = true;
                        return this.stop((s.png ? 'PNG ' : 'RAW ') + err.message + ' | Bu oturumda video kapalı');
                    }
                    if (err && err.retryPNG && !s.png && allowed()) {
                        s.rawError = err.message;
                        this.log.info('CarTV | RAW ' + s.rawError + ' / PNG deneniyor');
                        s.png = true;
                        s.last = s.next = this.now();
                        return;
                    }
                    if (err) throw err;
                    const t = this.now();
                    if (!allowed() || t - now > (s.png ? 2400 : 850) || t < now) return this.stop('Görüntü iptal edildi');
                    if (s.cr.blocked) return;
                    const pixels = atlas(raw, s.buffer);
                    if (s.ref === null) {
                        const r = s.rect;
                        s.ref = s.cr.video({ target:'panel', klass:'content', z:0, x:r[0], y:r[1], w:r[2], h:r[3],
                            vw:W, vh:H, fps:s.png ? 6 : 30, stall_ms:650 });
                    }
                    if (!s.cr.frame(s.ref, pixels, ++s.id)) return this.stop('Video katmanı hazır değil');
                    if (s.count === 0 && !s.reported) {
                        this.log.info('CarTV | ' + (s.png ? 'PNG' : 'RAW') + ' kare gönderildi');
                        s.reported = true;
                    }
                    s.last = t;
                    s.count++;
                    if (t - s.since >= 5000) {
                        this.log.info('CarTV | ' + (s.png ? 'PNG' : 'RAW') + ' 384x224 gönderim ' + (1000 * s.count / (t - s.since)).toFixed(1) + ' FPS');
                        s.count = 0;
                        s.since = t;
                    }
                } catch (e) { this.stop((s.png ? 'PNG ' : 'RAW ') + (e.code || e.message) + (s.rawError ? ' / RAW ' + s.rawError : '')); }
            };
            try {
                if (this.grab === capture && !s.raw) s.raw = Buffer.allocUnsafe(RAW);
                s.job = this.grab(done, s);
            } catch (e) { done(e); }
        }
        return this.session === s && s.id > 0;
    }
}
module.exports = { CarTV, atlas };
