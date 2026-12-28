// Abre as imagens, desenha cada uma em um canvas no tamanho novo e oferece o download.
const { calcularTamanho, caberEm, MAX_LADO } = Tamanho;
const $ = (id) => document.getElementById(id);

const MAX_ARQUIVOS = 20;
const MAX_BYTES = 25 * 1024 * 1024;
const EXTENSAO = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

let itens = []; // { arquivo, bitmap, linha, meta, baixar, urls }
let trabalhando = false;

const avisar = (texto) => { $("aviso").textContent = texto; };
const peso = (bytes) => bytes >= 1048576
  ? (bytes / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " MB"
  : Math.max(1, Math.round(bytes / 1024)) + " KB";

function criar(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
}

function mostrarItem(item) {
  const foto = criar("img");
  foto.alt = "";
  foto.src = item.original = URL.createObjectURL(item.arquivo);
  const dados = criar("div");
  item.meta = criar("div", "meta", `${item.bitmap.width}×${item.bitmap.height} px, ${peso(item.arquivo.size)}`);
  dados.append(criar("div", "nome", item.arquivo.name), item.meta);
  const acoes = criar("div", "acoes");
  item.baixar = criar("a", "", "Baixar");
  item.baixar.hidden = true;
  const remover = criar("button", "", "Remover");
  remover.type = "button";
  remover.setAttribute("aria-label", `Remover ${item.arquivo.name}`);
  remover.addEventListener("click", () => {
    if (trabalhando) return;
    URL.revokeObjectURL(item.original);
    if (item.saida) URL.revokeObjectURL(item.saida);
    item.bitmap.close();
    item.linha.remove();
    itens = itens.filter((i) => i !== item);
    $("opcoes").hidden = !itens.length;
  });
  acoes.append(item.baixar, remover);
  item.linha = criar("div", "item");
  item.linha.append(foto, dados, acoes);
  $("lista").append(item.linha);
}

async function adicionar(arquivos) {
  if (trabalhando) return;
  trabalhando = true;
  avisar("");
  const recusados = [];
  for (const arquivo of arquivos) {
    if (itens.length >= MAX_ARQUIVOS) { recusados.push(`${arquivo.name} (limite de ${MAX_ARQUIVOS} imagens)`); continue; }
    if (!EXTENSAO[arquivo.type]) { recusados.push(`${arquivo.name} (formato não aceito)`); continue; }
    if (arquivo.size > MAX_BYTES) { recusados.push(`${arquivo.name} (mais de 25 MB)`); continue; }
    try {
      // "from-image" endireita a foto que o celular gravou deitada
      const item = { arquivo, bitmap: await createImageBitmap(arquivo, { imageOrientation: "from-image" }) };
      itens.push(item);
      mostrarItem(item);
    } catch {
      recusados.push(`${arquivo.name} (não consegui abrir)`);
    }
  }
  trabalhando = false;
  $("opcoes").hidden = !itens.length;
  if (recusados.length) avisar("Ficaram de fora: " + recusados.join(", ") + ".");
}

function exportar(bitmap, tipo, w, h, qualidade) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d");
  if (tipo === "image/jpeg") { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); } // JPG não tem transparência
  c.imageSmoothingQuality = "high";
  c.drawImage(bitmap, 0, 0, w, h);
  return new Promise((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error("não exportou"))), tipo, qualidade));
}

async function processar(item) {
  const { bitmap, arquivo } = item;
  const tipo = $("formato").value || arquivo.type;
  let r;
  if ($("modo").value === "peso") {
    const limite = Number($("limite").value) * Number($("unidade").value);
    if (!(limite > 0)) return false;
    r = await caberEm(bitmap.width, bitmap.height, limite, tipo !== "image/png", (w, h, q) => exportar(bitmap, tipo, w, h, q));
  } else {
    const t = calcularTamanho(bitmap.width, bitmap.height, {
      modo: $("modo").value, percentual: Number($("percentual").value),
      largura: Number($("largura").value), altura: Number($("altura").value), proporcao: $("proporcao").checked,
    });
    if (!t) return false;
    r = { ...t, coube: true, blob: await exportar(bitmap, tipo, t.w, t.h, Number($("qualidade").value) / 100) };
  }
  if (item.saida) URL.revokeObjectURL(item.saida);
  item.baixar.href = item.saida = URL.createObjectURL(r.blob);
  // blob.type, e não tipo: navegador que não grava WebP devolve PNG
  item.baixar.download = `${arquivo.name.replace(/\.[^.]+$/, "") || "imagem"}-${r.w}x${r.h}.${EXTENSAO[r.blob.type]}`;
  item.baixar.hidden = false;
  item.meta.textContent = `${bitmap.width}×${bitmap.height} px, ${peso(arquivo.size)} → ${r.w}×${r.h} px, ${peso(r.blob.size)}`
    + (r.coube ? "" : ". Não consegui chegar ao limite.");
  return true;
}

$("opcoes").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (trabalhando) return;
  trabalhando = true;
  $("redimensionar").disabled = true;
  avisar("");
  let falhas = 0;
  for (const item of itens) {
    try { if (!(await processar(item))) falhas++; } catch { falhas++; }
  }
  if (falhas) avisar(`${falhas === 1 ? "1 imagem não mudou" : falhas + " imagens não mudaram"}. Confira as medidas: o máximo é ${MAX_LADO} px por lado.`);
  $("redimensionar").disabled = false;
  trabalhando = false;
});

function mostrarModo() {
  for (const e of document.querySelectorAll("[data-modo]")) {
    e.hidden = !e.dataset.modo.split(" ").includes($("modo").value);
    // campo escondido e inválido travaria o envio do formulário
    for (const campo of e.querySelectorAll("input, select")) campo.disabled = e.hidden;
  }
}
$("modo").addEventListener("change", mostrarModo);
mostrarModo();
$("qualidade").addEventListener("input", () => { $("valorQualidade").value = $("qualidade").value; });

$("arquivos").addEventListener("change", () => { adicionar([...$("arquivos").files]); $("arquivos").value = ""; });
for (const tipo of ["dragover", "dragleave", "drop"]) {
  $("soltar").addEventListener(tipo, (e) => {
    e.preventDefault();
    $("soltar").classList.toggle("arrastando", tipo === "dragover");
    if (tipo === "drop") adicionar([...e.dataTransfer.files]);
  });
}
