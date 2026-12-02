// 한글 종성 유무에 따라 조사만 반환한다. 알 수 없는 끝 글자는 받침 없음으로 취급한다.
export function josa(word,pair='을/를'){
 const code=String(word).trim().codePointAt(String(word).trim().length-1);
 const final=code>=0xac00&&code<=0xd7a3?(code-0xac00)%28:0;
 const [yes,no]=pair.split('/');
 return final?yes:no;
}
