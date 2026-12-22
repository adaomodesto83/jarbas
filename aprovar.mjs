import {b64u,unb64u,hex,sha,challenge,canonical,payload,publish,secure,topicOK,validTime} from './contrato.mjs';
const $=id=>document.getElementById(id);let p,ch,declined=false;
try {
  secure();p=payload();canonical(p);validTime(p);if(!topicOK(p.topic))throw Error('Tópico inválido');
  const bytes=unb64u(p.script_b64);if(hex(await sha(bytes))!==p.sha256)throw Error('Hash do script não corresponde');
  const script=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  // Não permitir caracteres de controle/bidirecionais que escondam comandos na revisão.
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(script))throw Error('Script contém caracteres invisíveis não permitidos');
  for(const [k,v] of Object.entries({'ID':p.id,'Descrição':String(p.descricao??''),'Tipo':p.tipo,'Validade':new Date(p.expira*1000).toLocaleString(),'Timeout (s)':p.timeout_s,'SHA-256':p.sha256,'Domínio':location.origin})){
    const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;$('dados').append(dt,dd);
  }
  $('script').textContent=script;ch=await challenge(p);if(!declined)$('go').disabled=false;
}catch(e){$('status').textContent='Pedido recusado: '+e.message;}
$('no').addEventListener('click',()=>{declined=true;$('go').disabled=true;$('no').disabled=true;$('status').textContent='Nenhuma aprovação enviada. Pedido expirará.';});
$('go').addEventListener('click',async()=>{
  $('go').disabled=true;$('no').disabled=true;
  try {
    validTime(p);const opts={challenge:ch,rpId:location.hostname,userVerification:'required',timeout:60000};
    let cid=p.credentialId;if(!cid){try{cid=localStorage.getItem('jarbas-credencial');}catch{}} // usa a chave do último cadastro
    if(cid)opts.allowCredentials=[{type:'public-key',id:unb64u(cid)}];
    const c=await navigator.credentials.get({publicKey:opts});if(!c)throw Error('Sem credencial');validTime(p);
    const r=c.response;await publish(p,{id:p.id,credentialId:b64u(c.rawId),authenticatorData:b64u(r.authenticatorData),clientDataJSON:b64u(r.clientDataJSON),signature:b64u(r.signature)});
    $('status').textContent='Autorizado! Pode fechar esta página. O Jarbas avisa o resultado no Telegram.';
  }catch(e){$('status').textContent='Autorização não confirmada: '+e.message;$('go').disabled=false;$('no').disabled=false;}
});
