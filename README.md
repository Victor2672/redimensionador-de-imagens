# 🖼️ Redimensionador de imagens

Muda o tamanho de até 20 imagens de uma vez, por pixels, porcentagem ou tamanho do arquivo. Nada é enviado para um servidor.

**[Usar a versão do meu site](https://victorsa.com.br/projetos/redimensionar-imagem/)**, que também sugere texto alternativo com IA.

![Três imagens reduzidas para 800 pixels de largura](tela.png)

## Decisões

- **Tudo acontece no navegador**, com `createImageBitmap` e `canvas`.
- **Para caber em um limite, como 100 KB,** ele primeiro baixa a qualidade e só depois diminui a imagem. Se não der, avisa.
- **PNG não tem controle de qualidade**, então só muda de tamanho.
- **Fotos de celular gravadas deitadas** são endireitadas antes.
- **A decisão do tamanho é separada do canvas**, para dar para testar no Node.js.

## Como rodar

Baixe o repositório e abra o `index.html` no navegador. Não há dependências nem etapa de build.

## Testes

Precisa do Node.js 20 ou mais novo.

```bash
npm test
```

São 11, sobre medidas, proporção e limite de tamanho. O desenho no canvas não tem teste automático.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `tamanho.js` | Calcula as medidas e busca a qualidade que cabe no limite |
| `tela.js` | Abre, desenha e baixa as imagens |

## Limitações

- Até 25 MB por imagem e 8.000 pixels por lado.
- Ampliar não melhora a nitidez.
- Um PNG menor em pixels pode pesar mais que o original.
- As informações da foto, como local e câmera, não vão para o arquivo novo.

Feito com apoio de IA na programação.
