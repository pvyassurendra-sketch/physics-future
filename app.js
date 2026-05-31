const STORAGE = {
  student: 'pyf_student',
  teacher: 'pyf_teacher',
  posts: 'pyf_posts',
  membership: 'pyf_membership',
};

const DEMO = {
  teacher: { email: 'teacher@physicsfuture.com', password: 'teacher123' },
  student: { email: 'student@demo.com', password: 'student123' },
};

function getStudent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.student));
  } catch {
    return null;
  }
}

function getTeacher() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE.teacher));
  } catch {
    return null;
  }
}

function isLoggedIn() {
  return !!(getStudent() || getTeacher());
}

function hasMembership() {
  const student = getStudent();
  return student && student.membership;
}

function canAccessContent() {
  return hasMembership() || getTeacher();
}

function logout() {
  localStorage.removeItem(STORAGE.student);
  localStorage.removeItem(STORAGE.teacher);
  window.location.href = 'index.html';
}

function getPosts() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE.posts));
    if (Array.isArray(stored) && stored.length) return stored;
  } catch { /* ignore */ }
  return DEFAULT_POSTS;
}

function savePosts(posts) {
  localStorage.setItem(STORAGE.posts, JSON.stringify(posts));
}

const DEFAULT_POSTS = [
  {
    id: '1',
    title: 'Welcome to the New Batch — IIT-JEE 2026',
    body: 'Classes begin next Monday. Please complete your diagnostic test and review Unit 1 notes before the first session.',
    date: '2026-05-28',
    author: 'Surendra Sir',
  },
  {
    id: '2',
    title: 'NEET Physics: Weekly Test Schedule',
    body: 'Every Sunday at 10 AM — Mechanics & Thermodynamics rotation. Test links will appear in the Tests section for members.',
    date: '2026-05-25',
    author: 'Surendra Sir',
  },
];

function initNav() {
  const toggle = document.querySelector('.nav-toggle');
  const links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
  }

  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a[data-page]').forEach((a) => {
    if (a.getAttribute('data-page') === path) a.classList.add('active');
  });

  const student = getStudent();
  const teacher = getTeacher();
  const loginLink = document.getElementById('nav-login-link');
  const logoutBtn = document.getElementById('nav-logout');

  if (loginLink) {
    if (student) {
      loginLink.textContent = 'My Dashboard';
      loginLink.href = 'student-dashboard.html';
    } else if (teacher) {
      loginLink.textContent = 'Teacher Panel';
      loginLink.href = 'teacher-dashboard.html';
    }
  }

  if (logoutBtn && (student || teacher)) {
    logoutBtn.style.display = 'inline-flex';
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  }
}

function renderAccessBanner(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  if (canAccessContent()) {
    el.innerHTML = `<div class="alert alert-success">You have full access to all study materials.</div>`;
    return;
  }

  el.innerHTML = `
    <div class="locked-banner">
      <p>🔒 Notes, videos, and tests are available to enrolled members. Log in or join a membership plan.</p>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <a href="student-login.html" class="btn btn-sm">Student Login</a>
        <a href="membership.html" class="btn btn-sm btn-outline">View Membership</a>
      </div>
    </div>`;
}

function applyContentLock() {
  if (canAccessContent()) return;
  document.querySelectorAll('[data-members-only]').forEach((el) => {
    el.classList.add('item-locked');
  });
}

function setupStudentLogin(formId) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    const errorEl = document.getElementById('login-error');

    if (
      email === DEMO.student.email &&
      password === DEMO.student.password
    ) {
      localStorage.setItem(
        STORAGE.student,
        JSON.stringify({ email, name: 'Demo Student', membership: true })
      );
      window.location.href = 'student-dashboard.html';
      return;
    }

    if (errorEl) {
      errorEl.textContent = 'Invalid credentials. Demo: student@demo.com / student123';
      errorEl.style.display = 'block';
    }
  });
}

function setupTeacherLogin(formId) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = form.email.value.trim();
    const password = form.password.value;
    const errorEl = document.getElementById('login-error');

    if (
      email === DEMO.teacher.email &&
      password === DEMO.teacher.password
    ) {
      localStorage.setItem(
        STORAGE.teacher,
        JSON.stringify({ email, name: 'Surendra Sir', plan: 'institute', loggedInAt: Date.now() })
      );
      window.location.href = 'teacher-dashboard.html';
      return;
    }

    if (errorEl) {
      errorEl.textContent = 'Invalid credentials. Demo: teacher@physicsfuture.com / teacher123';
      errorEl.style.display = 'block';
    }
  });
}

function guardStudentDashboard() {
  if (!getStudent()) window.location.href = 'student-login.html';
}

function guardTeacherDashboard() {
  if (!getTeacher()) window.location.href = 'teacher-login.html';
}

function renderPosts(containerId, editable) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const posts = getPosts().sort((a, b) => b.date.localeCompare(a.date));

  if (!posts.length) {
    container.innerHTML = '<div class="empty-state"><p>No posts yet.</p></div>';
    return;
  }

  container.innerHTML = posts
    .map(
      (p) => `
    <article class="card post-item" data-id="${p.id}">
      <p class="post-date">${formatDate(p.date)} · ${p.author}</p>
      <h3>${escapeHtml(p.title)}</h3>
      <p>${escapeHtml(p.body)}</p>
      ${
        editable
          ? `<div class="post-actions">
              <button type="button" class="btn btn-sm btn-danger" data-delete="${p.id}">Delete</button>
            </div>`
          : ''
      }
    </article>`
    )
    .join('');

  if (editable) {
    container.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete');
        const updated = getPosts().filter((p) => p.id !== id);
        savePosts(updated);
        renderPosts(containerId, true);
      });
    });
  }
}

function setupPostForm(formId, listId) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = form.title.value.trim();
    const body = form.body.value.trim();
    if (!title || !body) return;

    const posts = getPosts();
    posts.unshift({
      id: Date.now().toString(),
      title,
      body,
      date: new Date().toISOString().slice(0, 10),
      author: getTeacher()?.name || 'Teacher',
    });
    savePosts(posts);
    form.reset();
    renderPosts(listId, true);

    const msg = document.getElementById('post-success');
    if (msg) {
      msg.style.display = 'block';
      setTimeout(() => { msg.style.display = 'none'; }, 3000);
    }
  });
}

function formatDate(iso) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

const DEFAULT_IMPORTANT = [
  {
    id: '1',
    icon: '📅',
    title: 'Live Class Timings',
    body: 'Monday to Saturday · 6:00 PM – 8:00 PM · 100% Online. Join 5 minutes early with notebook and pen ready.',
    priority: 'high',
    link: '',
    linkLabel: '',
  },
  {
    id: '2',
    icon: '📋',
    title: 'Weekly Test — Every Sunday',
    body: 'Test opens at 10:00 AM sharp. Mechanics & Thermodynamics rotation. Complete within 45 minutes from the Tests section.',
    priority: 'high',
    link: 'tests.html',
    linkLabel: 'Go to Tests',
  },
  {
    id: '3',
    icon: '📚',
    title: 'Homework Before Class',
    body: 'Download and revise the assigned notes chapter before each live session. Unprepared students may miss key concepts.',
    priority: 'normal',
    link: 'notes.html',
    linkLabel: 'Open Notes',
  },
  {
    id: '4',
    icon: '🎯',
    title: 'IIT-JEE 2026 Focus',
    body: 'This month: Master Rotational Motion, Gravitation, and Thermodynamics. Solve at least 20 PYQs per week.',
    priority: 'normal',
    link: 'tests.html',
    linkLabel: 'Practice Tests',
  },
  {
    id: '5',
    icon: '🧬',
    title: 'NEET 2026 Focus',
    body: 'Align Physics with NCERT line-by-line. Use Ask AI for quick concept doubts between classes.',
    priority: 'normal',
    link: 'ask.html',
    linkLabel: 'Ask AI',
  },
  {
    id: '6',
    icon: '📞',
    title: 'Doubt Support',
    body: 'WhatsApp / Call: 9934379825 · Available 8:00 AM – 9:00 PM · Email: pvyassurendra@gmail.com',
    priority: 'high',
    link: 'https://wa.me/919934379825',
    linkLabel: 'WhatsApp Sir',
  },
  {
    id: '7',
    icon: '⚠️',
    title: 'Exam Discipline',
    body: 'No mobile phone during tests. Show full working for numerical problems. Review mistakes within 24 hours of each test.',
    priority: 'urgent',
    link: '',
    linkLabel: '',
  },
  {
    id: '8',
    icon: '🎬',
    title: 'Missed a Class?',
    body: 'Watch the recorded session in Class Videos within 48 hours and submit doubts via Ask AI or WhatsApp.',
    priority: 'normal',
    link: 'videos.html',
    linkLabel: 'Watch Videos',
  },
];

function getImportantItems() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE.important));
    if (Array.isArray(stored) && stored.length) return stored;
  } catch { /* ignore */ }
  return DEFAULT_IMPORTANT;
}

function saveImportantItems(items) {
  localStorage.setItem(STORAGE.important, JSON.stringify(items));
}

const PRIORITY_ORDER = { urgent: 0, high: 1, normal: 2 };

function sortImportant(items) {
  return [...items].sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9));
}

function importantItemHtml(item, editable) {
  const priClass = item.priority === 'urgent' ? 'important-urgent' : item.priority === 'high' ? 'important-high' : '';
  const link = item.link
    ? `<a href="${escapeHtml(item.link)}" class="btn btn-sm btn-outline important-link"${item.link.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${escapeHtml(item.linkLabel || 'Open')}</a>`
    : '';
  return `
    <article class="important-item ${priClass}" data-id="${item.id}">
      <div class="important-icon">${item.icon || '📌'}</div>
      <div class="important-body">
        <div class="important-head">
          <h3>${escapeHtml(item.title)}</h3>
          ${item.priority === 'urgent' ? '<span class="important-badge">Urgent</span>' : ''}
          ${item.priority === 'high' ? '<span class="important-badge important-badge-high">Important</span>' : ''}
        </div>
        <p>${escapeHtml(item.body)}</p>
        ${link}
      </div>
      ${editable ? `<button type="button" class="btn btn-sm btn-danger important-delete" data-delete="${item.id}">Delete</button>` : ''}
    </article>`;
}

function renderImportantThings(containerId, editable) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const items = sortImportant(getImportantItems());
  container.innerHTML = items.map((item) => importantItemHtml(item, editable)).join('');

  if (editable) {
    container.querySelectorAll('.important-delete').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete');
        saveImportantItems(getImportantItems().filter((i) => i.id !== id));
        renderImportantThings(containerId, true);
        renderImportantNotice();
      });
    });
  }
}

function renderImportantNotice() {
  const user = getCurrentUser();
  let notice = document.getElementById('important-notice');
  if (!user) {
    if (notice) notice.remove();
    return;
  }

  const urgent = sortImportant(getImportantItems()).filter((i) => i.priority === 'urgent' || i.priority === 'high').slice(0, 3);
  if (!urgent.length) return;

  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'important-notice';
    notice.className = 'important-notice';
    const anchor = document.getElementById('logged-in-bar') || document.querySelector('.site-nav');
    if (anchor) anchor.after(notice);
  }

  const dash = user.role === 'teacher' ? 'teacher-dashboard.html' : 'student-dashboard.html';
  notice.innerHTML = `
    <div class="important-notice-inner">
      <div class="important-notice-label">📌 Important</div>
      <ul class="important-notice-list">
        ${urgent.map((i) => `<li><strong>${escapeHtml(i.title)}:</strong> ${escapeHtml(i.body.slice(0, 90))}${i.body.length > 90 ? '…' : ''}</li>`).join('')}
      </ul>
      <a href="${dash}#important-things" class="btn btn-sm btn-outline">View All</a>
    </div>`;
}

function setupImportantForm(formId, listId) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = form.title.value.trim();
    const body = form.body.value.trim();
    const priority = form.priority.value;
    const icon = form.icon.value.trim() || '📌';
    const link = form.link.value.trim();
    const linkLabel = form.linkLabel.value.trim();
    if (!title || !body) return;

    const items = getImportantItems();
    items.unshift({
      id: Date.now().toString(),
      icon,
      title,
      body,
      priority,
      link,
      linkLabel,
    });
    saveImportantItems(items);
    form.reset();
    renderImportantThings(listId, true);
    renderImportantNotice();

    const msg = document.getElementById('important-success');
    if (msg) {
      msg.style.display = 'block';
      setTimeout(() => { msg.style.display = 'none'; }, 3000);
    }
  });
}

document.addEventListener('DOMContentLoaded', initNav);
