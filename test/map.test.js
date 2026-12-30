'use strict';
// 0.19.0, HORIZON's map window (shared/nsk_map.js, setting mapWindow): hosted only while a source's frames come, open only while they come in our
// window, closed at once on a loss, a pop-up, another look, Hide or a fail-safe; the card comes back in its place. Against the mock service.
const assert = require('assert');
const { test, run } = require('./harness');
const H = require('./helpers');
const { MockCluster } = require('../bench/mock_cluster');
const NskEngine = require('../shared/nsk_engine');
const Map_ = require('../shared/nsk_map');
const M = require('../shared/nsk_model');
const visible = require('../shared/visible');

const HZ = { modeSource: 'manual', manualMode: 'HORIZON', mapWindow: true };
const TURN = { say: 'TURN RIGHT', dist: '300', unit: 'm', metres: 300, road: 'Main Street', kind: 'turn', angle: 90, other: 0, side: 1 };

async function setup(o) {
    const x = o || {};
    const mock = new MockCluster({ path: H.sockPath(), hello: x.hello });
    await mock.start();
    const log = H.makeLog(), settings = H.makeSettings(Object.assign({}, HZ, x.settings)), sig = H.makeSignals(), clock = { t: 1000000 };
    const eng = new NskEngine({ log: log, settings: settings, signals: sig, spec: { id: 'neskuchno', config: {} } },
        { socketPath: mock.path, now: () => clock.t, tickMs: 2000000000 });
    await eng.start();
    const f = { mock, log, settings, sig, clock, eng, kmh: 0 };
    const reply = () => new Promise((res) => { const t = setTimeout(res, 500); eng.cr.once('status', () => { clearTimeout(t); res(); }); eng.cr.status(); });
    /** ms of the fake clock in half seconds: the car's signals, the source (feed), a status reply, the ticks of it */
    f.run = async (ms, feed) => {
        for (let k = 0; k < ms / 500; k++) {
            if (feed) feed();
            sig.speed(f.kmh); sig.rpm(1500);
            if (eng.state !== 'on') { clock.t += 500; continue; }
            await reply();
            for (let i = 0; i < 5 && eng.state === 'on'; i++) { clock.t += 100; eng._tick(); }
        }
        if (eng.state === 'on') await reply();
    };
    f.u = (name, key) => { const l = mock.layers.get(eng.refs[eng.layers.map((y) => y.name).indexOf(name)]); return l && l.uniforms[key]; };
    f.text = (key) => { const t = eng.texts.filter((y) => y.key === key)[0]; return t && mock.layers.get(t.ref).text; };
    f.window = () => { const a = f.u('bg', 'u_mp'), b = f.u(x.settings && x.settings.manualMode === 'ID8M' ? 'isport' : 'horizon', 'u_mp'); assert.deepStrictEqual(a, b, 'both layers agree'); return a[2] > 0; };
    f.card = () => f.text('lbl0');
    f.n = (op) => mock.opsOf(op).length;
    f.show = async () => {
        sig.condition('FAHREN'); sig.speed(0); sig.rpm(0); sig.gear('P');
        assert.ok(eng.show().ok);
        await H.waitFor(() => eng.state === 'on', 3000, 'on');
        await H.sleep(30);
        await f.run(6000);                      // the start-up animation over
    };
    /** showing, with a source and the window open */
    f.live = async (src) => { f.src = mock.mapSource(src); await f.show(); await f.run(2000, f.src.frame); assert.ok(f.window(), 'open\n' + log.lines.slice(-6).join('\n')); };
    f.done = async () => { eng.stop(); await mock.stop(); };
    return f;
}

test('the window: the map target\'s proportions, the shaders\' numbers the module\'s, clear of the zones and of every other text of HORIZON', () => {
    const r = Map_.RECT;
    assert.deepStrictEqual(M.HZ_MAP, r);
    assert.strictEqual(r[2] * 480, r[3] * 1088);
    for (let x = r[0]; x < r[0] + r[2]; x++) for (let y = r[1]; y < r[1] + r[3]; y++) assert.ok(y - 4 >= visible.visibleFromY(x) && !visible.zonesAt(x, y, 4).length, x + ',' + y);
    const m = new M.NskModel(require('../shared/nsk_atlas').meta, { modeSource: 'manual', manualMode: 'HORIZON' });
    m.mapWindow(true);
    for (let i = 0; i < 80; i++) m.step(33, { rpm: 7000, speed: 188, coolant: 90, oil: 95, stage: 'D', gear: 6, program: 'D', driveMode: 4, title: 'A', artist: 'B', cruise: { on: true, speed: 130 }, limitSign: 100, tripKm: 37, tripMin: 44, route: { active: true, turn: TURN } });
    assert.ok(m.uniforms('bg').u_mp[2] > 0);
    const t = m.info();
    m.slots().forEach((s) => {
        const over = s.x < r[0] + r[2] && s.x + s.w > r[0] && s.y < r[1] + r[3] && s.y + s.h > r[1];
        if (over) assert.strictEqual(t[s.key].text, '', s.key + ' is over the map: ' + t[s.key].text);
    });
    assert.deepStrictEqual(m.rect('route'), [0, 0, 1, 1], 'no arrow over the map');
});

test('the status text: videos with their app, target, state and counters; other lines and videos without counters are left out', () => {
    const s = 'target map: slot 0x100 scene 0x1 1088x480: shown\nlayer 3 effect of neskuchno on panel, content z 0: shown\nlayer 7 video of waze-on-cluster on map, content z -5, guide_hold 0: waiting - target parked: parked behind stock\n' +
        '  12 sent, 3 unchanged, 4 within threshold, 9 superseded, 0 settled\nlayer 8 video of vlad-carplay-mirror on panel, content z 0: shown\n  drawn by the target\'s composite; 5 sent, 0 unchanged, 0 within threshold, 1 superseded, 0 settled\nlayer 9 video of x on map, content z 0: stalled\nlayer 10 text of y on panel, content z 0: shown';
    assert.deepStrictEqual(Map_.videos(s), [{ id: '7', app: 'waze-on-cluster', target: 'map', state: 'waiting', any: 28, fresh: 16 }, { id: '8', app: 'vlad-carplay-mirror', target: 'panel', state: 'shown', any: 6, fresh: 5 }]);
    assert.deepStrictEqual(Map_.videos(''), []);
});

test('off by default, and never asked for without a service that hosts, in another look, or without a source whose frames come', async () => {
    assert.strictEqual(H.APP.settings.filter((s) => s.key === 'mapWindow')[0].default, false);
    for (const o of [{ settings: { mapWindow: false } }, { hello: { host_layers: 0 } }, { settings: { manualMode: 'AMBER' } }]) {
        const f = await setup(o), src = f.mock.mapSource();
        await f.show(); await f.run(3000, src.frame);
        assert.strictEqual(f.n('host'), 0, JSON.stringify(o));
        assert.strictEqual(f.eng.state, 'on');
        await f.done();
    }
    const f = await setup();
    await f.show(); await f.run(2000);
    assert.strictEqual(f.n('host'), 0, 'no source');
    f.mock.mapSource(); await f.run(5000);
    assert.strictEqual(f.n('host'), 0, 'a layer whose counters stand still');
    f.mock.mapSource({ state: 'stalled' }); await f.run(3000, f.mock.source.frame);
    assert.strictEqual(f.n('host'), 0, 'stalled');
    assert.ok(/TRIP/.test(f.card()));
    await f.done();
});

test('a source comes: hosted at the window\'s place, open only once its frames come there; the trip card gives way', async () => {
    const f = await setup(), src = f.mock.mapSource({ follows: false });
    await f.show();
    await f.run(2000, src.frame);
    const h = f.mock.opsOf('host');
    assert.strictEqual(h.length, 1);
    assert.deepStrictEqual([h[0].into, h[0].target, h[0].x, h[0].y, h[0].w, h[0].h, h[0].shown], ['panel', 'map', 168, 220, 408, 180, 1]);
    assert.strictEqual(f.eng.map.hosting, 'live', 'the service says live');
    assert.ok(!f.window() && /TRIP/.test(f.card()), 'live without a picture: closed, the card stays');
    src.follows = true;
    await f.run(1500, src.frame);
    assert.ok(f.window());
    assert.strictEqual(f.card(), '');
    assert.strictEqual(f.eng.failCount, 0);
    assert.ok(/map window live \(waze-on-cluster\)/.test(f.eng.health()));
    await f.done();
});

test('a source that never follows the host (the old Mirror client): given back after 4 s, asked for again after a longer wait each time', async () => {
    const f = await setup(), src = f.mock.mapSource({ app: 'vlad-carplay-mirror', follows: false });
    await f.show();
    await f.run(6000, src.frame);
    assert.deepStrictEqual([f.n('host'), f.n('unhost'), f.window()], [1, 1, false]);
    await f.run(12000, src.frame);
    assert.strictEqual(f.n('host'), 2, 'again after 10 s');
    await f.run(12000, src.frame);
    assert.strictEqual(f.n('host'), 2, 'then not before 20 s');
    assert.ok(/TRIP/.test(f.card()));
    await f.done();
});

test('frames stop: closed within 3.5 s, the map given back, the turn of a running route in its place (the trip without one); frames again: open again, one host', async () => {
    const f = await setup();
    await f.live();
    let ms = 0;
    while (f.window() && ms < 10000) { await f.run(500); ms += 500; }
    assert.ok(ms <= 4000, 'closed after ' + ms + ' ms');
    assert.ok(!f.mock.hosted && /TRIP/.test(f.card()), f.card());
    f.eng.route.read = () => ({ active: true, turn: TURN });
    await f.run(500);
    assert.deepStrictEqual([f.card(), f.text('lbl1'), f.text('sub0')], ['TURN RIGHT', '300', 'Main Street']);
    await f.run(20000);
    assert.strictEqual(f.n('host'), 1, 'not asked for while nothing comes');
    await f.run(2000, f.src.frame);
    assert.ok(f.window() && f.card() === '', 'open again');
    assert.deepStrictEqual([f.n('host'), f.n('unhost')], [2, 1]);
    await f.done();
});

test('Mirror off the Dashboard hides its own layer: closed within a second, the place kept; back on it: open within a second, no wait, however often', async () => {
    const f = await setup();
    await f.live({ app: 'vlad_carplay_map' });
    for (let i = 0; i < 5; i++) {
        f.src.state = 'hidden';
        await f.run(1000);
        assert.ok(!f.window() && /TRIP/.test(f.card()), 'closed');
        await f.run(20000);
        f.src.state = 'shown';
        await f.run(1000, f.src.frame);
        assert.ok(f.window(), 'open again');
    }
    assert.deepStrictEqual([f.n('host'), f.n('unhost')], [1, 0]);
    f.src.state = 'hidden';
    await f.run(1000);
    f.mock.source = null;                       // its service stopped while hidden
    await f.run(6000);
    assert.ok(!f.mock.hosted && !f.window(), 'given back');
    await f.done();
});

test('a repeated picture keeps the window open standing; the car moving 10 s under the same picture: frozen, closed', async () => {
    const f = await setup();
    await f.live();
    await f.run(30000, f.src.repeat);
    assert.ok(f.window(), 'a parked map stands still');
    f.kmh = 60;
    await f.run(8000, f.src.repeat);
    assert.ok(f.window());
    await f.run(4000, f.src.repeat);
    assert.ok(!f.window() && f.log.has(/has not changed for 10 s while the car moves/));
    await f.done();
});

test('no status reply at all: nothing is known, closed', async () => {
    const f = await setup();
    await f.live();
    for (let i = 0; i < 40; i++) { f.clock.t += 100; f.sig.speed(0); f.eng._tick(); }
    await H.sleep(30);
    assert.ok(!f.window() && !f.mock.hosted);
    await f.done();
});

test('a BMW pop-up: the map leaves the panel at once (our layers are see-through then), and comes back after it', async () => {
    const f = await setup();
    await f.live();
    f.mock.slotTable = 'slot 0x202 status 2: 0x1000351 class 0 map 1';
    await f.run(500, f.src.frame);
    assert.ok(!f.mock.hosted && !f.window(), 'gone with the pop-up');
    f.mock.slotTable = '';
    await f.run(5000, f.src.frame);
    assert.ok(f.mock.hosted && f.window(), 'back');
    await f.done();
});

test('another look, the setting off, Hide, a fail-safe, the car switching off: the map given back, the layers after it', async () => {
    let f = await setup();
    await f.live();
    f.settings.set('manualMode', 'AMBER');
    await f.run(500, f.src.frame);
    assert.ok(!f.mock.hosted && f.u('bg', 'u_mp')[2] === 0, 'another look');
    await f.run(3000, f.src.frame);
    assert.strictEqual(f.n('host'), 1);
    f.settings.set('manualMode', 'HORIZON');
    await f.run(5000, f.src.frame);
    assert.ok(f.window(), 'HORIZON again');
    f.settings.set('mapWindow', false);
    await f.run(500, f.src.frame);
    assert.ok(!f.mock.hosted && !f.window() && /TRIP/.test(f.card()), 'the setting off while showing');
    assert.strictEqual(f.eng.state, 'on');
    await f.done();
    for (const end of [(g) => g.eng.hide(), (g) => g.eng.failSafe('a test'), (g) => g.sig.condition('PARKEN_BN_NIO')]) {
        f = await setup();
        await f.live();
        end(f);
        await H.waitFor(() => f.mock.conns.length === 0, 2000, 'closed');
        const ops = f.mock.ops.map((o) => o.op), u = ops.lastIndexOf('unhost');
        assert.ok(u >= 0 && u < ops.indexOf('drop'), 'unhost, then the drops');
        assert.ok(!f.mock.hosted && f.mock.liveLayers().length === 0 && f.eng.state !== 'on');
        await f.done();
    }
});

test('the host refused, or taken over by another app: HORIZON goes on with its card, no fail-safe', async () => {
    let f = await setup();
    f.mock.refuse('host', 'not here');
    const src = f.mock.mapSource();
    await f.show(); await f.run(15000, src.frame);
    assert.deepStrictEqual([f.eng.state, f.eng.failCount, f.n('host'), f.window()], ['on', 0, 1, false]);
    assert.ok(/refused: not here/.test(f.eng.map.status()));
    await f.done();
    f = await setup();
    await f.live();
    f.mock.send({ ev: 'hosting', target: 'map', into: 'panel', state: 'waiting', reason: 'target map is hosted by a scene', by: '' });
    await H.sleep(20);
    await f.run(500, f.src.frame);
    assert.ok(!f.window() && f.eng.state === 'on' && f.eng.failCount === 0);
    await f.done();
});

test('ID8 SPORT: BC opens only the left plate, restores it on loss and gives up map on next BC', async () => {
    const f = await setup({ settings: { manualMode: 'ID8M', mapWindow: false } });
    try {
        const src = f.mock.mapSource();
        await f.show();
        await f.run(2000, src.frame);
        assert.strictEqual(f.n('host'), 0);
        f.eng._bcPress(120, 'BC');
        await f.run(2500, src.frame);
        const r = [44, 104, 824, 480], h = f.mock.opsOf('host')[0];
        assert.deepStrictEqual([h.x,h.y,h.w,h.h], r);
        for (const l of ['bg','isport']) assert.deepStrictEqual(f.u(l,'u_mp'),r);
        assert.deepStrictEqual([h.src_x,h.src_y,h.src_w,h.src_h],[152,0,824,480]);
        assert.ok(f.u('bg','u_cut')[3] > 0);
        assert.ok(f.mock.opsOf('layer').find(l=>l.ref===f.eng.refs[0]).z>0);
        assert.ok(f.log.lines.some(line=>line.includes('panel layers:')));
        assert.strictEqual(f.eng.texts.filter(t=>f.text(t.key)==='km/h' && t.key!=='mUnit').length,0);
        assert.ok(f.text('mSpeed') && f.text('mUnit'));
        for (const k of ['lbl1','val0','ln2a','ln2b']) assert.strictEqual(f.text(k), '');
        assert.strictEqual(f.u('isport','u_ic')[3],0);
        assert.ok(f.settings.get('bcPage').includes('id8m:map'));
        f.sig.media('Nefes','Derya Ulug');
        await f.run(500,src.frame);
        assert.strictEqual(f.text('ln2a'),'Nefes');
        assert.strictEqual(f.text('ln2b'),'Derya Ulug');
        await f.run(4500);
        assert.ok(!f.window() && !f.mock.hosted);
        assert.strictEqual(f.text('lbl1'),'Waiting for map');
        await f.run(14000,src.frame);
        assert.ok(f.window());
        f.eng._bcPress(120, 'BC');
        await f.run(1000, src.frame);
        assert.ok(!f.window() && !f.mock.hosted);
        assert.strictEqual(f.text('lbl1'), 'TRIP');
    } finally { await f.done(); }
});
test('CarPlay: local JPEG, matching title and clock on media only, clear stale cover', async () => {
    const media = require('../shared/nsk_media');
    const row = (key,stringValue) => ({key,value:{stringValue}});
    const mp = 'de.bmw.infotainment.entertainment.mediaplayer.MediaPlayer';
    assert.strictEqual(media.metadata([row('COVER_FILE','/tmp/mediaramdisk_hu/covers/../a.jpg')]).file,'');
    assert.throws(()=>media.square(Buffer.from([0,1,2])));
    const pixels = media.square(Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/2wBDAQMDAwQDBAgEBAgQCwkLEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBD/wAARCAAgACADAREAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAj/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAf/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCoFFRoAAAAAAAAAAAAAAB//9k=','base64'));
    assert.strictEqual(pixels.length,384*384*4);
    assert.ok(pixels[2]>pixels[0] && pixels[3]===255);
    const f=await setup({settings:{manualMode:'ID8M',bcPage:'id8m:media'}});
    try {
        await f.show();
        f.sig.media('Test','Artist');
        f.sig.feed(mp,'currentItemMetadata',[row('TITLE','Test'),row('ARTIST','Artist')]);
        f.sig.feed(mp,'currentItemTime',{elapsed:72000,total:123000});
        f.eng.media.pixels=pixels;
        await f.run(500);
        assert.strictEqual(f.text('lbl1'),'1:12 / 2:03');
        assert.strictEqual(f.u('isport','u_ia')[1],1);
        assert.ok(f.eng.assetRefs.cover);
        assert.strictEqual(f.mock.opsOf('bind').filter(o=>o.sampler==='u_cover' && o.asset===f.eng.assetRefs.cover).length,2);
        assert.ok(f.text('mSpeed') && f.text('mUnit'));
        f.eng.media.lines=[{ms:71000,text:'Test'}];
        assert.strictEqual(f.eng.media.update({title:'Test',artist:'Artist'},f.clock.t,true).label,'Test');
        assert.strictEqual(f.eng.media.update({title:'Test',artist:'Artist'},f.clock.t,false).label,'1:12 / 2:03');
        f.sig.media('Other','Artist');
        await f.run(500);
        assert.strictEqual(f.u('isport','u_ia')[1],0);
        assert.strictEqual(f.text('lbl1'),'NOW PLAYING');
        f.eng._bcPress(120,'BC');
        await f.run(500);
        assert.strictEqual(f.u('isport','u_ia')[1],0);
    } finally { await f.done(); }
});

test('CarPlay transitions: Turkish accents, multiple artists, delayed artwork and stale data', () => {
    const m = new (require('../shared/nsk_media').Media)();
    const row=(key,value)=>({key,value});
    const meta=[row('TITLE','Nefes'),row('ARTIST','Derya Uluğ, Asil')];
    const i={title:'NEFES',artist:'Derya Ulug & Asil'};
    m.meta(meta); m.time={elapsed:1000,total:63000}; m.timeAt=50;
    m.meta(meta.concat([row('COVER_FILE','/tmp/mediaramdisk_hu/covers/a.jpg')]));
    m.pixels=Buffer.alloc(4);
    assert.strictEqual(m.update(i,100,false).label,'0:01 / 1:03');
    assert.ok(m.update({title:'Nefes',artist:'Derya Uluğ'},101,false).pixels);
    assert.strictEqual(m.update({title:'Nefes',artist:'Other'},102,false),null);
    assert.strictEqual(m.update({title:'Other',artist:'Asil'},103,false),null);
    m.meta([row('TITLE','Other'),row('ARTIST','Asil')]);
    assert.strictEqual(m.pixels,null);
    assert.strictEqual(m.time,null);
});

test('PNG covers use bounded RGBA decoding and reject broken files',async ()=>{
    const media=require('../shared/nsk_media');
    const decode=b=>new Promise(done=>media.decodeArt(b,done));
    const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACAAAAAYCAIAAAAUMWhjAAAAJklEQVR4nGNkYPjPQEvARFPTRy0YtWDUglELRi0YtWDUglELqAYA78oBL0tqEugAAAAASUVORK5CYII=','base64');
    const pixels=await decode(bytes);
    assert.strictEqual(pixels.length,media.ART_SIZE*media.ART_SIZE*4);
    assert.deepStrictEqual(Array.from(pixels.slice(0,4)),[0,0,255,255]);
    assert.strictEqual(await decode(bytes.slice(0,48)),null);
});

test('Only lift the live hosted ID8 map for the exact duplicate speed overlay, restore on exit',async ()=>{
    const f=await setup({settings:{manualMode:'ID8M',bcPage:'id8m:map'}});
    try {
        const src=f.mock.mapSource();
        await f.show();
        const hud='layer 485 image of carplay_speed_hud on panel, overlay z 10: shown';
        f.mock.slotTable=hud;
        await f.run(3500,src.frame);
        const stack=()=>f.mock.opsOf('set').filter(o=>o.class);
        assert.ok(f.window() && f.eng.mapRaised);
        assert.strictEqual(stack()[0].z,11);
        assert.ok(stack().every(o=>o.class==='overlay' && !o.exclusive && o.ref!==485));
        assert.ok(f.text('mSpeed') && f.text('mUnit'));
        f.mock.slotTable=hud+'\nlayer 499 image of assist on panel, overlay z 7: shown';
        await f.run(1100,src.frame);
        assert.strictEqual(f.eng.mapRaised,false);
        f.mock.slotTable=hud;
        await f.run(1100,src.frame);
        assert.ok(f.eng.mapRaised);
        f.eng._bcPress(100,'BC');
        await f.run(500,src.frame);
        assert.ok(!f.window() && !f.eng.mapRaised);
        assert.strictEqual(stack().slice(-1)[0].class,'content');
    } finally {await f.done();}
});

test('CarTV: transient BC page uses the original map cut, drops on D, no resume or late frame', async () => {
    const f = await setup({ settings:{manualMode:'ID8M',bcPage:'id8m:map',carTV:true} });
    const e = f.eng, raw = Buffer.alloc(1920*720*4), bc = () => e._bcPress(100,'BC');
    let receive, calls = 0;
    e.tv.grab = cb => { receive = cb; calls++; };
    try {
        await f.live();
        assert.ok(!e._tvAllowed());
        f.sig.feed(f.sig.I.CARPLAY,'onScreenChange',{screenOwner:'PROJECTED'});
        assert.ok(e._tvAllowed());
        bc();
        await f.run(500);
        assert.strictEqual(calls,1);
        assert.ok(!f.mock.hosted);
        receive(null,raw);
        await f.run(500);
        const video = f.mock.layers.get(e.tv.session.ref), v = video.opts;
        assert.deepStrictEqual([v.x,v.y,v.w,v.h,v.vw,v.vh,v.fps],[44,104,824,480,384,224,30]);
        assert.strictEqual(video.frames,1);
        assert.ok(f.window() && f.u('bg','u_cut')[3] > 0);
        assert.strictEqual(video.bytes[384*224],128);
        f.sig.gear('D');
        receive(null,raw);
        await f.run(500);
        assert.strictEqual(video.frames,1);
        assert.strictEqual(e.tv.session,null);
        f.sig.gear('P');
        await f.run(2000,f.src.frame);
        assert.ok(f.window() && !e.tv.session);
        bc(); e._tick(); const late = receive;
        bc(); late(null,raw);
        assert.ok(!e.tv.session && f.settings.get('bcPage').includes('id8m:trip'));
    } finally { await f.done(); }
});

test('CarTV: stop on lost projection, stale speed, sleep, motion or a failed capture', async () => {
    const f = await setup({settings:{manualMode:'ID8M',bcPage:'id8m:map',carTV:true}});
    try {
        await f.show();
        const e = f.eng, front = x => f.sig.feed(f.sig.I.CARPLAY,'onScreenChange',x);
        e.tv.grab = () => null;
        for (const stop of [()=>front(1),()=>{ f.clock.t+=2300; },()=>f.sig.speed(1),
            ()=>f.sig.feed(f.sig.I.V2,'statusCarSpeed2',{}),()=>f.settings.set('carTV',false)]) {
            front(0); f.sig.speed(0);
            e._bcPress(100,'BC'); assert.ok(e.tv.session);
            stop(); e._tick();
            assert.strictEqual(e.tv.session,null);
        }
        f.settings.set('carTV',true);
        e.tv.grab = cb => cb(new Error('no capture'));
        e._bcPress(100,'BC'); e._tick();
        assert.ok(!e.tv.session && e.state === 'on');
        e._bcPress(100,'BC');
        f.sig.condition(2);
        assert.ok(!e.tv.session);
    } finally { await f.done(); }
});

test('CarTV capture: single centre frame only, scratch removed, no resumption on capture denial', async () => {
    const cp = require('child_process'), fs = require('fs'), save = cp.execFile;
    const tv = new (require('../shared/nsk_cartv').CarTV)({info(){}}, Date.now);
    let file, frames = 0, result, fail = false;
    try {
        cp.execFile = (bin, argv, opt, cb) => {
            file = argv[4];
            result = [bin, argv.slice(0,4), opt.shell, fs.statSync(require('path').dirname(file)).mode & 511];
            if (fail) { setImmediate(() => cb(new Error('denied'))); return null; }
            fs.writeFile(file, Buffer.alloc(1920*720*4,255), cb);
            return null;
        };
        const cr = {video:()=>1, frame:(ref,px)=>{ frames++; return px[0] === 255; }, drop(){}};
        tv.start(cr,[44,104,824,480]); tv.step(()=>true);
        await H.waitFor(()=>frames === 1,2000,'one sample');
        assert.deepStrictEqual(result,['winston-grabber',['-s','center','-n','1'],undefined,448]);
        assert.ok(tv.session && !fs.existsSync(file));
        tv.stop('BC');
        fail = true;
        tv.start(cr,[44,104,824,480]); tv.step(()=>true);
        await H.waitFor(()=>!tv.session,2000,'capture off');
        assert.strictEqual(frames,1);
        assert.ok(!fs.existsSync(require('path').dirname(file)));
    } finally { cp.execFile = save; tv.stop('test'); }
});

test('CarTV exit 1: a single PNG fallback, correct red pixels, names both failures, respects access denial', async () => {
    const cp = require('child_process'), fs = require('fs'), save = cp.execFile;
    const lines = [], tv = new (require('../shared/nsk_cartv').CarTV)({info:t=>lines.push(t)}, Date.now);
    const chunk = (name,b) => {
        const out = Buffer.alloc(b.length+12);
        out.writeUInt32BE(b.length,0); out.write(name,4); b.copy(out,8); return out;
    };
    const head = Buffer.alloc(13); head.writeUInt32BE(1920,0); head.writeUInt32BE(720,4); head[8]=8; head[9]=2;
    const data = Buffer.alloc((1920*3+1)*720);
    for(let y=0;y<720;y++) {
        const k=y*(1920*3+1);
        data[k]=y?2:1;
        if(!y) data[k+1]=255;
    }
    const png = Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',require('zlib').deflateSync(data)),chunk('IEND',Buffer.alloc(0))]);
    let calls = 0, output, deny = false, badPNG = false;
    const cr = {video:()=>1, frame:(ref,px)=>{ output=px;return true; },drop(){}};
    try {
        cp.execFile = (bin,args,opt,cb) => {
            calls++;
            if (bin === 'winston-grabber') setImmediate(()=>cb(Object.assign(new Error('exit'),{code:1}),'',deny?'permission denied':'no display'));
            else {
                assert.strictEqual(bin,'ivi-screenshot-control');
                assert.deepStrictEqual(args.slice(0,3),['--screenshot','center','-f']);
                fs.writeFile(args[3],badPNG?Buffer.from('bad'):png,cb);
            }
            return null;
        };
        const start = async () => {
            tv.start(cr,[44,104,824,480]); tv.step(()=>true);
            await H.waitFor(()=>!tv.session || tv.session.png,2000,'raw result');
            tv.step(()=>true);
        };
        await start();
        await H.waitFor(()=>!!output,2500,'PNG pixels');
        assert.strictEqual(output[0],77);
        assert.strictEqual(output[384*224-1],77);
        assert.strictEqual(calls,2);
        tv.stop('BC');
        badPNG=true; await start();
        await H.waitFor(()=>!tv.session,2000,'invalid png');
        assert.ok(/PNG.*RAW 1.*display/.test(lines[lines.length-1]));
        deny=true; await start();
        assert.ok(tv.denied); tv.start({},[]); assert.ok(!tv.session && calls===5 && /erişim reddi/.test(lines[lines.length-1]));
    } finally { cp.execFile = save; tv.stop('test'); }
});

// Real MGVF bytes in a temporary file. No head-unit display or player required.
function mirrorFile(ride, w, h) {
    const fs = require('fs'), os = require('os'), path = require('path');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(),'nsk-ride-')), file = path.join(dir,'mirror');
    const size = w*h*3/2, head = Buffer.alloc(64), frame = Buffer.alloc(size);
    [0x4656474d,1,w,h,0,0,3,1,0].forEach((v,i)=>head.writeUInt32LE(v,4*i));
    frame.fill(65,0,w*h); frame.fill(82,w*h,w*h*5/4); frame.fill(157,w*h*5/4);
    fs.writeFileSync(file,Buffer.concat([head,frame,frame,frame]));
    const fd = fs.openSync(file,'r+');
    let seq = 0;
    ride.io = Object.create(fs);
    ride.io.openSync = (p,flags) => {
        assert.strictEqual(p,'/dev/shm/mgu-video-ridetube-mirror');
        assert.ok(flags & fs.constants.O_NOFOLLOW);
        return fs.openSync(file,flags);
    };
    return {
        push(n) {
            seq += n || 1;
            head.writeUInt32LE(seq,16); head.writeUInt32LE(seq%3,20);
            fs.writeSync(fd,head,0,64,0);
        },
        head,
        close() { fs.closeSync(fd); fs.unlinkSync(file); fs.rmdirSync(dir); }
    };
}
test('RideTube-C: same Sport map mask, no CarPlay or capture, next BC, no automatic resume', async () => {
    const f = await setup({settings:{manualMode:'ID8M',bcPage:'id8m:map',rideTube:true,carTV:true}});
    const e=f.eng, m=mirrorFile(e.ride,768,448), bc=()=>e._bcPress(100,'BC');
    try {
        e.captureTV.denied=true;
        await f.live();
        const cut=f.u('bg','u_cut').slice();
        bc(); await f.run(500);
        assert.strictEqual(e.ride.session.id,0);
        assert.ok(!f.mock.hosted);
        m.push(); await f.run(500);
        const layer=f.mock.layers.get(e.ride.session.ref), v=layer.opts;
        assert.deepStrictEqual([v.x,v.y,v.w,v.h,v.vw,v.vh,v.fps],[44,104,824,480,384,224,30]);
        assert.deepStrictEqual(f.u('bg','u_cut'),cut);
        assert.strictEqual(layer.frames,1);
        assert.deepStrictEqual([layer.bytes[0],layer.bytes[384*224],layer.bytes[384*224+192]],[65,82,157]);
        assert.ok(f.window() && f.settings.get('bcPage').includes('map'));
        f.sig.gear('R'); m.push(); await f.run(500);
        assert.ok(!e.tv.session);
        f.sig.gear('P'); await f.run(2000,f.src.frame);
        assert.ok(!e.tv.session && f.window());
        bc(); m.push(); await f.run(500); bc();
        assert.ok(!e.tv.session && f.settings.get('bcPage').includes('id8m:trip'));
    } finally { await f.done(); m.close(); }
});
test('RideTube-C: no source skips page, no screenshot fallback', async () => {
    const f = await setup({settings:{manualMode:'ID8M',bcPage:'id8m:map',rideTube:true,carTV:true}});
    try {
        await f.show();
        f.sig.feed(f.sig.I.CARPLAY,'onScreenChange',{screenOwner:'PROJECTED'});
        f.eng.ride.io = {openSync(){throw Object.assign(Error(),{code:'ENOENT'});}};
        f.eng._bcPress(100,'BC');
        assert.ok(f.log.has(/RideTube-C.*Ayna yok/));
        assert.ok(!f.eng.tv.session && f.settings.get('bcPage').includes('id8m:trip'));
    } finally { await f.done(); }
});
test('RideTube-C: stop on signal loss, D, motion, disabled page or stalled source', async () => {
    const f=await setup({settings:{manualMode:'ID8M',bcPage:'id8m:map',rideTube:true}});
    const e=f.eng, m=mirrorFile(e.ride,640,360);
    try {
        await f.show();
        for (const stop of [()=>f.sig.gear('D'),()=>f.sig.speed(4),()=>{f.clock.t+=2500;},
            ()=>f.settings.set('rideTube',false),()=>{f.clock.t+=1000;}]) {
            f.settings.set('rideTube',true); f.sig.gear('P'); f.sig.speed(0);
            e._bcPress(100,'BC'); m.push(); e._tick();
            assert.ok(e.ride.session && e.ride.session.id===1);
            stop(); e._tick();
            assert.strictEqual(e.ride.session,null);
        }
    } finally {await f.done();m.close();}
});
test('RideTube-C: changing 1280x720 mirror, renderer cap, torn frames and invalid size', () => {
    const Ride=require('../shared/nsk_ridetube').RideTube;
    let now=0, sent=0;
    const log=H.makeLog(),r=new Ride(log,()=>now), m=mirrorFile(r,1280,720);
    const c={video:()=>1,drop(){},frame(){sent++;return true;}};
    try {
        assert.ok(r.start(c,[44,104,824,480]));
        for(let i=1;i<=180;i++) { now=i*1000/30; m.push(); r.step(()=>true); }
        assert.strictEqual(sent,180);
        assert.ok(log.has(/RideTube-C.*30.0 FPS/));
        c.fpsCap=10;
        for(let i=1;i<=30;i++){now+=1000/30;m.push();r.step(()=>true);}
        assert.strictEqual(sent,190);
        const read=r.io.readSync;
        r.io.readSync=function(fd,b,o,len,pos){const n=read(fd,b,o,len,pos);if(pos>=64)m.push(2);return n;};
        now+=120; m.push(); r.step(()=>true); assert.strictEqual(sent,190);
        m.head.writeUInt32LE(99999,8);m.push();now+=120;r.step(()=>true);
        assert.strictEqual(r.session,null);
    } finally {m.close();}
});
run('map.test.js').then((n) => process.exit(n ? 1 : 0));
