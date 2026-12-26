// Escolher um lugar da lista mostra o caminho a pe no mapa.
(()=>{const b=[...document.querySelectorAll('.lugares button')],r=[...document.querySelectorAll('.mapa__rotas g')],m=[...document.querySelectorAll('.marca[data-i]')];
const abre=i=>[b,r,m].forEach((l,k)=>l.forEach((e,j)=>k?e.classList.toggle('ativa',j===i):e.setAttribute('aria-pressed',j===i)));
b.forEach((e,i)=>{e.addEventListener('click',()=>abre(i));e.addEventListener('pointerenter',x=>{if(x.pointerType==='mouse')abre(i)})})})();
