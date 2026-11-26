const menuToggle = document.querySelector('.menu-toggle');
const primaryNav = document.querySelector('.primary-nav');
const themeToggle = document.querySelector('.theme-toggle');
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

let savedTheme = 'dark';
try {
  const storedTheme = localStorage.getItem('inayat-portfolio-theme');
  if (storedTheme === 'light' || storedTheme === 'dark') savedTheme = storedTheme;
} catch {
  // The theme switch still works when browser storage is unavailable.
}

document.documentElement.dataset.theme = savedTheme;

function updateThemeControl(theme) {
  const lightTheme = theme === 'light';
  const label = lightTheme ? 'Switch to dark theme' : 'Switch to light theme';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.setAttribute('title', label);
  themeToggle.setAttribute('aria-pressed', String(lightTheme));
  themeToggle.querySelector('span').textContent = lightTheme ? '☾' : '☼';
  themeColorMeta.setAttribute('content', lightTheme ? '#f7f5f2' : '#111111');
}

updateThemeControl(savedTheme);

themeToggle.addEventListener('click', () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = nextTheme;
  updateThemeControl(nextTheme);
  try {
    localStorage.setItem('inayat-portfolio-theme', nextTheme);
  } catch {
    // Keep the selected theme for this page view if storage is unavailable.
  }
});

function closeMenu() {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
  primaryNav.classList.remove('is-open');
}

menuToggle.addEventListener('click', () => {
  const expanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!expanded));
  menuToggle.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  primaryNav.classList.toggle('is-open', !expanded);
});

primaryNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    closeMenu();
    primaryNav.querySelectorAll('a').forEach((item) => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'page');
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

const sections = [...document.querySelectorAll('main section[id]')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      primaryNav.querySelectorAll('a').forEach((link) => {
        if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  sections.forEach((section) => observer.observe(section));
}

const caseStudies = {
  ecommerce: {
    category: 'AI · E-COMMERCE · ACADEMIC CONCEPT',
    title: 'AI-Based Smart E-Commerce Platform',
    description: 'An academic project concept for a smart e-commerce platform featuring AI-based product recommendations and product analytics.',
    stack: ['Python', 'JavaScript', 'HTML', 'CSS', 'React', 'Git'],
    note: 'Academic project. The repository link opens the source shared on GitHub.',
  },
  portfolio: {
    category: 'WEB DESIGN · PERSONAL PROJECT',
    title: 'Developer Portfolio',
    description: 'A responsive portfolio for presenting Inayat’s background, technical toolkit, and project work. This version uses a dark palette with orange accents, a mobile navigation menu, and accessible section links.',
    stack: ['HTML5', 'CSS3', 'JavaScript'],
    note: 'Status: portfolio site. Add a public URL after deployment.',
  },
};

const caseDialog = document.querySelector('.case-dialog');
const caseDialogTitle = document.querySelector('#case-dialog-title');
const caseDialogCategory = document.querySelector('#case-dialog-category');
const caseDialogDescription = document.querySelector('#case-dialog-description');
const caseDialogTags = document.querySelector('#case-dialog-tags');
const caseDialogNote = document.querySelector('#case-dialog-note');

document.querySelectorAll('[data-case-study]').forEach((button) => {
  button.addEventListener('click', () => {
    const project = caseStudies[button.dataset.caseStudy];
    if (!project) return;
    caseDialogCategory.textContent = project.category;
    caseDialogTitle.textContent = project.title;
    caseDialogDescription.textContent = project.description;
    caseDialogNote.textContent = project.note;
    caseDialogTags.replaceChildren(...project.stack.map((technology) => {
      const tag = document.createElement('li');
      tag.textContent = technology;
      return tag;
    }));
    caseDialog.showModal();
  });
});

document.querySelector('.case-close').addEventListener('click', () => caseDialog.close());
caseDialog.addEventListener('click', (event) => {
  if (event.target === caseDialog) caseDialog.close();
});
