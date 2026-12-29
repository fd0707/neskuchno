'use strict';
// Optional CarPlayMedia data. HMI_CID remains authoritative for the current source.
const fs = require('fs');
const path = require('path');
const coverPath = /^\/tmp\/mediaramdisk_hu\/covers\/[a-zA-Z0-9_-]{1,150}\.jpe?g$/i;
const clean = s => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0,64) : '';
function metadata(rows) {
    const t = {};
    (Array.isArray(rows) ? rows.slice(0,128) : []).forEach(r => {
        if (!r) return;
        const k = String(r.key || '').toUpperCase();
        const v = r.value && r.value.stringValue || r.value;
        if (/^(TITLE|ARTIST|ALBUM|COVER_?FILE)$/.test(k) && typeof v === 'string') t[k.replace('_','')] = v;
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
    const im = require('./nsk_jpeg')(bytes,{maxResolutionInMP:0.5,maxMemoryUsageInMB:16,tolerantDecoding:false});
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
        this.track=t; this.key=key; this.time=null; this.pixels=null; this.lines=null;
        this.attempts=0; this.next=0;
    }
    update(i,now,parked) {
        const t=this.track;
        if (!t.title || t.title!==clean(i.title) || (t.artist && t.artist!==clean(i.artist))) return null;
        if (t.file && !this.pixels && !this.loading && this.attempts<5 && now>=this.next) {
            this.loading=true; this.attempts++; this.next=now+1200;
            read(t.file,512*1024,bytes=>{
                this.loading=false;
                if (this.track!==t || !bytes) return;
                try { this.pixels=square(bytes); } catch (_) { /* keep text */ }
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
module.exports={Media,metadata,square,ART_SIZE};
