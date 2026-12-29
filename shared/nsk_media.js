'use strict';
// Optional CarPlayMedia data. HMI_CID remains authoritative for the current source.
const fs = require('fs');
const path = require('path');
const coverPath = /^\/tmp\/mediaramdisk_hu\/covers\/[a-zA-Z0-9_-][a-zA-Z0-9_. -]{0,149}\.(?:jpe?g|png)$/i;
const clean = s => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0,64) : '';
// Compare complete titles and individual artist credits, never arbitrary prefixes.
const {FOLD} = require('./nsk_fit');
const fold = s => Array.from(clean(s),c=>FOLD[c] || c).join('').toLowerCase()
    .replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").replace(/[–—]/g,'-');
const credits = s => s.split(/\s*[,;•]\s*|\s+(?:&|x|feat\.?|ft\.?|with|\/)\s+/).filter(Boolean);
function matches(t,i) {
    const title=fold(t.title), a=fold(t.artist), b=fold(i.artist);
    if (!title || title!==fold(i.title)) return false;
    if (!a || !b || a===b) return true;
    const names=credits(b);
    return credits(a).some(name=>names.indexOf(name)>=0);
}
function metadata(rows) {
    const t = {};
    (Array.isArray(rows) ? rows.slice(0,128) : []).forEach(r => {
        if (!r) return;
        const k = String(r.key || r.name || '').toUpperCase();
        const v = r.value && r.value.stringValue || r.value || r.stringValue;
        if (/^(TITLE|ARTIST|ALBUM|COVER_?FILE)$/.test(k) && typeof v === 'string') t[k.replace('_','')] = v.trim();
    });
    return { title: clean(t.TITLE), artist: clean(t.ARTIST), album: clean(t.ALBUM),
        file: coverPath.test(t.COVERFILE) ? t.COVERFILE : '' };
}
function clock(ms) {
    const s = Math.floor(ms/1000);
    return Math.floor(s/60) + ':' + ('0'+s%60).slice(-2);
}
const ART_SIZE = 384;
function square(bytes) {
    return resample(require('./nsk_jpeg')(bytes,{maxResolutionInMP:1,maxMemoryUsageInMB:20,tolerantDecoding:false}));
}
function resample(im) {
    const w = im.width, h = im.height, side = Math.min(w,h);
    if (side < 16 || Math.max(w,h)>1024) throw Error('dimensions');
    const n = ART_SIZE, out = Buffer.alloc(n*n*4);
    const src = new Uint32Array(im.data.buffer,im.data.byteOffset,w*h);
    const dst = new Uint32Array(out.buffer,out.byteOffset,n*n);
    const xs = new Uint32Array(n);
    for (let x=0;x<n;x++) xs[x]=Math.floor((w-side)/2+(x+0.5)*side/n);
    for (let y=0;y<n;y++) {
        const row = w*Math.floor((h-side)/2+(y+0.5)*side/n);
        for(let x=0;x<n;x++) dst[y*n+x]=src[row+xs[x]];
    }
    return out;
}
// Decode phone PNGs asynchronously. Bound inflated bytes on Node 8 too.
function decodeArt(bytes,done) {
    let info;
    try {
        if (bytes[0]!==137) return done(square(bytes));
        info=require('./nsk_png')(bytes);
    } catch (_) { return done(null); }
    const stream=require('zlib').createInflate(), parts=[];
    let n=0, ended=false;
    function finish(out) { if (!ended) { ended=true; done(out); } }
    stream.on('data',b=>{
        n+=b.length;
        if (n>info.limit) { stream.destroy(); finish(null); }
        else parts.push(b);
    });
    stream.on('error',()=>finish(null));
    stream.on('end',()=>{
        if (ended || n!==info.limit) return finish(null);
        try { finish(resample(require('./nsk_png')(bytes,Buffer.concat(parts)))); }
        catch (_) { finish(null); }
    });
    stream.end(info.compressed);
}
function read(file,limit,done) {
    fs.open(file,fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK,(err,fd)=>{
        if(err) return done(null);
        fs.fstat(fd,(e,s)=>{
            const end = data=>fs.close(fd,()=>done(data));
            if(e || !s.isFile() || !s.size || s.size>limit) return end(null);
            const bytes = Buffer.alloc(s.size);
            fs.read(fd,bytes,0,s.size,0,(error,n)=>end(!error && n===s.size ? bytes : null));
        });
    });
}
class Media {
    constructor(dir) { this.dir=dir; this.meta(null); }
    meta(v) {
        const t = metadata(v), key = JSON.stringify(t);
        if (key === this.key) return;
        const same = this.track && t.title && t.title===this.track.title && t.artist===this.track.artist;
        if (!same) { this.time=null; this.lines=null; }
        if (!same || t.file!==this.track.file) this.pixels=null;
        this.track=t; this.key=key; this.status='veri bekleniyor'; this.checked=null;
        this.invalid=false; this.attempts=0; this.next=0;
    }
    update(i,now,parked) {
        const t=this.track;
        if (!this.checked || this.checked.title!==i.title || this.checked.artist!==i.artist) {
            this.checked={title:i.title,artist:i.artist,ok:matches(t,i)};
        }
        if (!this.checked.ok) {
            this.status=!t.title ? 'CarPlay bilgisi yok' : 'parca veya sanatci eslesmedi';
            return null;
        }
        if (!t.file) this.status='kapak dosyasi bildirilmedi';
        if (t.file && !this.pixels && !this.loading && !this.invalid && now>=this.next) {
            this.loading=true; this.attempts++; this.next=now+(this.attempts<5 ? 1200 : 10000);
            this.status='kapak okunuyor';
            read(t.file,1024*1024,bytes=>{
                if (this.track!==t || !bytes) {
                    this.loading=false;
                    if (this.track===t) this.status='dosya gecikti veya okunamadi';
                    return;
                }
                decodeArt(bytes,pixels=>{
                    this.loading=false;
                    if (this.track!==t) return;
                    this.pixels=pixels;
                    this.status=pixels ? 'okundu' : 'resim okunamadi';
                    this.invalid=!pixels && this.attempts>=5;
                });
            });
        }
        if (parked && this.dir && !this.lines) {
            this.lines=[];
            read(path.join(this.dir,'lyrics.json'),65536,bytes=>{
                if (this.track!==t || !bytes) return;
                try {
                    const raw=JSON.parse(bytes.toString());
                    const data=(Array.isArray(raw) ? raw : [raw]).find(x=>x && x.title===t.title && x.artist===t.artist);
                    if (!data) return;
                    if(Array.isArray(data.lines))
                        this.lines=data.lines.map(l=>Array.isArray(l) ? {ms:l[0]*1000,text:l[1]} : l).filter(l=>l && Number.isFinite(l.ms) && l.ms>=0 && clean(l.text)).sort((a,b)=>a.ms-b.ms);
                } catch (_) { /* optional local timed text */ }
            });
        }
        let label=t.album && t.album!==t.title ? t.album.slice(0,22) : '';
        const v=this.time;
        if(v && now-this.timeAt<5000 && Number.isFinite(v.elapsed) && v.elapsed>=0 && Number.isFinite(v.total) && v.total>=v.elapsed && v.total>0) {
            label=clock(v.elapsed)+' / '+clock(v.total);
            if(parked && this.lines && now-this.timeAt<3000) {
                const line=this.lines.reduce((a,l)=>l.ms<=v.elapsed ? l : a,null);
                if(line && v.elapsed-line.ms<8000) label=clean(line.text).slice(0,24);
            }
        }
        return {pixels:this.pixels,label:label};
    }
}
module.exports={Media,metadata,square,ART_SIZE,decodeArt};
