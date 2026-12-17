// Runs before first paint: marks JS as available and restores the saved theme.
document.documentElement.classList.add('js');
try { if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light'; } catch (e) {}
