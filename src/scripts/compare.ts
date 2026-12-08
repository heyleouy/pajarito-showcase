/** Progressive filter for the compare view. Without JS every variant shows both sizes and its source. */
const form = document.querySelector<HTMLFormElement>('[data-compare-filter]');
const list = document.querySelector<HTMLElement>('.sc-compare');
if (form && list) {
  const KEY = 'pj-showcase-compare';
  const restore = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { v: string[]; w: string; src: boolean } | null;
      if (!saved) return;
      for (const box of form.querySelectorAll<HTMLInputElement>('input[name="v"]')) box.checked = saved.v.includes(box.value);
      const w = form.querySelector<HTMLInputElement>(`input[name="w"][value="${saved.w}"]`);
      if (w) w.checked = true;
      form.querySelector<HTMLInputElement>('input[name="src"]')!.checked = saved.src;
    } catch {
      /* storage unavailable: keep defaults */
    }
  };
  const apply = () => {
    const data = new FormData(form);
    const chosen = data.getAll('v') as string[];
    const w = String(data.get('w') ?? 'desktop');
    const src = data.has('src');
    list.dataset.width = w;
    list.toggleAttribute('data-hide-source', !src);
    for (const col of list.querySelectorAll<HTMLElement>('[data-variant]')) col.hidden = !chosen.includes(col.dataset.variant!);
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: chosen, w, src }));
    } catch {
      /* ignore */
    }
  };
  restore();
  form.hidden = false;
  form.addEventListener('change', apply);
  apply();
}
