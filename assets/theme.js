// Runs before first paint: marks JS as available and picks the saved theme, or the device's.
document.documentElement.classList.add('js');
window.paintTheme = light => {
  const root = document.documentElement, bar = document.querySelector('meta[name=theme-color]');
  if (light) root.dataset.theme = 'light'; else delete root.dataset.theme;
  if (bar) bar.content = light ? '#f1efea' : '#08090a';
};
{
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  window.paintTheme(saved ? saved === 'light' : matchMedia('(prefers-color-scheme: light)').matches);
}
