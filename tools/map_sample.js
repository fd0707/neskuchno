// Bench-only, schematic feed. No map imagery or location data shipped in the app.
async () => {
 const c = document.createElement('canvas'); c.width=1920;c.height=720;
 const g=c.getContext('2d');g.fillStyle='#07080a';g.fillRect(0,0,1920,720);
 g.translate(44,104);g.beginPath();g.rect(0,0,824,480);g.clip();
 g.fillStyle='#142a47';g.fillRect(0,0,824,480);g.translate(-84,64);g.scale(2,2);
 g.lineJoin=g.lineCap='round';
 function line(d,w,color){g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(d))}
 function fill(d,color){g.fillStyle=color;g.fill(new Path2D(d))}
 fill('M0 0H110L45 85H0Z M400 45L480 46V155L434 149Z','#16454c');
 for(let i=-5;i<10;i++){let x=i*57;line('M'+x+' -35l'+(x-240)*0.49+' 270',5,'#40597b')}
 for(let i=-1;i<6;i++)line('M-10 '+(i*42+7)+'l530 7',5,'#40597b');
 line('M310 -30L354 240 M-15 46L510 52',16,'#526e93');
 line('M310 -30L354 240 M-15 46L510 52',2,'#263d5d');
 line('M238 225V62Q238 49 225 49L-10 46',21,'#112d76');
 line('M238 225V62Q238 49 225 49L-10 46',13,'#29d8ff');
 g.font='600 18px Arial';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#152644';g.fillStyle='#ecf6ff';
 for(const [s,x,y] of [['Perge Blv.',177,33],['925. Sk.',155,119],['921. Sk.',317,103]]){g.strokeText(s,x,y);g.fillText(s,x,y)}
 g.beginPath();g.arc(238,149,33,0,Math.PI*2);g.fillStyle='#1061e7';g.fill();
 fill('M238 125L258 168L238 159L218 168Z','#fff');
 fill('M202 49L218 39V59Z','#fff');
 await texImg('back',c.toDataURL())
}
