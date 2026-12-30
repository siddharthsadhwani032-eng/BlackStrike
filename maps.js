(()=>{const B=(x,z,w,d,h,c)=>({x,z,w,d,h,c}),mir=l=>l.concat(l.map(b=>({...b,x:-b.x,z:-b.z})));
const M={'Container Yard':{floor:0x55595e,sky:0x8fa3b8,boxes:mir([B(-9,8,6,2.5,2.6,0x8a3b2b),B(8,11,2.5,6,2.6,0x2b5a8a),B(-12,-2,2.5,6,2.6,0x3f6b3a),B(0,3,6,2.5,1.2,0xb0882f),B(5,17,3,1,1.2,0x777777)])},
'Industrial Arena':{floor:0x44464a,sky:0x6b7078,boxes:mir([B(-8,10,1,10,3.5,0x777b80),B(8,6,8,1,3.5,0x777b80),B(0,9,3,1,1.2,0xaaaaaa),B(-3,0,2,2,5,0x8a5a32),B(13,16,3,3,2,0x5c6166)])},
'Military Base':{floor:0x4f5540,sky:0x9fb0a0,boxes:mir([B(-10,9,7,5,3.5,0x5d6b45),B(7,4,2,8,2.4,0x3e4a30),B(0,13,5,1,1.3,0x8b805c),B(12,14,3,3,1.5,0x6b5b3a),B(-2,1,1.5,4,1.3,0x8b805c)])},
'Desert Outpost':{floor:0xc2a46b,sky:0xe8c995,boxes:mir([B(-11,6,6,4,3,0xa8835a),B(9,12,6,2.5,2.6,0x6e6a45),B(0,5,4,1,1.1,0xd8bd86),B(6,-1,1,4,1.1,0xd8bd86),B(-4,16,2,2,2,0x8b6b45)])}};
const ray=(o,d,b)=>{let a=0,z=1e9;for(const[i,lo,hi]of[[0,b.x-b.w/2,b.x+b.w/2],[1,0,b.h],[2,b.z-b.d/2,b.z+b.d/2]]){const k=1/(d[i]||1e-9),p=(lo-o[i])*k,q=(hi-o[i])*k;a=Math.max(a,Math.min(p,q));z=Math.min(z,Math.max(p,q))}return a<=z?a:1e9};
const W={ak:{dmg:28,ms:100,mag:30,reload:2200,range:80},orsis:{dmg:90,ms:1300,mag:5,reload:3000,range:150},psd:{dmg:24,ms:250,mag:12,reload:1400,range:50},mp9:{dmg:18,ms:75,mag:30,reload:1800,range:40},knife:{dmg:60,ms:600,mag:0,reload:0,range:2.2}};
const E={M,W,ray,size:22,SLOTS:[['ak','orsis'],['psd','mp9'],['knife']]};if(typeof module!='undefined')module.exports=E;else window.BS=E})();
