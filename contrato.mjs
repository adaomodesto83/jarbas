const te = new TextEncoder();
export const utf8 = s => te.encode(s);
export function b64u(bytes) {
  const a = new Uint8Array(bytes); let s = '';
  for (let i=0;i<a.length;i+=8192) s += String.fromCharCode(...a.subarray(i,i+8192));
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export function unb64u(s) {
  if(typeof s!=='string'||!s.length||!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1) throw Error('Base64url inválido');
  const a=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
  if(b64u(a)!==s) throw Error('Base64url não canônico'); return a;
}
export const hex = b => Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
export const sha = b => crypto.subtle.digest('SHA-256',b);
export function canonical(p) {
  if(!/^[A-Za-z0-9_-]{1,64}$/.test(p.id)||! /^[a-f0-9]{64}$/.test(p.sha256)||!Number.isSafeInteger(p.expira)||!['executar','atualizar-runner','despausar','novo-cadastro'].includes(p.tipo)||!Number.isSafeInteger(p.timeout_s)||p.timeout_s<1) throw Error('Pedido fora do contrato');
  return `ROBO-ADAO-CC-v1|${p.id}|${p.sha256}|${p.expira}|${p.tipo}|${p.timeout_s}`;
}
export async function challenge(p) {return new Uint8Array(await sha(utf8(canonical(p))));}
export function cadastroText(p) {return `ROBO-ADAO-CC-v1|cadastro|${p.credentialId}|${p.rpId}|${p.origin}|${p.x}|${p.y}`;}
export async function mac(code,p) {
  const key=await crypto.subtle.importKey('raw',utf8(code),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,utf8(cadastroText(p))));
}
export const topicOK = t => typeof t==='string'&&/^robo-adao-[a-f0-9]{48}$/.test(t);
export function payload() { if(location.hash.length>2000) throw Error('Link muito longo'); return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(unb64u(location.hash.slice(1)))); }
export const BOT = 'JarbasAdao_bot';
// Transporte: abre a conversa com o bot no Telegram com a mensagem pronta; o diretor toca em Enviar.
// (O ntfy.sh passou a bloquear publicação vinda de outros sites: 403 'blocked'.)
export async function publish(topic,obj) {
  if(!topicOK(topic)) throw Error('Tópico inválido');
  const txt='JARBAS1 '+JSON.stringify(obj);
  if(txt.length>3500) throw Error('Mensagem longa demais');
  location.href='https://t.me/'+BOT+'?text='+encodeURIComponent(txt);
}
export function secure() { if(!isSecureContext||location.protocol!=='https:'||!window.PublicKeyCredential||!navigator.credentials) throw Error('Abra em navegador compatível com passkey, via HTTPS'); }
export function validTime(p){const now=Math.floor(Date.now()/1000);if(p.expira<=now||p.expira>now+1800)throw Error('Pedido expirado ou relógio inválido');}
