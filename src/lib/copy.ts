export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Navegador sem a API de área de transferência. Fica ao lado do foco para funcionar dentro de janelas.
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    (document.activeElement?.parentElement ?? document.body).append(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
