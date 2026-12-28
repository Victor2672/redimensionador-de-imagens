// Decide o tamanho e a qualidade da imagem. Sem canvas e sem tela, para dar para testar no Node.
(function (raiz) {
  "use strict";

  const MAX_LADO = 8000;
  const MIN_LADO = 80;

  // opcoes: { modo: "percent", percentual } ou { modo: "pixels", largura, altura, proporcao }
  // Devolve { w, h }, ou null se o pedido não faz sentido.
  function calcularTamanho(w, h, opcoes) {
    let nw, nh;
    if (opcoes.modo === "percent") {
      if (!(opcoes.percentual > 0)) return null;
      nw = w * (opcoes.percentual / 100);
      nh = h * (opcoes.percentual / 100);
    } else {
      const { largura = 0, altura = 0 } = opcoes;
      if (!(largura >= 0 && altura >= 0) || (!largura && !altura)) return null;
      if (opcoes.proporcao) {
        const escala = Math.min(largura ? largura / w : Infinity, altura ? altura / h : Infinity);
        nw = w * escala;
        nh = h * escala;
      } else {
        nw = largura || w;
        nh = altura || h;
      }
    }
    nw = Math.max(1, Math.round(nw));
    nh = Math.max(1, Math.round(nh));
    return nw > MAX_LADO || nh > MAX_LADO ? null : { w: nw, h: nh };
  }

  // Tenta caber em maxBytes. Primeiro baixa a qualidade; se não bastar, diminui a imagem.
  // PNG não tem controle de qualidade, então só diminui.
  // exportar(w, h, qualidade) devolve algo com .size; na página é o canvas, no teste é uma conta.
  async function caberEm(w, h, maxBytes, temQualidade, exportar) {
    let escala = Math.min(1, MAX_LADO / Math.max(w, h));
    let qualidade = temQualidade ? 0.92 : undefined;
    for (;;) {
      const tamanho = { w: Math.max(1, Math.round(w * escala)), h: Math.max(1, Math.round(h * escala)) };
      const blob = await exportar(tamanho.w, tamanho.h, qualidade);
      const coube = blob.size <= maxBytes;
      if (coube || Math.max(tamanho.w, tamanho.h) <= MIN_LADO) return { blob, ...tamanho, coube };
      if (temQualidade && qualidade > 0.4) {
        qualidade -= 0.08;
      } else {
        escala *= 0.85;
        if (temQualidade) qualidade = 0.75; // imagem menor já economiza: devolve um pouco de qualidade
      }
    }
  }

  const api = { calcularTamanho, caberEm, MAX_LADO, MIN_LADO };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.Tamanho = api;
})(globalThis);
