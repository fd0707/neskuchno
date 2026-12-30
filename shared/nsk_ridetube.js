'use strict';
// Read only the public RideTube-C MGVF v1 mirror, never the private player file.
// No screen capture, decoder control, audio, network, or stored video.
const fs = require('fs');
const PATH = '/dev/shm/mgu-video-ridetube-mirror';
const W = 384, H = 224, N = W * H;
const HEADER = 64;
const flags = fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK;

function header(io, fd, buf) {
    if (io.readSync(fd, buf, 0, HEADER, 0) !== HEADER || buf.readUInt32LE(0) !== 0x4656474d ||
        buf.readUInt32LE(4) !== 1) throw Error('MGVF başlığı geçersiz');
    const w = buf.readUInt32LE(8), h = buf.readUInt32LE(12), seq = buf.readUInt32LE(16);
    const slot = buf.readUInt32LE(20), slots = buf.readUInt32LE(24);
    if (w < 16 || h < 16 || w > 2048 || h > 2048 || (w | h) & 1 ||
        slots < 2 || slots > 4 || slot >= slots) throw Error('MGVF boyutu geçersiz');
    const size = w * h * 3 / 2;
    return {w, h, seq, slot, slots, size};
}

// Scale each plane directly into the existing map aperture. Letterbox
// non-16:9 sources and keep chroma on even boundaries.
function layout(w, h, out) {
    const scale = Math.min(W / w, H / h);
    const width = 4 * Math.round(w * scale / 4), height = 4 * Math.round(h * scale / 4);
    if (!width || !height) throw Error('Video oranı desteklenmiyor');
    out.fill(16, 0, N);
    out.fill(128, N);
    return [0,1,2].map(i => {
        const k = i ? 2 : 1, cols = width / k, rows = height / k;
        const dst = (i ? N + (i - 1) * W / 2 : 0) + ((H - height) * W + W - width) / (2*k);
        const start = i ? w*h + (i - 1)*w*h/4 : 0;
        const x = new Uint16Array(cols), y = new Uint32Array(rows);
        for (let j=0; j<cols; j++) x[j] = Math.floor((j+0.5)*w/width);
        for (let j=0; j<rows; j++) y[j] = start + Math.floor((j+0.5)*h/height)*w/k;
        return {dst, x, y};
    });
}

function pack(planes, src, out) {
    for (let i=0; i<3; i++) {
        const p = planes[i], x = p.x, y = p.y;
        for (let j=0; j<y.length; j++) {
            const offset = p.dst + j*W, row = y[j];
            for (let k=0; k<x.length; k++) out[offset+k] = src[row+x[k]];
        }
    }
}

class RideTube {
    constructor(log, now) {
        this.log = log;
        this.now = now;
        this.io = fs;
        this.session = null;
        this.stale = null;
    }
    _read(s, initial) {
        const io = this.io, fd = io.openSync(PATH, flags);
        try {
            const st = io.fstatSync(fd);
            if (!st.isFile()) throw Error('Kaynak dosya değil');
            const a = header(io,fd,s.head);
            if (st.size < HEADER + a.slots*a.size) throw Error('MGVF dosyası eksik');
            const source = st.dev + '/' + st.ino + '/' + a.w + 'x' + a.h + '/' + a.slots;
            if (initial || source !== s.source) {
                if (initial && this.stale === source + ':' + a.seq) throw Error('Kare ilerlemiyor, oynatmayı başlat');
                s.source = source;
                s.seq = a.seq;
                s.src = null;
                return false;
            }
            if (a.seq === s.seq) return false;
            if (!s.src) {
                s.src = Buffer.allocUnsafe(a.size);
                s.planes = layout(a.w,a.h,s.out);
            }
            if (io.readSync(fd,s.src,0,a.size,HEADER+a.slot*a.size) !== a.size) return false;
            const b = header(io,fd,s.after);
            // Reject a resize, reset or possible overwrite during the copy.
            if (b.w !== a.w || b.h !== a.h || b.slots !== a.slots ||
                ((b.seq-a.seq) >>> 0) >= a.slots-1 || (b.seq===a.seq && b.slot!==a.slot)) return false;
            pack(s.planes,s.src,s.out);
            s.seq = a.seq;
            return true;
        } finally { io.closeSync(fd); }
    }
    start(cr, rect) {
        const now = this.now();
        const s = {cr, rect, head:Buffer.alloc(HEADER), after:Buffer.alloc(HEADER), out:Buffer.alloc(N*3/2),
            next:now, last:now, since:now, id:0, count:0, ref:null};
        try { this._read(s,true); }
        catch (e) {
            this.log.info('RideTube-C | ' + (e.code==='ENOENT' ? 'Ayna yok, RideTube-C servisini ve oynatmayı kontrol et' : e.code || e.message));
            return false;
        }
        this.session = s;
        this.log.info('RideTube-C | BC açık, yeni kare bekleniyor');
        return true;
    }
    stop(why) {
        const s = this.session;
        if (!s) return;
        this.session = null;
        if (s.ref !== null) s.cr.drop(s.ref);
        this.log.info('RideTube-C | ' + why);
    }
    step(allowed) {
        const s = this.session, now = this.now();
        if (!s) return false;
        if (!allowed() || now < s.last) return this.stop('Park koşulu veya görünüm değişti');
        if (now-s.last > (s.id ? 950 : 1800)) {
            this.stale = s.source + ':' + s.seq;
            return this.stop('Yeni kare gelmedi, haritaya dönüldü');
        }
        if (s.cr.blocked || now + 1 < s.next) return s.id > 0;
        const fps = s.cr.fpsCap > 0 ? Math.min(30,s.cr.fpsCap) : 30;
        s.next = Math.max(s.next + 1000/fps, now + 1000/fps - 12);
        try {
            if (!this._read(s,false)) return s.id > 0;
            const t = this.now();
            if (!allowed() || t-now > 120 || t < now) return this.stop('Kare iptal edildi');
            if (s.ref === null) {
                const r = s.rect;
                s.ref = s.cr.video({target:'panel',klass:'content',z:0,x:r[0],y:r[1],w:r[2],h:r[3],
                    vw:W,vh:H,fps:30,stall_ms:650});
                if (!s.ref) { s.ref = null; return this.stop('Video katmanı açılamadı'); }
            }
            if (!s.cr.frame(s.ref,s.out,++s.id)) return this.stop('Kare reddedildi');
            s.last = t;
            this.stale = null;
            s.count++;
            if (s.id===1) this.log.info('RideTube-C | İlk kare gönderildi, 384x224');
            if (t-s.since >= 5000) {
                this.log.info('RideTube-C | Gönderim ' + (1000*s.count/(t-s.since)).toFixed(1) + ' FPS, sınır ' + fps);
                s.count = 0;
                s.since = t;
            }
            return true;
        } catch (e) { this.stop(e.code || e.message); return false; }
    }
}
module.exports = { RideTube };
