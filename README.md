# Neskuchno BC Map • ID8 SPORT 0.23.14

Bu bağımsız deneme sürümü [Neskuchno 0.23.0](https://github.com/sargsyanvlad/neskuchno/tree/4e6c97494b7126bfb656fe331454f7ebb0cac47c) temelinde hazırlandı. G23'te veya gerçek bir araçta doğrulanmadı. Aşağıdaki özgün proje belgeleri esas geliştiriciye aittir.

![Örnek harita verisiyle ID8 SPORT](preview/id8m_map.png)

## Park halinde deneme

- Kaynak ağacı MGU Store için hazırlanmıştır. ZIP bir kurulum paketi değildir. Gerçek derlemeyi Store kendi oap-sdk kitiyle yapar. Uygulama kimliği özgün proje ile aynıdır (neskuchno). İki kaynağı birlikte etkinleştirmeyin. Orijinal kaynağı ve önceki sürümü geri dönüş için saklayın.
- [Güvenlik bilgilerini](docs/SAFETY.md) ve [park testlerini](docs/PARKED_TEST_PLAN.md) okuyun. P konumunda, otomatik açılış kapalıyken deneyin. Diğer kadran uygulamalarını durdurun.
- Harita için cluster-render üzerinde host_layers ve map hedefinde çalışan bir kaynak gerekir. Örneğin CarPlay Map Mirror 0.2.0 ile CarPlay Dashboard'da Google Maps rotasını gösterin. Önce orijinal kadranda harita akışını doğrulayın. Uygulama harita sağlayıcısını kendisi seçmez.
- ID8 SPORT seçin. Bilgi paneli ve BC tuşuyla geçiş açık olsun. Göster seçin. HORIZON harita anahtarı bu temayı etkilemez.
- Kısa BC basışları lastikler → harita → yol bilgisayarı → medya → tüketim → lastikler sırasını izler. Seçim saklanır. Kaynak kesilirse Waiting for map görünür. BC ile sayfa değiştirilebilir.
- BMW uyarıları, hız ve vites görünmüyorsa Gizle ile çıkın. Gerekirse harita yansıtmayı ve uygulamayı durdurun. Sürüşte denenmemiştir.

## 0.23.14 • RideTube-C

- [onurciner/ridetube-c](https://github.com/onurciner/ridetube-c) uygulaması ve ortak görüntü üreten ytdec servisi (0.5.14 veya uyumlu sürüm) gerekir. Standart RideTube ve CarTV bu kaynağı sağlamaz. Roiteam Cluster Media kapalı kalsın.
- Park halinde ID8 SPORT, bilgi paneli, BC tuşu ve **RideTube-C** seçeneğini açın. Eski CarTV seçeneği kapalı kalabilir. İkisi açıksa RideTube-C önceliklidir. Ekran yakalamaya geçiş yapılmaz.
- RideTube-C'de videoyu ana ekranda oynatın ve açık bırakın. Kısa BC ile haritaya gelin. Sonraki kısa basış sol panele video getirir. Bir sonraki basış yol bilgisayarına geçer. Video seçimi kaydedilmez.
- P ve sıfır hız doğrulanamazsa video gösterilmez. Kaynak yoksa sayfa atlanır. Kare akışı durursa harita sayfasına dönülür. Yeniden başlatmak için BC gerekir.
- Günlükte RideTube-C satırı ilk kareyi, 5 saniyelik gönderim hızını ve durma nedenini bildirir. 384×224, hedef en çok 30 FPS. Gerçek gösterim hızı kaynağa, yük ve servis sınırlarına bağlıdır. Paylaşılan MGVF v1 dosyası salt okunur. Ses ve oynatma RideTube-C'de kalır.

## 0.23.13 • Varış saati

ID8 SPORT haritasında üst bant Mesafe, Süre ve Varış alanlarını gösterir. Yönü haritadan takip edin. Saat Türkiye saatidir (UTC+3). Geçerli varış saati yoksa kalan saniye kullanılır. İkisi de yoksa çizgi görünür. Video aktarımı değişmedi.

## 0.23.12 • Rota özeti

Haritada kalan süre ve mesafe için Guidance.finalDestinationInfo okunur. Kavşak mesafesi hedefe kalan yol yerine kullanılmaz. Birimi doğrulanmayan mesafe ve eksik süre çizgiyle gösterilir. İki değer de yoksa dönüş kartı korunur. Rota açıkken Günlük → HEDEF satırını kontrol edin. CarTV için ekran erişimi hâlâ gereklidir.

## 0.23.11 • ID8 Sport

Yağ ve yakıt çubukları yedi dilimli. Haritada hedef mesafesi ile dönüş ayrıdır. Hedef süresi doğrulanamadığında çizgi çıkar. Süre alanları araçta doğrulanmadı.
Günlük → PENCERE, BMW penceresine geçiş kararını gösterir. Arama ayarı diğer açılır pencereleri de etkiler. Uyarılar görünmezse Gizle ile çıkın. Ekran izni reddedilirse CarTV uygulama süreci boyunca devre dışı kalır.

## 0.23.10 • CarTV görüntü alma

Araçtaki ekran oturumu ayarları korunur. RAW çıkış kodu 1, eksik araç veya zaman aşımında, erişim reddi ya da koruma bildirilmediyse aynı izinlerle ivi-screenshot-control yöntemi denenir. PNG daha yavaştır ve saniyede en fazla altı kare hedefler. İlk karede ve beş saniyelik aralıklarla Günlük → CarTV satırında yöntem görünür. Her iki yöntem de başarısız olursa son iki hatanın özetleri gösterilir. Araçta doğrulanmadı.

## 0.23.9 • CarTV denemesi

Ayarlar → CarTV seçeneği varsayılan olarak kapalıdır. Açıldığında araç P'de ve hız sıfırken CarPlay'i ön plana getirin, CarTV videosunu merkez ekranda tam açın. ID8 Sport'ta haritadan sonra bir kısa BC basışı yansıtmayı başlatır. Sonraki basış yol bilgisayarına geçer. Video seçimi kaydedilmez. Sürüşte, belirsiz sinyalde veya CarPlay kapanınca devreden çıkar. Ses CarPlay'de kalır.

Yalnız CarTV'yi tanımaz. CarPlay ön planda olduğu sürece ekranın ortasını, bildirimler dahil, yansıtır. Görüntü sol panelin eğimli kenarlarında kırpılır. CarPlay'in ön planda olduğu sinyali ilk kez gelmediyse BMW menüsünden tekrar CarPlay'e dönün. Korunan görüntü siyah çıkabilir.

Günlükte CarTV | satırı yaklaşık beş saniyede bir gönderim hızını veya son durma nedenini verir. 384×224, 30 FPS hedefi yaklaşık 3,87 MB/sn ham aktarım gerektirir. Gerçek ekran hızı ölçülmedi. 1920×720 BGRA merkez ekran, onScreenChange, winston-grabber erişimi ve panel video desteği gerekir. Yetki yoksa deneme kapanır. Araçta test edilmedi.

İncelenen örnekler [carplay-map-cluster](https://github.com/isaakbruno2/carplay-map-cluster) ve [mgu-media-client](https://github.com/leschi/mgu-media-client). Ayrı kurulumları gerekmez.

## 0.23.8 • ID8 SPORT

- Ayarlar içinde “Arama ve medya pencerelerinde BMW kadranına geç” seçeneğini kapatınca uygulama 0x201 ve 0x202 pencereleri için geri çekilmez. Arama dışında listeler de etkilenebilir. BMW ekranı kendisi devralırsa bu ayar engellemez. Sürüş asistanı ayrı çalışır.
- “P’de motor durunca kadranı koru” açıkken en az 11 saniyedir çalışan kadran P ve sıfır hızda 12 ve 5 durumlarında korunur. Ekran hizmeti kaybolunca veya araç uykuya geçince bırakılır. Yeni oturum için otomatik açılış ayarı ayrıdır.
- Anlık tüketimin sağında Ø ile BMW yol bilgisayarı ortalaması görünür. Veri yoksa çizgi çıkar.

## 0.23.7 • ID8 SPORT

Haritada sağdaki kapağın alt bölümünde şarkı ve sanatçı bilgileri görünür. Başlık iki satıra kadar sığdırılır. Kapak gelmezse yazılar kalır. CarPlay ve ana ekran bilgileri üç saniyede bir tekrar okunur. Ortak sanatçı ve aynı başlık aranır. Geciken kapak dosyası yeniden denenir. Günlük ilk sayfasında `MEDYA |` satırı son durumu gösterir.

Yakıtın yanında BMW'nin bildirdiği kalan menzil görünür. Bilgi yoksa çizgi gösterilir.

Günlükte `carplay_speed_hud: harita onde istendi` görünürse Neskuchno, kendi katmanlarının sırasını değiştirerek harita videosunu ikinci hızın önüne almayı dener. Yalnızca ID8 SPORT haritası açıkken, aynı hız katmanı overlay z 10'da saptanırsa ve başka bir uygulamanın ek katmanı yoksa devreye girer. Haritadan çıkınca eski sıralama geri gelir. Bu işlem servis tarafından katman sırasına göre yerleştirilen hosted video gerektirir. Diğer uygulamaları kapatmaz. Park halinde hem haritayı hem vitesin altındaki ana hızı kontrol edin.

BC ile medya sayfasına geçin. Kapak sol paneli doldurur. Harita sayfasında güç ve tork yerine sağda kapak gösterilir. Yağ sıcaklığı, kalan yakıt ve anlık tüketim için alt bölümde araç uyarılarının üstünde yer ayrılmıştır. Şarkı ve sanatçının yanında BMW CarPlayMedia verisi eşleştiğinde süre, araç desteklenen JPEG veya PNG sağladığında kapak gösterilir. Kapak için internet sorgusu yapılmaz. Okunamayan veya çok büyük kapaklarda yazılı görünüm korunur.

İsteğe bağlı olarak uygulamanın kendi veri klasöründeki `lyrics.json` dosyasından, P konumunda ve hız sıfırken zamanlı metin gösterilir. En fazla 64 KiB boyutunda bir liste kullanın. Her kayıtta `title`, `artist` ve `lines` bulunur. Satırlar `{"ms": 1000, "text": "Deneme"}` veya `[1, "Deneme"]` biçimindedir. İkinci biçimde süre saniyedir. Yalnızca kullanım hakkınız olan içerik ekleyin. Spotify veya Apple Music üzerinden otomatik söz indirme yoktur.

Harita üzerinde ikinci bir hız görürseniz araç park halindeyken BC ile haritayı açın. Birkaç saniye sonra Neskuchno içinde Günlük düğmesine bir kez basın. İlk ekrandaki `HARITA | Kaynak` satırı son görülen kaynağı ve ek katmanları listeler. Saatini de kontrol edin. Ham günlükte aynı kayıt `map window: panel layers:` ile başlar. Katman listesi görüntünün içine çizilen yazının kaynağını tek başına kanıtlamaz.

## Geliştirici notları

ID8 SPORT haritası (44,104) konumundaki 824×480 alanın içinde sol panelin eğimli kenarlarını izler. Kaynak kırpmayı destekliyorsa 1088×480 görüntünün x=152’den başlayan bölümü 1:1 kullanılır. Kadran hızı vitesin altında çizer. Dış kaynak tarafından haritaya eklenmiş bir hız yazısı ayrıştırılmaz. Kadranın sol alttaki sürüş modu etiketinin metin kutusu merkez korunarak daraltıldı. Bu sayede sol kenarı panel dışına taşmıyor. Şematik harita sadece önizleme aracında kullanılır. Araç kodunda yoktur.

    node tools/pack_shaders.js
    node tools/make_preview.js
    NSK_SAMPLE_MAP=1 python3 -I tools/render.py id8m_map --full /tmp/id8-preview
    node test/run_all.js

---
# Neskuchno

*"Neskuchno" is the Russian "нескучно", "not boring".*

A custom instrument-cluster app for the BMW G05 X5 (iDrive 7) with seven looks, drawn on the 1920x720 cluster panel through
cluster-render (the cluster service of the idrive-apps project) and installed by mgu Store. Russian summary: [README.ru.md](README.ru.md).

> **Unofficial.** An independent hobby project, not affiliated with, endorsed by or connected to BMW AG. BMW and the names of its models are trademarks of their owners and are used here only to say which car this is for.

> **Status: 0.23.14, not verified on a car.** Everything here was built and tested on the bench: a mock of the cluster-render socket, the mgu kit's stub head unit, and
> a software WebGL renderer that draws the app's real shaders. The pictures in `preview/` are not photos of a car. What must be checked on the car, and in what
> order, is in [docs/PARKED_TEST_PLAN.md](docs/PARKED_TEST_PLAN.md). Read [docs/SAFETY.md](docs/SAFETY.md) before the first Show.
>
> **What the car has shown so far:** 0.2.0 blanked the whole cluster about 1.5 s after its first Show. 0.2.1 (a much lighter ribbon shader) ran once, parked, for about 18 s and
> did not blank it. 0.3.0 fixed what that run showed (windows with bits of BMW's gauges, a dead right ribbon, an unreadable LIMIT line, BMW's media / tyre / trip widget gone);
> 0.3.0 to 0.8.0 have not been run on the car; 0.9.0 ran once, standing in D (one photo, the cluster not blanked); 0.9.1 to 0.9.5 not yet; 0.9.6 or 0.9.7 ran parked on Dec 7 (M, every reading shown, the cluster not blanked);
> 0.9.15's route card showed CarPlay's turns in the widget (Dec 9, the owner's word; no photo yet). 0.12.2 ran on Dec 10, standing in D during a CarPlay route (ID8 and LENS, a look taken out in 0.19.2; two photos, the cluster not blanked), AMBER on Dec 11 (one photo). CURVE (0.10.0), HORIZON (0.15.0) and POKER (0.16.0; redrawn in 0.18.0) have not run on the car.
> If the cluster goes dark, press Hide, wait, and report.

![M, the default look and the car's Sport: this app's real shaders in a software renderer](preview/m_drive.png)

(This app's real shaders in a software renderer, not a photo of a car. Open `preview/index.html` for every scene. What still differs from the APEX prototype the
ribbons come from is listed in [STATUS.md](STATUS.md).)

## What it does

| Mode | Look | Follows the car's drive mode |
|---|---|---|
| M | the M cars' own cluster, redrawn Dec 5 2026 after the owner's ID7 Sport picture: two mirrored boomerang rev counters 0-8 (brushed bands in a white rim, lit to the rpm with a red bar, the red end and amber under it), the squared numerals, `6D` big over a rail and the speed; its readings rearranged in 0.21.0 after the owner's photo of an M car's cluster: corner arcs with a needle for the fuel (left) and the coolant (right); in the left wing the oil's temperature and the turbo's boost, each a number over a bar; in the right one, a page at a time since 0.22.0, the trip (its time, length and average speed), now playing, the current consumption (its number over a bar, the average under it) or the tyres (no M logo) | Sport, Sport+ (since Dec 7 2026, when SPORT went); the default and the fallback (and the car's Comfort on a service without text layers) |
| ID8 | the curved-display cluster in Neskuchno's own drawing (0.9.0; larger since Dec 6 2026): two glass chevrons at the sides, the speed lit along the left edge, the rpm along the right, a faint triangle mesh behind the big speed, the gear in the right chevron, the temperatures in the left one | by hand only |
| ID8 SPORT | a sport version (0.9.0; the plate 1.12 times as large since Dec 7 2026; every piece redrawn in detail in 0.20.0): a wide arrow of blue engraved glass with the whole car seen from above, its tyres' pressures and temperatures on leaders round it, a red stripe breaking up into lines, the gear on a dark band over the speed, a tall slanted rev bar lit red, the power and the torque, segmented coolant and fuel gauges | Comfort, Comfort+, Individual, Eco Pro, Adaptive (since Dec 5 2026, the owner's choice) |
| CURVE | (0.10.0) after the owner's picture of BMW's curved-display cluster, as close as Neskuchno's own drawing goes: two silver-edged glass chevrons, the speed 0-220 on the left one (its band lit from the foot to the speed, a flare where the light ends; the glass lit below a fixed cut, a pale beam in it, as the picture), the rpm 0-8 on the right one (red from the car's limit), the drive mode in a blue box at its foot; the speed big with km/h right of the left chevron, `D` (or `S4` / `M4`) left of the right one, the numerals, the speed and the gear in the picture's thin round type (Inter Light); a lattice round the cover; in the middle now playing (a cover tile, the title in amber, the artist), BC: the consumption now / tyres / trip. Differs from the picture: the drive mode's name lies flat (text layers are not turned), the rpm where the picture has ePower %, no song progress (the car sends none), a generic cover tile (no album art), the speed about 30 px further right | by hand only |
| AMBER | (0.12.0) after the owner's pictures of a lens-shaped BMW cluster, in Neskuchno's own drawing: the two dials are one glass outline with a notch between them (measured from the picture), the speed 0-260 round the left lobe (20 apart to 60, 40 after, as the picture), the rpm 0-7 round the right one (red from the car's limit); the glass lit amber near the value, with a flare and a thin cream beam into the dial, warm ticks; a night road with dashed lanes and a car from behind between the dials, a warm sky over the hills; the speed big with km/h under it, `D` (or `S4` / `M4`) and the drive mode in the right lobe, the widget over it (the tyres; BC: the trip, now playing, the consumption now); under the dials the fuel bar (no range since 0.17.3: BMW's strip shows it) and the coolant over its bar, the assistants in the box under the road. Not drawn: the picture's clock, outside temperature and BMW logo (the cowl, BMW's mark), its photo of an X5 (a car of Neskuchno's own drawing, no badge). LENS (0.11.0, the same dials in white and blue light) went in 0.19.2, on the owner's word | by hand only |
| HORIZON | (0.15.0) Neskuchno's own design, the owner's pick of three new concepts: the rpm as dawn on a curved horizon, the light spreading from the middle both ways (red past the predicted limit), the scale 1-7 mirrored under the line; the speed big over it as the sun, the gear beside it (D6), the drive mode under it; on the left the trip card (its length, time and average speed; since 0.17.3, 0.17.2's range card before), the route card in its place during a route; the widget (now playing, the consumption now, the tyres) on the right; the coolant, the oil, the power and the torque in a row under the horizon, each over a thin bar | by hand only |
| POKER | (0.16.0; since 0.18.0 redrawn after the owner's picture of a poker-chip cluster) two dials on black, each ringed with eight ivory chips: the speedometer 0-260 with a red band to the speed, the rev counter 0-7 with a bronze band to the rpm (red past the predicted limit), ticks, numerals and a glowing needle; the speed and km/h in the left dial, the gear and x1000 rpm or READY / OFF in the right; the drive mode in a red hexagonal box between them; three cards under it (the oil, the boost, the coolant, each with a bar), BC turns them to the trip, now playing or the consumption now; the row: the fuel's bar, the sign, the lane keeping, the car on the road, the tyres. Not drawn: the picture's clock, outside temperature and range (BMW's strip shows them), its logos | by hand only |

Every look shows the car's own drive mode (COMFORT, INDIVIDUAL, ECO PRO, SPORT PLUS ...) and `· S` / `· M` when the gearbox is in its sport / manual programme (0.7.0).
ID8, ID8 SPORT, CURVE, AMBER, HORIZON and POKER need a cluster-render that draws text layers (0.8.11+): their numerals and readings are text; without them the app shows M instead.

- Always on screen: the speed, the rpm on the look's own rev counter, the gear with the D / M / S selector, the coolant and oil temperatures, the car's drive mode.
- **Info block** (0.3.0) under the speed: average consumption (the range until 0.17.3: BMW's strip under the panel shows it, so no look shows it twice), the four tyre pressures in the car's unit, and now playing (title and artist, Latin or Cyrillic) or,
  when nothing plays, the trip. BMW's own widget with this data is taken off screen by the cluster while the panel is up, so the block redraws it from the car's signals,
  with the service's text layers. A dash where there is no data.
- **The widget on the right, as the G05's own cluster** (0.9.12): every look keeps its on-board computer widget right of the middle, where BMW puts it.
  ID8: one card in the right chevron (the gear moved beside the speed); ID8 SPORT: in the plate's left part (0.14.0);
  M: its right wing.
- **Pages on the BC button** (0.9.4; the lists since 0.9.12): a short press of BC on the left stalk turns the shown look's widget to its next page; a longer hold is BMW's.
  Since 0.23.0 every look has the pages made for M in 0.22.0, one thing at a time: the trip (its length, time, average speed), now playing (a long
  title in two lines), the current fuel consumption (the number, a bar with a mark at the average, the average) and the tyres (pressures and temperatures).
  M: trip / now playing / consumption / tyres; ID8 the same and then nothing; ID8 SPORT and AMBER: tyres / trip / now playing / consumption;
  CURVE: now playing / consumption / tyres / trip; HORIZON: now playing / consumption / tyres (the trip always on its left);
  POKER: its three gauges / trip / now playing / consumption (the tyres always in its row).
  Small dots show the page for a moment after a press. Each look keeps its page across restarts; setting
  `bcButton` turns it off. Read only: the press is read from the stalk's switches (the car sent it on Dec 7 2026; every raw value is logged).
- **The route card** (0.9.10): during a CarPlay route (or BMW's own) each look shows the next turn: an arrow, what to do, the distance as the
  car writes it, a bar over the last kilometre, the street. Since 0.17.0 the card stays in a place of its own in every look (M and ID8 under the
  speed, ID8 SPORT in the plate's top band, CURVE under its widget, AMBER over the road, HORIZON on the left,
  POKER over its drive mode's box) while BC turns the widget's pages; before, it was a page of the widget in most looks. The turn is read by one question to the car's guidance list
  (`GuidanceEventList.queryContent`, a read that changes nothing, allowed by the owner). 0.9.12 and 0.9.13 drew no arrows on the car (Dec 8 2026): the Log view showed the car refusing
  the question for one kind of event its firmware does not know (`INCLUDE_ALONG_MAIN_ROAD`); 0.9.15 asks without a kind the car refuses
  (the Log view's key lines show each step), and **with 0.9.15 the arrows showed on the car** (Dec 9 2026, the owner's word; the turn and distance against the phone not reported yet). Setting `route`. CURVE and AMBER show it in their middle.
- **READY and OFF in the tachometer** (0.9.11), as BMW's own cluster: READY while Auto Start/Stop has the engine stopped, OFF with the ignition on and the
  engine off, in place of the rev counter's unit (ID8: under the gear). From the vehicle state and the rpm the app reads already; not yet seen on this car.
- **The log as QR codes** (0.9.8; 0.9.9: the key lines in full first, one photo read by eye): Log on the app page then shows the app's log, newest first, as QR codes, two a screen; photos of the screens are read back
  with `tools/read_log_qr.py` (`pip install pillow zxing-cpp`; `python3 -I tools/read_log_qr.py photos/ -o log.txt`). Each code is plain text.
- **Warm-up line** (0.8.0) under the LIMIT chip: `WARM-UP · 12 MIN LEFT` while the oil (and the gearbox oil, when the car
  sends it) warms up, from the rate it warms at; `READY` when it is warm (where the cold-oil limit ends, 83 °C at a 6500 ceiling; a tick on the oil bar marks it).
  In P after a hard drive, `TURBO COOL-DOWN · 1:58`: an estimate from the load, advice only. Setting `warmup`.
- **Designs** (setting `design`): Neon (the default since 0.6.0: glowing), Bold (easiest to read), Classic and APEX (closest to the prototype), over the same layout. Nothing overlaps anything
  in any mode or design (`test/layout.test.js`).
- **Gives way to BMW's pop-ups**: while the cluster shows a pop-up of its own, every layer of Neskuchno turns see-through, and comes back 1.5 s after it.
- **Cruise control, the speed limit and lane keeping** (0.9.0): the set speed (green while the cruise control holds it, grey in standby, white with a stop bar
  for the speed limiter), a round sign with the limit the car shows and the lane keeping (a steering wheel between two lane lines, green or grey as the car's
  own), on every look, from the car's display data (read only; not verified on the car yet; while the car warns, Neskuchno shows nothing of its own). **Gives way to BMW's assisted driving view** (setting
  `assistView`): while BMW shows its lanes, steering wheel and distance view, Neskuchno turns see-through, so lane keeping shows as BMW draws it.
- The look grew out of the APEX web prototype's (its ribbons, plates, lit segments and ticks, numerals, the dark vignetted floor). Since 0.9.6 there are no ribbons:
  every look draws with layers of its own, and between modes one look fades into the other in 1.1 s (every frame stays out of BMW's zones).
- **Mode follows the car's drive mode** where the car sends one; otherwise (or on your choice) the look you pick on the app page.
- **A look picker on the app page** (0.9.13): a picture of each look (AUTO, M, ID8 SPORT, CURVE, ID8, AMBER, HORIZON, POKER) and the status card, a grid of five by two; a tap on a picture, or the
  iDrive controller, chooses it, and a look shown morphs to it at once. Where taps do not reach the page (no renderer) the **Mode** button goes round them.
- **Predicted redline**: an amber strip on the tach that comes down when the oil is cold or very hot, with a small `LIMIT 4250 COLD OIL` line under the rpm. It is advisory only; BMW's own limiter is untouched.
- **Shift cue** (M, ID8 SPORT): the lit rpm flashes towards white at the (predicted) redline in a forward gear; ID8 SPORT's bar brightens 400 rpm before it already (a setting).
- **Start-up animation**: a light sweep, the dials draw in; the needle sweeps once, only when the car is verified parked (speed 0, P).
- **Day / night**: dims with the car's own signal.
- A missing or stale reading is never shown as a number: dashes, an empty dim track, `NO DATA`.
- The speed's numeral is the car's own value to the whole km/h. The rpm's and the speed's bars and needles run through the car's samples (0.16.2), about one sample behind.

## What it does not do

It writes nothing to the car and adds no warnings, telltales or messages of its own. It keeps its readings out of BMW's own zones (the top cowl, the
gear bracket, the eDrive box, the bottom telltale strip), and it never paints the bottom strip at all. See [docs/SAFETY.md](docs/SAFETY.md).

## Install (mgu Store)

You need cluster-render **0.8.18 or newer** and mgu Store.
1. In mgu Store add a source with this repository (or put the folder in a repository of your own and add that).
2. Install **Neskuchno**. The Store builds it on the car with the real `oap-sdk`. This machine has no `oap-sdk`, so no package is shipped: the repository
   is the source, in the layout the kit expects (`mgu-repo.json`, `apps/neskuchno/`, `shared/`, `kit/`).
3. Open the app. It starts **OFF** after every boot (0.17.0: unless the setting **Show by itself** is on, off by default: then it shows once the car is
   ready, again after the car was switched off and on, never after your Hide until then; a failure turns the setting off again). **Show** draws Neskuchno on the cluster, **Hide** gives BMW's own cluster back at once, a tap on a look's
   picture chooses it (AUTO or one of the eight; **Mode** goes round them where taps do not reach the page), **All settings** has the rest.

Then follow `docs/PARKED_TEST_PLAN.md`, parked, before using it on the road.

### Settings
Show by itself whenever the car is ready (0.17.0, off by default), mode follows (car / my choice), my look, design, day / night (auto / day / night), brightness (40-100 %),
tachometer maximum (6000 / 7000 / 8000), redline (advisory) 5500-7000, predictive redline, the warm-up line, the widgets with the route card and the map,
the BC button turns the widget's pages (0.9.4), the route card (0.9.10), HORIZON's map (0.19.0, experimental, off by default), give way to BMW's pop-ups and to its
assisted driving view (0.9.0), the shift cue's margin (ID8 SPORT), play the start-up now (parked only), the render-side deadman, wait for the vehicle state. The defaults are the safe ones.

## How it works

- `shared/nsk_engine.js` connects to the cluster-render socket only when you press Show, checks the service's `hello` (iDrive 7, a 1920x720 panel, protocol 1),
  then creates 4 small assets and 2 fonts, 16 effect layers and 48 text layers (6 effect layers on a service without text layers), and pushes changed uniforms at up to 30 Hz.
  Anything unexpected drops everything and stays off (`failSafe`); since 0.17.1 also the KOMBI's display going away under its layers (the KOMBI
  restarting: cluster-render maps the same layers again when it is back), which also turns the automatic Show off.
- `shared/nsk_model.js` is pure: drive mode, readings and clock in, uniforms out. `shared/nsk_signals.js` reads six interfaces through the kit's
  `signals.watch`, nothing else, with an age limit per signal. `shared/vehicle_state.js` keeps the app from starting a layer while the car is switching on or off.
- `shaders/*.glsl` are GLSL ES 1.00, packed into `shared/nsk_shaders.js` by `tools/pack_shaders.js`; `shared/nsk_atlas.js` is the glyph atlas baked by
  `tools/bake_atlas.py` from Archivo and Jost (SIL OFL 1.1).
- Budgets (measured on the bench, see [docs/BUDGET.md](docs/BUDGET.md)): 64 of the 64 layers a client may have (0.20.0: ID8 SPORT's gauges, `isgauge`; AMBER has none of its own: it draws in M's `shift`, HORIZON's `horizon` and ID8 SPORT's `isgauge`; M's left wing draws its bars in `horizon`, 0.21.0), 4 assets and 2 fonts, 3.84 MiB pixel memory (0.10.0: CURVE's light numerals in the M font; 0.12.1: AMBER's Montserrat; 0.20.0: ID8 SPORT's slanted words), largest shader 2979 tokens (`bg`: the background with M's wings and road, HORIZON's sky, POKER's horizon), at most 8 texture reads, at most 20 uniform vectors. The ribbon shader (0.2.1's, the one that ran on the car) went in 0.9.6; the looks' own layers have not run on the KOMBI for long.

## Develop

Node 8.16.2 syntax everywhere (the head unit's version). On a machine with a recent Node and Python 3:

```
node test/run_all.js                 # model, engine (mock cluster-render), safety, kit build + stub head unit, zones (pixel check), budget
tools/make_previews.sh               # scenes -> preview/*.png, the zone check (also on 40 mid-morph scenes), the compare sheets, preview/index.html
node tools/pack_shaders.js           # after editing shaders/*.glsl
node tools/make_budget_doc.js        # regenerates docs/BUDGET.md
node tools/make_zones_svg.js         # docs/zones_1920x720.svg: the panel's native 1920 x 720 coordinates with BMW's zones, for designing a look
```
`tools/render.py` needs Playwright with Chrome (software WebGL). The compare sheets need the web prototype's reference shots (`REF_DIR`, default `/home/claude/ref_shots`); without them `make_previews.sh` leaves the old sheets alone. The kit's real build (`kit/tools/build.py`) needs `oap-sdk`; `test/build.test.js` runs it
against a stub SDK in a temporary copy to check `app.json` and the manifest, and the stub never leaves that copy.

## Licences
Our code: MIT (`LICENSE`). `shared/cluster_render_client.js`: MPL-2.0, unmodified, with its SPDX header (`licenses/MPL-2.0.txt`). `kit/`: the mgu app kit,
MIT (`licenses/MIT-mgu-app-kit.txt`); two small helpers adapted from MIT code (`licenses/MIT-bimmer-lab.txt`). Archivo and Jost (the baked glyph atlas and the info block's font), Orbitron, Saira, Inter and Montserrat (the M font): SIL OFL 1.1 (`licenses/OFL-*.txt`). See `NOTICE`.
