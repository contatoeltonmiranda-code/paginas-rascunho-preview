/* Entrada: camara WebGL2 que sai da rua, a janela abre e passa para dentro do quarto. Sem biblioteca.
   Unidades: 1 u = 1 px da rua montada (3000 x 1700). Para trocar as fotos, mudar IMG e as medidas de CENA. */
(function () {
  'use strict';
  var IMG = 'assets/img/';
  var CENA = {
    rua: [0, 0, 3000, 1700], ruaM: [1475, 0, 2515, 1700],
    vao: [1843.07, 434.81, 2148.22, 854.85],      // abertura das duas folhas
    janela: [1755.15, 192.1, 2253.87, 975.28],    // recorte em alta da janela
    grade: [1843.07, 729.61, 2148.22, 854.85],
    altura: 1650, alvoX: .7, meio: .5145,         // altura vista no inicio, posicao da janela no ecra, encontro das folhas
    prof: 2400,                                    // distancia da janela ao fundo do quarto
    // enquadramento final do quarto: prop = largura/altura da foto; sobra = quanto a foto passa do ecra; foco = ponto que fica no centro;
    // extra = faixa de baixo que repete a colcha, fora do quadro final
    quarto: { prop: 1.802, sobra: 1.14, foco: [.58, .55], extra: .16 }, quartoM: { prop: 1.0816, extra: 0, alto: .7, foco: [.6, 0] },
    fim: -170
  };
  var d = document, raiz = d.documentElement, barra = d.getElementById('barra'), palco = d.getElementById('palco'),
    entrada = d.getElementById('topo'), foto = d.getElementById('foto'), tela = d.getElementById('tela'), aviso = d.getElementById('aviso');
  var calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var F = 1 / Math.tan(20 * Math.PI / 180), lar = 1, alt = 1, movel = false, H0, W0, D0, cx0, cy0;

  function medir() {
    lar = palco.clientWidth; alt = palco.clientHeight;
    raiz.style.setProperty('--aviso', aviso.offsetHeight + 'px');
    movel = lar / alt <= .62;
    var a = lar / alt; H0 = Math.min(CENA.altura, 2960 / a); W0 = H0 * a; D0 = H0 / 2 * F;
    var x = (CENA.vao[0] + CENA.vao[2]) / 2;
    cx0 = movel ? x : Math.max(W0 / 2, Math.min(3000 - W0 / 2, x - (CENA.alvoX - .5) * W0));
    cy0 = H0 / 2;
    if (a < 1 && !movel) cx0 = Math.max(W0 / 2, Math.min(3000 - W0 / 2, x - .14 * W0));
    if (!calma) { // a foto parada fica no mesmo enquadramento do primeiro quadro da camara
      var r = movel ? CENA.ruaM : CENA.rua, k = alt / H0, s = foto.style;
      s.inset = 'auto'; s.left = (r[0] - (cx0 - W0 / 2)) * k + 'px'; s.top = '0px'; s.width = (r[2] - r[0]) * k + 'px'; s.height = 1700 * k + 'px'; s.objectFit = 'fill';
    }
  }
  function progresso() { var p = entrada.offsetHeight - alt; return p > 1 ? Math.max(0, Math.min(1, scrollY / p)) : 0; }
  function pintarBarra() { barra.classList.toggle('solida', scrollY > entrada.offsetHeight - alt + 24); }
  medir(); pintarBarra();
  if (d.fonts) d.fonts.ready.then(medir);
  addEventListener('scroll', pintarBarra, { passive: true });

  var gl = !calma && tela.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) { if (!calma) raiz.classList.add('parada'); addEventListener('resize', function () { medir(); pintarBarra(); }); return; }

  var VS = '#version 300 es\nlayout(location=0) in vec3 p;layout(location=1) in vec2 t;uniform vec3 c;uniform vec2 f;out vec2 u;void main(){vec3 q=p-c;float w=-q.z;gl_Position=vec4(q.x*f.x,-q.y*f.y,w-4.,w);u=t;}';
  var FS = '#version 300 es\nprecision highp float;in vec2 u;uniform sampler2D s;uniform vec4 cor;uniform vec4 furo;uniform float liso;out vec4 o;void main(){if(u.x>furo.x&&u.x<furo.z&&u.y>furo.y&&u.y<furo.w)discard;vec4 k=liso>.5?vec4(1.):texture(s,u,-liso);k.rgb*=cor.rgb;o=vec4(k.rgb,k.a*cor.a);}';
  function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var P, U, BUF, TEX = {}, pronto = false, atual = progresso(), alvo = atual, pedido = 0;
  function preparar() {
    P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    U = {}; ['c', 'f', 'cor', 'furo', 'liso'].forEach(function (n) { U[n] = gl.getUniformLocation(P, n); });
    BUF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, BUF);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function textura(nome, bmp) {
    var t = gl.createTexture(), e = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bmp); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    TEX[nome] = t;
  }
  var NADA = [2, 2, 2, 2];
  // v: 4 cantos (sup esq, sup dir, inf esq, inf dir); uv: [x0,y0,x1,y1]
  function quad(tex, v, uv, cor, furo, borra) {
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([].concat(v[0], [uv[0], uv[1]], v[1], [uv[2], uv[1]], v[2], [uv[0], uv[3]], v[3], [uv[2], uv[3]])), gl.STREAM_DRAW);
    gl.uniform1f(U.liso, tex ? -(borra || 0) : 1); if (tex) gl.bindTexture(gl.TEXTURE_2D, TEX[tex]);
    gl.uniform4fv(U.cor, cor || [1, 1, 1, 1]); gl.uniform4fv(U.furo, furo || NADA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function plano(r, z) { return [[r[0], r[1], z], [r[2], r[1], z], [r[0], r[3], z], [r[2], r[3], z]]; }
  function rel(v, r) { var w = r[2] - r[0], h = r[3] - r[1]; return [(v[0] - r[0]) / w, (v[1] - r[1]) / h, (v[2] - r[0]) / w, (v[3] - r[1]) / h]; }
  function suave(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function mix(a, b, t) { return a + (b - a) * t; }

  function desenhar(p) {
    var C = CENA, v = C.vao, xw = (v[0] + v[2]) / 2, yw = (v[1] + v[3]) / 2 - 30, a = lar / alt, k = 420;
    var q = Math.max(0, Math.min(1, (p - .015) / .93)), t = .25 * q + .75 * Math.pow(q, 1.8);
    var cz = (D0 + k) * Math.pow((C.fim + k) / (D0 + k), t) - k;
    var g = Math.max(0, cz / D0) * (1 - suave(0, .72, t));
    var cx = mix(xw, cx0, g), cy = mix(yw, cy0, g);
    gl.viewport(0, 0, tela.width, tela.height); gl.clearColor(.05, .12, .1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(U.c, cx, cy, cz); gl.uniform2f(U.f, F / a, F);
    // quarto
    var Q = movel ? C.quartoM : C.quarto, pr = C.prof, vh = (pr + C.fim) * 2 / F, vw = vh * a, h, w, x0, y0;
    var emPe = a < 1; // ecra ao alto: o quarto ocupa a parte de cima, o texto a de baixo
    if (emPe) { h = Math.max(vh * (Q.alto || .66), vw * 1.06 / Q.prop); w = h * Q.prop; y0 = yw - vh * .5 - h * .02; }
    else { h = Math.max(vh, vw / Q.prop) * Q.sobra; w = h * Q.prop; y0 = Math.max(yw + vh / 2 - h, Math.min(yw - vh / 2, yw - h * Q.foco[1])); }
    x0 = Math.max(xw + vw / 2 - w, Math.min(xw - vw / 2, xw - w * (emPe && !movel ? .72 : Q.foco[0])));
    var x1 = x0 + w, y1 = y0 + h * (1 + Q.extra), ac = suave(.2, .75, t), lz = [mix(.94, 1, ac), mix(.87, 1, ac), mix(.77, 1, ac), 1];
    var esc = function (k) { return [lz[0] * k, lz[1] * k, lz[2] * k, 1]; };
    // paredes, teto e chao: continuam a cor da borda da foto ate a janela
    quad('quarto', [[x0, y0, -60], [x1, y0, -60], [x0, y0, -pr], [x1, y0, -pr]], [0, .012, 1, .012], esc(.94), null, 7);
    quad('quarto', [[x0, y1, -pr], [x1, y1, -pr], [x0, y1, -60], [x1, y1, -60]], [0, .985, 1, .985], esc(.8), null, 7);
    quad('quarto', [[x0, y0, -60], [x0, y0, -pr], [x0, y1, -60], [x0, y1, -pr]], [.01, 0, .01, 1], esc(.88), null, 7);
    quad('quarto', [[x1, y0, -pr], [x1, y0, -60], [x1, y1, -pr], [x1, y1, -60]], [.99, 0, .99, 1], esc(.92), null, 7);
    quad('quarto', plano([x0, y0, x1, y1], -pr), [0, 0, 1, 1], lz);
    // espessura da parede
    var e = -46, s = mix(.55, .92, suave(.15, .6, t));
    if (cz > e) {
      quad(null, [[v[0], v[1], e], [v[0], v[1], 0], [v[0], v[3], e], [v[0], v[3], 0]], NADA.concat(), [.83 * s, .85 * s, .88 * s, 1], [9, 9, 9, 9]);
      quad(null, [[v[2], v[1], 0], [v[2], v[1], e], [v[2], v[3], 0], [v[2], v[3], e]], NADA, [.93 * s, .94 * s, .97 * s, 1], [9, 9, 9, 9]);
      quad(null, [[v[0], v[1], e], [v[2], v[1], e], [v[0], v[1], 0], [v[2], v[1], 0]], NADA, [.7 * s, .72 * s, .75 * s, 1], [9, 9, 9, 9]);
      quad(null, [[v[0], v[3], 0], [v[2], v[3], 0], [v[0], v[3], e], [v[2], v[3], e]], NADA, [.98 * s, .98 * s, 1 * s, 1], [9, 9, 9, 9]);
    }
    // folhas: abrem para dentro
    var ab = suave(.05, .5, t) * 1.86, co = Math.cos(ab), se = Math.sin(ab), m = C.meio, W = v[2] - v[0], le = W * m, ld = W * (1 - m), ze = mix(0, -14, Math.min(1, ab * 4)), so = mix(1, .74, Math.min(1, ab));
    quad('folhas', [[v[0], v[1], ze], [v[0] + le * co, v[1], ze - le * se], [v[0], v[3], ze], [v[0] + le * co, v[3], ze - le * se]], [0, 0, m, 1], [so, so, so * 1.01, 1]);
    quad('folhas', [[v[2] - ld * co, v[1], ze - ld * se], [v[2], v[1], ze], [v[2] - ld * co, v[3], ze - ld * se], [v[2], v[3], ze]], [m, 0, 1, 1], [so * 1.06, so * 1.06, so * 1.07, 1]);
    // fachada, janela em alta, grade
    var r = movel ? C.ruaM : C.rua;
    quad('rua', plano(r, 0), [0, 0, 1, 1], null, rel(v, r));
    quad('janela', plano(C.janela, 0), [0, 0, 1, 1], null, rel(v, C.janela));
    quad('grade', plano(C.grade, 0), [0, 0, 1, 1]);
  }
  function tamanho() {
    var k = Math.min(devicePixelRatio || 1, movel ? 2 : 1.75); k = Math.min(k, Math.sqrt(3.2e6 / (lar * alt)));
    var w = Math.round(lar * k), h = Math.round(alt * k); if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
  }
  function quadro() {
    pedido = 0; if (!pronto) return;
    var dif = alvo - atual; atual = Math.abs(dif) < .0004 ? alvo : atual + dif * .16;
    desenhar(atual); veu(atual); if (atual !== alvo) pedir();
  }
  // o veu atras do texto acompanha a luz: mais leve na rua, mais forte no quarto claro
  function veu(p) { palco.style.setProperty('--veu', (.6 + .4 * suave(.1, .42, p)).toFixed(3)); }
  function pedir() { if (!pedido) pedido = requestAnimationFrame(quadro); }
  function rolar() { var p = progresso(); if (p !== alvo) { alvo = p; pedir(); } }
  addEventListener('scroll', rolar, { passive: true });
  addEventListener('resize', function () { var antes = movel; medir(); tamanho(); alvo = atual = progresso(); pintarBarra(); if (antes !== movel) carregar(); else pedir(); });

  // no servidor: webp por fetch. Aberto como ficheiro local: o WebGL recusa imagem de file://, entao vem embutida (assets/local).
  function buscar(n) {
    var u = window.TEXTURAS ? TEXTURAS[n] : IMG + n + '.webp';
    return fetch(u).then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none' }); });
  }
  function embutidas(x) {
    if (location.protocol !== 'file:') return Promise.resolve();
    return new Promise(function (ok, ko) { var s = d.createElement('script'); s.onload = ok; s.onerror = ko; s.src = 'assets/local/texturas' + x + '.js'; d.head.appendChild(s); });
  }
  function carregar() {
    var m = movel, x = m ? '-m' : '', lista = { rua: 'rua' + x, janela: 'janela' + x, folhas: 'folhas', grade: 'grade', quarto: 'quarto' + x };
    embutidas(x).then(function () { return Promise.all(Object.keys(lista).map(function (k) { return buscar(lista[k]).then(function (b) { return [k, b]; }); })); }).then(function (l) {
      if (m !== movel) return; l.forEach(function (i) { textura(i[0], i[1]); }); pronto = true; tamanho(); alvo = atual = progresso(); desenhar(atual); veu(atual); raiz.classList.add('viva');
    }).catch(function () { raiz.classList.add('parada'); });
  }
  tela.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pronto = false; raiz.classList.remove('viva'); });
  tela.addEventListener('webglcontextrestored', function () { preparar(); carregar(); });
  preparar(); carregar();
})();
