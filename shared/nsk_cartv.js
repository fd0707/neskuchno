'use strict';
// Private, one-frame scratch space on the HU RAM filesystem. No network,
// audio handling, saved recording or attempt to read protected video.
const fs = require('fs');
const W = 384, H = 224, N = W * H;
const RAW = 1920 * 720 * 4;
function capture(done, session) {
    const execFile = require('child_process').execFile;
    const dir = fs.mkdtempSync('/dev/shm/nsk-tv-');
    const file = dir + '/center.rgb';
    const finish = (err, buf) => {
        try { fs.unlinkSync(file); } catch (e) { if (e.code !== 'ENOENT') err = e; }
        try { fs.rmdirSync(dir); } catch (e) { err = e; }
        done(err, buf);
    };
    try {
        return execFile('winston-grabber', ['-s', 'center', '-n', '1', file], {
            timeout: 850, maxBuffer: 65536, env: Object.assign({}, process.env,
                { PATH: '/usr/bin:/bin:/usr/sbin:/sbin', WAYLAND_DISPLAY: 'wayland-0', XDG_RUNTIME_DIR: '/run/wayland' })
        }, err => {
            if (err) return finish(err);
            fs.stat(file, (e, st) => {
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
        this.session = null;
    }
    start(cr, rect) {
        const now = this.now();
        this.session = { cr, rect, ref: null, next: now, since: now, last: now, count: 0, id: 0,
            buffer: Buffer.alloc(N * 3 / 2) };
        this.log.info('CarTV | BC açık, merkez ekran bekleniyor');
    }
    stop(why) {
        const s = this.session;
        if (!s) return;
        this.session = null;
        if (s.job) { try { s.job.kill(); } catch (e) { /* already done */ } }
        if (s.ref !== null) s.cr.drop(s.ref);
        this.log.info('CarTV | ' + why);
    }
    step(allowed) {
        const s = this.session, now = this.now();
        if (!s) return false;
        if (!allowed() || now < s.last || now - s.last > 950) {
            this.stop('P, hız, CarPlay veya kare akışı kesildi');
            return false;
        }
        if (!s.busy && now + 1 >= s.next && !s.cr.blocked) {
            s.busy = true;
            const fps = s.cr.fpsCap > 0 ? Math.min(30, s.cr.fpsCap) : 30;
            s.next = Math.max(now + 1000 / fps - 12, s.next + 1000 / fps);
            const done = (err, raw) => {
                if (this.session !== s) return;
                s.job = null;
                s.busy = false;
                try {
                    if (err) throw err;
                    const t = this.now();
                    if (!allowed() || t - now > 850 || t < now) return this.stop('Görüntü iptal edildi');
                    if (s.cr.blocked) return;
                    const pixels = atlas(raw, s.buffer);
                    if (s.ref === null) {
                        const r = s.rect;
                        s.ref = s.cr.video({ target:'panel', klass:'content', z:0, x:r[0], y:r[1], w:r[2], h:r[3],
                            vw:W, vh:H, fps:30, stall_ms:650 });
                    }
                    if (!s.cr.frame(s.ref, pixels, ++s.id)) return this.stop('Video katmanı hazır değil');
                    s.last = t;
                    s.count++;
                    if (t - s.since >= 5000) {
                        this.log.info('CarTV | 384x224 gönderim ' + (1000 * s.count / (t - s.since)).toFixed(1) + ' FPS');
                        s.count = 0;
                        s.since = t;
                    }
                } catch (e) { this.stop('Kare alınamadı ' + (e.code || e.message)); }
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
