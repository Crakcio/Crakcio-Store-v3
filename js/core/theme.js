const THEME_KEY = 'crakcio-theme';

export function applySavedTheme(){
  const link = document.getElementById('themeStylesheet');
  if (!link) return;
  const dir = link.dataset.cssDir || '';     // <- lee "css/"
  const theme = (localStorage.getItem(THEME_KEY) || 'a').toLowerCase();
  link.href = `${dir}style-${theme === 'b' ? 'b' : 'a'}.css`;
  const toggle = document.getElementById('themeToggle');
  if (toggle) toggle.textContent = theme === 'b' ? 'B' : 'A';
}

export function toggleTheme(){
  const next = (localStorage.getItem(THEME_KEY) || 'a') === 'a' ? 'b' : 'a';
  localStorage.setItem(THEME_KEY, next);
  applySavedTheme();
}
