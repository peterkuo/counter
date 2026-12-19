// Tally window and orange press plate, drawn at each home screen resolution.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=(x+.5)/n, v=(y+.5)/n;
    const dx=Math.abs(u-.5);
    let color=0xf2f0e8;
    if (Math.hypot(Math.max(dx-.32,0),Math.max(Math.abs(v-.284)-.087,0)) < .059) {
      color=0x292e2b;
      const ring=Math.hypot((dx-.09-Math.floor(dx/.18)*.18)/.047,(v-.284)/.088);
      if (ring<1 && ring>.55) color=0xfaf8ea;
    }
    const corner=Math.hypot(Math.max(dx-.265,0),Math.max(Math.abs(v-.671)-.105,0));
    if(corner<.116) color=0xbdb8ac;
    if(corner<.096) color=0xb44819;
    if(corner<.09 && v<.842) color=0xf67932;
    if(Math.max(dx,Math.abs(v-.67))<.09 && Math.min(dx,Math.abs(v-.67))<.019) color=0xffffff;
    data.writeUIntBE(color,y*(n*3+1)+1+x*3,3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
