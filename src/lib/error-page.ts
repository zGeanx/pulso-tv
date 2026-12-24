export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Esta página não carregou | Pulso TV</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 16px/1.5 system-ui, -apple-system, sans-serif; background: #0b0e13; color: #f2f5f9; display: grid; place-items: center; min-height: 100vh; min-height: 100svh; margin: 0; padding: 1.5rem; box-sizing: border-box; }
      main { max-width: 28rem; text-align: center; }
      h1 { font-size: 1.375rem; margin: 0 0 0.5rem; }
      p { color: #b3bcc9; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap; }
      a, button { display: grid; place-items: center; height: 48px; padding: 0 22px; border: 0; border-radius: 10px; font: inherit; font-weight: 600; cursor: pointer; text-decoration: none; background: #131820; color: inherit; }
      button { background: #f2f5f9; color: #0b0e13; }
    </style>
  </head>
  <body>
    <main>
      <h1>Esta página não carregou</h1>
      <p>O problema é do nosso lado. Tente de novo ou volte ao início.</p>
      <div class="actions">
        <button onclick="location.reload()">Tentar de novo</button>
        <a href="/">Ir para o início</a>
      </div>
    </main>
  </body>
</html>`;
}
