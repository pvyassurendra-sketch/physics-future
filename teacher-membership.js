/** Teacher membership tiers and tool access — www.PhysicsFuture.com */

const TEACHER_TOOLS = [
  { id: 'panel', num: 1, icon: '📋', name: 'Teacher Panel', href: 'teacher-dashboard.html', desc: 'Main dashboard and control centre.' },
  { id: 'posts', num: 2, icon: '📢', name: 'Announcements', href: 'posts.html', desc: 'Publish updates for your batch.' },
  { id: 'notes', num: 3, icon: '📝', name: 'Class Notes', href: 'notes.html', desc: 'Share PDF study material.' },
  { id: 'videos', num: 4, icon: '🎬', name: 'Class Videos', href: 'videos.html', desc: 'Demo class + recorded lectures.' },
  { id: 'tests', num: 5, icon: '📊', name: 'Tests & Mocks', href: 'tests.html', desc: 'Weekly tests and mock papers.' },
  { id: 'ask', num: 6, icon: '🤖', name: 'Ask AI', href: 'ask.html', desc: '9 AI engines for teaching prep.' },
  { id: 'notices', num: 7, icon: '📌', name: 'Important Notices', href: 'teacher-dashboard.html#important-things', desc: 'Urgent student alerts after login.' },
  { id: 'student-plans', num: 8, icon: '⭐', name: 'Student Membership', href: 'membership.html#student-membership', desc: 'Manage student enrollment plans.' },
];

const TEACHER_PLANS = {
  demo: {
    name: 'Demo',
    price: 0,
    priceLabel: 'Free',
    toolCount: 1,
    toolIds: ['videos'],
    subtitle: 'Try before you enroll — 1 tool',
    features: ['Demo class access', 'Class Videos only', 'Free preview for new teachers'],
    waText: 'Hi, I want the free Demo teacher plan on PhysicsFuture.com',
    cta: 'Start Free Demo',
    outline: true,
  },
  basic: {
    name: 'Basic',
    price: 1999,
    priceLabel: '₹1,999',
    toolCount: 2,
    toolIds: ['panel', 'videos'],
    subtitle: '2 tools · solo tutor',
    features: ['Teacher Panel', 'Class Videos (incl. demo class)', 'Up to 30 students'],
    waText: 'Hi, I want Teacher Basic (₹1,999) — 2 tools on PhysicsFuture.com',
    cta: 'Enroll via WhatsApp',
    outline: true,
  },
  pro: {
    name: 'Pro',
    price: 2999,
    priceLabel: '₹2,999',
    toolCount: 6,
    toolIds: ['panel', 'posts', 'notes', 'videos', 'tests', 'ask'],
    subtitle: '6 tools · growing batch',
    featured: true,
    features: ['All Basic tools', '+ Announcements, Notes', '+ Tests & Mocks, Ask AI', 'Up to 100 students'],
    waText: 'Hi, I want Teacher Pro (₹2,999) — 6 tools on PhysicsFuture.com',
    cta: 'Enroll via WhatsApp',
    outline: false,
  },
  institute: {
    name: 'Institute',
    price: 3999,
    priceLabel: '₹3,999',
    toolCount: 8,
    toolIds: TEACHER_TOOLS.map((t) => t.id),
    subtitle: 'All 8 tools · coaching centre',
    features: ['Every platform tool unlocked', 'Important Notices + Student Plans', 'Unlimited students', 'Priority support'],
    waText: 'Hi, I want Teacher Institute (₹3,999) — all 8 tools on PhysicsFuture.com',
    cta: 'Enroll via WhatsApp',
    outline: true,
  },
};

function planHasTool(planId, toolId) {
  return TEACHER_PLANS[planId]?.toolIds.includes(toolId);
}

function renderTeacherToolsGrid(containerId, highlightPlan) {
  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = TEACHER_TOOLS.map((t) => {
    const included = highlightPlan ? planHasTool(highlightPlan, t.id) : true;
    const cls = included ? '' : ' tool-locked';
    return `
      <a class="teacher-tool-card${cls}" href="${included ? t.href : 'membership.html#teacher-membership'}" data-tool="${t.id}">
        <span class="teacher-tool-num">${t.num}</span>
        ${!included ? '<span class="tool-lock-badge">🔒</span>' : ''}
        <div class="teacher-tool-icon">${t.icon}</div>
        <h3>${t.name}</h3>
        <p>${t.desc}</p>
      </a>`;
  }).join('');
}

function renderTeacherPlanCards(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const order = ['demo', 'basic', 'pro', 'institute'];
  el.innerHTML = order.map((key) => {
    const p = TEACHER_PLANS[key];
    const toolList = TEACHER_TOOLS.map((t) => {
      const ok = planHasTool(key, t.id);
      return `<li class="${ok ? 'tool-included' : 'tool-excluded'}">${ok ? '✓' : '—'} ${t.name}</li>`;
    }).join('');

    const btnClass = p.outline ? 'btn btn-outline' : 'btn';
    const href = key === 'demo'
      ? 'videos.html'
      : `https://wa.me/919934379825?text=${encodeURIComponent(p.waText)}`;

    return `
      <article class="card plan-card plan-card-teacher ${p.featured ? 'featured' : ''}">
        ${p.featured ? '<span class="plan-badge">Most Popular</span>' : ''}
        <h3>Teacher ${p.name}</h3>
        <p class="plan-tool-count">${p.toolCount} tool${p.toolCount > 1 ? 's' : ''}</p>
        <p class="plan-price">${p.priceLabel}${p.price ? '<span> / month</span>' : ''}</p>
        <p style="color:var(--text-muted);font-size:0.9rem;">${p.subtitle}</p>
        <ul class="plan-features">${p.features.map((f) => `<li>${f}</li>`).join('')}</ul>
        <ul class="plan-tool-matrix">${toolList}</ul>
        <a class="${btnClass}" href="${href}" ${key !== 'demo' ? 'target="_blank" rel="noopener noreferrer"' : ''}>${p.cta}</a>
      </article>`;
  }).join('');
}

function getTeacherPlanFromUser() {
  try {
    const teacher = JSON.parse(localStorage.getItem('pyf_teacher'));
    return teacher?.plan || 'institute';
  } catch {
    return 'demo';
  }
}

function teacherCanUseTool(toolId) {
  const plan = getTeacherPlanFromUser();
  return planHasTool(plan, toolId);
}

function renderTeacherToolsForDashboard(containerId) {
  const el = document.getElementById(containerId);
  if (!el || typeof TEACHER_TOOLS === 'undefined') return;

  const plan = getTeacherPlanFromUser();
  const planInfo = TEACHER_PLANS[plan];
  const badge = document.getElementById('teacher-plan-badge');
  if (badge && planInfo) {
    badge.textContent = `Plan: ${planInfo.name} · ${planInfo.toolCount} tool${planInfo.toolCount > 1 ? 's' : ''}`;
  }

  el.innerHTML = TEACHER_TOOLS.map((t) => {
    const included = planHasTool(plan, t.id);
    return `
      <a class="teacher-tool-card${included ? '' : ' tool-locked'}" href="${included ? t.href : 'membership.html#teacher-membership'}">
        <span class="teacher-tool-num">${t.num}</span>
        ${included ? '' : '<span class="tool-lock-badge">🔒</span>'}
        <div class="teacher-tool-icon">${t.icon}</div>
        <h3>${t.name}</h3>
        <p>${t.desc}</p>
        ${!included ? '<span class="tag tag-locked" style="margin-top:0.5rem;display:inline-block;">Upgrade plan</span>' : ''}
      </a>`;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  renderTeacherToolsGrid('teacher-tools-grid');
  renderTeacherPlanCards('teacher-plan-cards');
  renderTeacherToolsForDashboard('teacher-dashboard-tools');
});
