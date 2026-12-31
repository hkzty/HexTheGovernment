set -e; cd ~/w; tools/node_modules/.bin/esbuild tools/three-entry.js --bundle --format=esm --legal-comments=inline --outfile=site/three.bundle.js --log-level=warning
tools/node_modules/.bin/esbuild sim/worker.mjs --bundle --format=iife --target=safari15 --charset=utf8 --legal-comments=inline --banner:js="/* Simulator worker. Bundles rp2040js 1.4.4 (MIT, Copyright 2021 Uri Shaked, github.com/wokwi/rp2040js) with a dual-core patch, the Raspberry Pi bootrom (BSD-3-Clause), a RadioLib PA table (MIT), and our own SX1262, OLED and air models. */" --outfile=site/sim-worker.js
node -e '
const fs=require("fs"),u=fs.readFileSync("sim/fw.uf2");let m=new Map,lo=1/0,hi=0;for(let i=0;i<u.length;i+=512){const a=u.readUInt32LE(i+12),l=u.readUInt32LE(i+16);if(a>>>24!==0x10)continue;m.set(a,u.subarray(i+32,i+32+l));lo=Math.min(lo,a);hi=Math.max(hi,a+l)}
const b=Buffer.alloc(hi-lo,255);for(const[a,d]of m)d.copy(b,a-lo);const gz=require("zlib").gzipSync(b,{level:9});
fs.writeFileSync("site/data/firmware.json",JSON.stringify([{name:"firmware-pico-2.7.26.54e0d8d.uf2",version:"2.7.26.54e0d8d",licence:"GPL-3.0",source:"https://github.com/meshtastic/firmware/tree/v2.7.26.54e0d8d",base:lo,size:b.length,gz:gz.toString("base64")}]));
fs.writeFileSync("site/data/setups.json",JSON.stringify(["a","b","c"].map(k=>JSON.parse(fs.readFileSync(`sim/fs-${k}.json`)))));console.log(lo.toString(16),b.length,gz.length)'
ls -la site site/data
cp sim/robot/core.mjs site/robot-core.js; node sim/robot/build.mjs
node -e 'const fs=require("fs");fs.writeFileSync("site/robot-program.js","// The program the robot runs, the same file you would put on a real Pico.\nexport const MAIN = "+JSON.stringify(fs.readFileSync("sim/robot/main.py","utf8")).replace(/\\n/g,"\\n\\\n")+";\n")'

node sim/pocket/build.mjs
node sim/vr/build.mjs
node sim/glasses/build.mjs
node sim/knob/build.mjs
node sim/kit/build.mjs quad 'The four-legged robot’s'
node sim/kit/build.mjs arm 'The copying arm’s'
node sim/kit/build.mjs glove 'The VR glove’s'
node sim/kit/build.mjs speaker 'The talking speaker’s'
node sim/kit/build.mjs deck 'The shortcut deck’s'
node sim/kit/build.mjs flap 'The split-flap display’s'
node sim/kit/build.mjs drone 'The drone’s'
