const test = require("node:test");
const assert = require("node:assert/strict");
const { calcularTamanho, caberEm, MIN_LADO } = require("./tamanho.js");

const pixels = (largura, altura, proporcao = true) => ({ modo: "pixels", largura, altura, proporcao });

test("porcentagem", () => {
  assert.deepEqual(calcularTamanho(4000, 3000, { modo: "percent", percentual: 25 }), { w: 1000, h: 750 });
});

test("só a largura: a altura acompanha", () => {
  assert.deepEqual(calcularTamanho(4000, 3000, pixels(800, 0)), { w: 800, h: 600 });
});

test("largura e altura com proporção: cabe na caixa sem distorcer", () => {
  assert.deepEqual(calcularTamanho(4000, 3000, pixels(1000, 300)), { w: 400, h: 300 });
});

test("sem proporção: usa exatamente o que foi pedido", () => {
  assert.deepEqual(calcularTamanho(4000, 3000, pixels(500, 500, false)), { w: 500, h: 500 });
});

test("imagem muito fina nunca fica com lado zero", () => {
  assert.deepEqual(calcularTamanho(5000, 2, pixels(100, 0)), { w: 100, h: 1 });
});

test("recusa pedido vazio, negativo ou acima do limite", () => {
  for (const o of [pixels(0, 0), pixels(-5, 0), pixels(9000, 0), pixels(NaN, 0), { modo: "percent", percentual: 0 }]) {
    assert.equal(calcularTamanho(1000, 1000, o), null);
  }
});

// arquivo de mentira: pesa mais com mais pixels e mais qualidade
const falso = (chamadas) => async (w, h, q = 1) => { chamadas.push({ w, h, q }); return { size: w * h * q }; };

test("limite folgado: exporta uma vez só, no tamanho original", async () => {
  const chamadas = [];
  const r = await caberEm(1000, 500, 1e9, true, falso(chamadas));
  assert.deepEqual([chamadas.length, r.w, r.h, r.coube], [1, 1000, 500, true]);
});

test("baixa a qualidade antes de diminuir a imagem", async () => {
  const chamadas = [];
  const r = await caberEm(1000, 1000, 600000, true, falso(chamadas));
  assert.ok(r.coube && r.w === 1000 && r.blob.size <= 600000);
});

test("PNG não tem qualidade: só diminui", async () => {
  const chamadas = [];
  const r = await caberEm(1000, 1000, 300000, false, falso(chamadas));
  assert.ok(r.coube && r.w < 1000);
});

test("foto grande com limite pequeno ainda chega lá", async () => {
  const r = await caberEm(8000, 6000, 20000, true, falso([]));
  assert.ok(r.coube && r.blob.size <= 20000);
});

test("limite impossível: para no menor lado e avisa que não coube", async () => {
  const r = await caberEm(1000, 1000, 1, true, falso([]));
  assert.ok(!r.coube && r.w <= MIN_LADO);
});
