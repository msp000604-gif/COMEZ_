const menuToggle = document.querySelector('.menu-toggle');
const menu = document.getElementById('project-menu');
const mobile = window.matchMedia('(max-width: 700px)');

function setOpen(open) {
  menuToggle.setAttribute('aria-expanded', String(open));
}

menuToggle.hidden = false;
menuToggle.addEventListener('click', () => setOpen(menuToggle.getAttribute('aria-expanded') === 'false'));

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setOpen(false);
    menuToggle.focus();
  }
});

document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !menuToggle.contains(event.target)) setOpen(false);
});

menu.addEventListener('click', event => {
  if (event.target.closest('a')) setOpen(false);
});

mobile.addEventListener('change', () => setOpen(false));
