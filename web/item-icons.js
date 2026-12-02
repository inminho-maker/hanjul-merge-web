// 자체 제작 목재 각인용 아이콘. 가방 화살표는 보관·꺼내기를 구분한다.
export function itemIcon(kind){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('aria-hidden','true');svg.classList.add('item-symbol');
 const paths={undo:'M24 12v8h-8v8H8v8h8v8h8M12 28h28v4h8v8h4v8h-8v4H28',remove:'M17 20h30M25 20v-7h14v7M21 20l3 33h16l3-33M29 28v17M35 28v17',reroll:'M12 20h38l-9-9M50 20l-9 9M52 44H14l9 9M14 44l9-9',pause:'M23 16v32M41 16v32'};
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[kind]??'M20 8h24v8h-4v8h4v8h4v8h4v12h-4v4H16v-4h-4V40h4v-8h4v-8h4v-8h-4Z');path.setAttribute('fill',paths[kind]?'none':'#eac07b');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','5');path.setAttribute('stroke-linecap','square');path.setAttribute('stroke-linejoin','miter');svg.append(path);
 if(!paths[kind]){const arrow=path.cloneNode();arrow.setAttribute('fill','none');arrow.setAttribute('stroke-width','4');arrow.setAttribute('d',kind==='stash'?'M32 29v18m-7-7 7 7 7-7':'M32 47V29m-7 7 7-7 7 7');svg.append(arrow);}
 return svg;
}
