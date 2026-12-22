import {b64u,unb64u,mac,payload,publish,secure,topicOK} from './contrato.mjs';
const $=id=>document.getElementById(id); let p;
$('dominio').textContent=location.origin;
try {secure();p=payload();if(!topicOK(p.topic))throw Error('Tópico de cadastro inválido');$('go').disabled=false;}catch(e){$('status').textContent=e.message;}
$('go').addEventListener('click',async()=>{
  const code=$('codigo').value.replace(/[-\s]/g,'').toUpperCase();
  if(!/^[A-Z0-9]{10}$/.test(code)){ $('status').textContent='Código deve ter 10 caracteres.';return; }
  $('go').disabled=true;$('codigo').value='';
  try {
    const rpId=location.hostname,origin=location.origin,quando=new Date().toLocaleString('pt-BR');
    const c=await navigator.credentials.create({publicKey:{rp:{name:'Robô do Adão',id:rpId},user:{id:crypto.getRandomValues(new Uint8Array(32)),name:'adao '+quando,displayName:'Adão '+quando},challenge:crypto.getRandomValues(new Uint8Array(32)),pubKeyCredParams:[{type:'public-key',alg:-7}],authenticatorSelection:{userVerification:'required',residentKey:'preferred'},attestation:'none',timeout:60000}});
    if(!c||c.response.getPublicKeyAlgorithm?.()!==-7||!c.response.getPublicKey)throw Error('Credencial ES256 não suportada neste navegador');
    // API nativa retorna SPKI derivado da chave COSE do attestationObject. Não há parser CBOR próprio.
    const k=await crypto.subtle.importKey('spki',c.response.getPublicKey(),{name:'ECDSA',namedCurve:'P-256'},true,['verify']);
    const j=await crypto.subtle.exportKey('jwk',k);
    if(j.kty!=='EC'||j.crv!=='P-256'||unb64u(j.x).length!==32||unb64u(j.y).length!==32)throw Error('Coordenadas inválidas');
    const out={credentialId:b64u(c.rawId),rpId,origin,x:j.x,y:j.y,apelido:$('apelido').value.trim()};
    out.mac=await mac(code,out);try{localStorage.setItem('jarbas-credencial',out.credentialId);}catch{}await publish(p.topic,out);
    $('status').textContent='Abrindo o Telegram: toque em ENVIAR na conversa com o Jarbas.';
  }catch(e){$('status').textContent='Cadastro não confirmado: '+e.message;$('go').disabled=false;}
});
