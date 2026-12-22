// Visitas (Web Analytics) e velocidade (Speed Insights) da Vercel, sem cookies. Nada do que a pessoa marca é enviado.
// Só no site publicado: o HTML baixado, o desenvolvimento e as prévias não medem nada.
export const SITE = 'controle-matriculas-eca.vercel.app';

export function startObservability(): void {
  if (location.hostname !== SITE) return;
  for (const path of ['insights', 'speed-insights']) {
    const script = document.createElement('script');
    script.defer = true;
    script.src = `/_vercel/${path}/script.js`;
    document.head.append(script);
  }
}
