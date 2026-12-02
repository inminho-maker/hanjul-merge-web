// 기존 배경 장식을 정사각 색칸으로 그린다. SVG라 확대해도 윤곽이 흐려지지 않는다.
const palette={b:'#60350e',g:'#709448',l:'#bed773',y:'#f4ce69',o:'#cf8544',w:'#fff0d5',p:'#df9caa',a:'#75afb9'};
const sprites=[
 ['.pp.b.pp.','ppppbpppp','pwpwbpwpw','.pppbppp.','..ppbpp..','...b.b...'],
 ['...a.a...','aaaabaaaa','.aaa.aaa.','....b....','....b....','....b....'],
 ['....bb...','...bwwb..','bbbwwbo..','.baawb...','..bbb....','...b.b...'],
 ['...aaa...','a.aawba..','aaaawaaa.','a.aaaaa..','...aaa...'],
 ['.bb...bb.','blb...blb','.lllllll.','llblblbll','.lllllll.','bb.....bb'],
 ['...b.b...','..bbwbb..','...bbb...','..byyyb..','..byyyb..','...bbb...'],
 ['..w.w.w..','...www...','wwwwbwwww','...b.b...','....b....','....b....'],
 ['.....ooo.','....obbbo','.bb.obooo','blbboboo.','boobbo...','.oooo....','..bbb....'],
];
export function pixelCreature(index){
 const rows=sprites[index%sprites.length],svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox',`0 0 10 ${Math.max(10,rows.length)}`);svg.setAttribute('aria-hidden','true');svg.setAttribute('shape-rendering','crispEdges');
 rows.forEach((row,y)=>[...row].forEach((color,x)=>{if(!palette[color])return;const rect=document.createElementNS(svg.namespaceURI,'rect');rect.setAttribute('x',x);rect.setAttribute('y',y+1);rect.setAttribute('width','1');rect.setAttribute('height','1');rect.setAttribute('fill',palette[color]);svg.append(rect);}));
 return svg;
}
