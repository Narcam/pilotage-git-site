/** Copie un texte dans le presse-papiers (seule « action » autorisée côté Git : lecture seule). */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
