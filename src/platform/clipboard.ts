/**
 * Copia un texto al portapapeles. Donde el navegador no deja (por ejemplo, en un móvil entrando por IP,
 * sin HTTPS), lo enseña en un cuadro ya seleccionado para copiarlo a mano.
 */
export async function copyText(text: string, closeLabel: string): Promise<'copied' | 'shown'> {
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    showTextBox(text, closeLabel);
    return 'shown';
  }
}

const BOX_ID = 'pansin-text-box';

export function removeTextBox(): void {
  document.getElementById(BOX_ID)?.remove();
}

function showTextBox(text: string, closeLabel: string): void {
  removeTextBox();
  const box = document.createElement('div');
  box.id = BOX_ID;
  box.style.cssText =
    'position:fixed;inset:5%;z-index:10;display:flex;flex-direction:column;gap:8px;';
  const area = document.createElement('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.cssText = 'flex:1;font:12px monospace;';
  const close = document.createElement('button');
  close.textContent = closeLabel;
  close.style.cssText = 'min-height:48px;font-size:18px;';
  close.addEventListener('click', removeTextBox);
  box.append(area, close);
  document.body.append(box);
  area.select();
}
