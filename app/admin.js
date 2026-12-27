import {
  ADMIN_EMAILS,
  isAdminEmail,
  isInAppBrowser,
  loadAccount,
  signInWithGoogleFirebase,
  restoreGoogleSession,
  signOutGoogleFirebase,
  adminListAccessRequests,
  adminSetUserAccess,
  adminDeleteUserAccess,
  adminListInvites,
  adminAddInvite,
  adminDeleteInvite,
} from './auth-sync.js';

const $ = (id) => document.getElementById(id);

const el = {
  loginBox: $('admin-login-box'),
  inappWarn: $('admin-inapp-warn'),
  authMsg: $('admin-auth-msg'),
  btnGoogle: $('btn-admin-google'),
  btnSignoutDenied: $('btn-admin-signout-denied'),
  panel: $('admin-panel'),
  emailBadge: $('admin-email-badge'),
  btnRefresh: $('btn-admin-refresh'),
  btnSignout: $('btn-admin-signout'),
  statPending: $('stat-pending'),
  statApproved: $('stat-approved'),
  statKicked: $('stat-kicked'),
  statusBanner: $('admin-status-banner'),
  inviteCountBadge: $('invite-count-badge'),
  inpInviteEmail: $('inp-invite-email'),
  inpInviteNote: $('inp-invite-note'),
  btnAddInvite: $('btn-add-invite'),
  inviteList: $('invite-list'),
  userCountBadge: $('user-count-badge'),
  filterBar: $('admin-filter-bar'),
  inpSearch: $('inp-admin-search'),
  userList: $('admin-user-list'),
  empty: $('admin-empty'),
};

let allUsers = [];
let allInvites = [];
let filterMode = 'all';

function showAuthMessage(text, kind = 'warn') {
  if (!el.authMsg) return;
  el.authMsg.hidden = !text;
  el.authMsg.textContent = text || '';
  el.authMsg.className = `callout ${kind}`;
}

function showBanner(text, kind = 'ok') {
  if (!el.statusBanner) return;
  el.statusBanner.hidden = !text;
  el.statusBanner.textContent = text || '';
  el.statusBanner.className = `callout ${kind}`;
}

function fmtTime(iso) {
  if (!iso) return '--';
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function renderInvites() {
  if (el.inviteCountBadge) el.inviteCountBadge.textContent = `${allInvites.length} email`;
  if (!el.inviteList) return;
  el.inviteList.innerHTML = '';
  if (!allInvites.length) {
    const empty = document.createElement('div');
    empty.className = 'mini-help-note';
    empty.textContent = 'Chưa có Gmail duyệt trước nào.';
    el.inviteList.append(empty);
    return;
  }
  for (const inv of allInvites) {
    const row = document.createElement('div');
    row.className = 'invite-row';
    const info = document.createElement('div');
    info.className = 'invite-info';
    const mail = document.createElement('strong');
    mail.textContent = inv.email;
    const meta = document.createElement('small');
    meta.textContent = `${inv.note ? `${inv.note} · ` : ''}Thêm lúc ${fmtTime(inv.createdAt)}`;
    info.append(mail, meta);

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'chip-btn danger';
    btnDel.textContent = 'Thu hồi';
    btnDel.addEventListener('click', async () => {
      try {
        await adminDeleteInvite({ email: inv.email });
        showBanner(`Đã thu hồi quyền duyệt trước của ${inv.email}.`, 'ok');
        await loadAdminData();
      } catch (err) {
        showBanner(err.message || 'Lỗi thu hồi email.', 'danger');
      }
    });
    row.append(info, btnDel);
    el.inviteList.append(row);
  }
}

function renderUsers() {
  const pendingCount = allUsers.filter((u) => u.status === 'pending').length;
  const approvedCount = allUsers.filter((u) => u.status === 'approved').length;
  const kickedCount = allUsers.filter((u) => u.status === 'kicked').length;
  if (el.statPending) el.statPending.textContent = String(pendingCount);
  if (el.statApproved) el.statApproved.textContent = String(approvedCount);
  if (el.statKicked) el.statKicked.textContent = String(kickedCount);
  if (el.userCountBadge) el.userCountBadge.textContent = `${allUsers.length} tài khoản`;

  if (el.filterBar) {
    for (const btn of el.filterBar.querySelectorAll('[data-filter]')) {
      btn.classList.toggle('active', btn.getAttribute('data-filter') === filterMode);
    }
  }

  const q = String(el.inpSearch?.value || '').trim().toLowerCase();
  const filtered = allUsers.filter((u) => {
    if (filterMode !== 'all' && u.status !== filterMode) return false;
    if (q) {
      const hay = `${u.displayName || ''} ${u.email || ''} ${u.uid || ''} ${u.note || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (el.empty) el.empty.hidden = filtered.length > 0;
  if (!el.userList) return;
  el.userList.innerHTML = '';

  for (const u of filtered) {
    const isMainAdmin = isAdminEmail(u.email) || u.role === 'admin';
    const card = document.createElement('article');
    card.className = `admin-user-card status-${u.status || 'pending'}`;

    const head = document.createElement('div');
    head.className = 'admin-user-head';
    const info = document.createElement('div');
    info.className = 'admin-user-info';
    const name = document.createElement('strong');
    name.textContent = u.displayName || u.email || 'Google User';
    const email = document.createElement('div');
    email.className = 'admin-user-email';
    email.textContent = u.email || u.uid;
    const meta = document.createElement('div');
    meta.className = 'admin-user-meta';
    meta.textContent = `Xin vào: ${fmtTime(u.requestedAt)} · Cập nhật: ${fmtTime(u.updatedAt)}${u.updatedBy ? ` (${u.updatedBy})` : ''}`;
    info.append(name, email, meta);

    const pill = document.createElement('span');
    if (isMainAdmin) {
      pill.className = 'status-pill admin';
      pill.textContent = '👑 ADMIN CHÍNH';
    } else if (u.status === 'approved') {
      pill.className = 'status-pill approved';
      pill.textContent = '✓ ĐÃ DUYỆT';
    } else if (u.status === 'kicked') {
      pill.className = 'status-pill kicked';
      pill.textContent = '⛔ ĐÃ KÍCH';
    } else {
      pill.className = 'status-pill pending';
      pill.textContent = '⏳ CHỜ DUYỆT';
    }
    head.append(info, pill);
    card.append(head);

    if (u.note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'mini-help-note';
      noteEl.textContent = `Ghi chú: ${u.note}`;
      card.append(noteEl);
    }

    if (!isMainAdmin) {
      const actions = document.createElement('div');
      actions.className = 'admin-actions-row';

      if (u.status !== 'approved') {
        const btnApprove = document.createElement('button');
        btnApprove.type = 'button';
        btnApprove.className = 'chip-btn active';
        btnApprove.textContent = u.status === 'kicked' ? '♻️ Duyệt lại' : '✅ Phê duyệt';
        btnApprove.addEventListener('click', async () => {
          try {
            await adminSetUserAccess({ uid: u.uid, existingRecord: u, status: 'approved', note: u.note || '' });
            showBanner(`Đã phê duyệt ${u.email || u.displayName} vào Moe Run ✓`, 'ok');
            await loadAdminData();
          } catch (err) {
            showBanner(err.message || 'Lỗi phê duyệt.', 'danger');
          }
        });
        actions.append(btnApprove);
      }

      if (u.status !== 'kicked') {
        const btnKick = document.createElement('button');
        btnKick.type = 'button';
        btnKick.className = 'chip-btn danger';
        btnKick.textContent = '👢 Kích khỏi App';
        btnKick.addEventListener('click', async () => {
          try {
            await adminSetUserAccess({
              uid: u.uid,
              existingRecord: u,
              status: 'kicked',
              note: 'Bị Admin khóa quyền truy cập',
            });
            showBanner(`Đã kích & xóa khỏi bảng xếp hạng: ${u.email || u.displayName}`, 'warn');
            await loadAdminData();
          } catch (err) {
            showBanner(err.message || 'Lỗi kích tài khoản.', 'danger');
          }
        });
        actions.append(btnKick);
      }

      const btnDelete = document.createElement('button');
      btnDelete.type = 'button';
      btnDelete.className = 'chip-btn danger';
      btnDelete.textContent = '🗑️ Xóa hồ sơ';
      btnDelete.addEventListener('click', async () => {
        try {
          await adminDeleteUserAccess({ uid: u.uid, email: u.email });
          showBanner(`Đã xóa vĩnh viễn hồ sơ ${u.email || u.displayName}.`, 'ok');
          await loadAdminData();
        } catch (err) {
          showBanner(err.message || 'Lỗi xóa hồ sơ.', 'danger');
        }
      });
      actions.append(btnDelete);

      card.append(actions);
    }

    el.userList.append(card);
  }
}

async function loadAdminData() {
  showBanner('Đang tải dữ liệu từ Cloud Firestore...', '');
  try {
    const [users, invites] = await Promise.all([
      adminListAccessRequests(),
      adminListInvites(),
    ]);
    allUsers = users;
    allInvites = invites;
    renderInvites();
    renderUsers();
    showBanner(`Đã đồng bộ lúc ${fmtTime(new Date().toISOString())} ✓`, 'ok');
  } catch (err) {
    showBanner(err.message || 'Không tải được dữ liệu Admin. Kiểm tra mạng hoặc Firestore Rules.', 'danger');
  }
}

function enterAdminMode(acc) {
  if (el.loginBox) el.loginBox.hidden = true;
  if (el.panel) el.panel.hidden = false;
  if (el.emailBadge) el.emailBadge.textContent = acc.email || ADMIN_EMAILS[0];
  loadAdminData();
}

function showDeniedOrLogin(acc = null, customError = '') {
  if (el.panel) el.panel.hidden = true;
  if (el.loginBox) el.loginBox.hidden = false;
  if (el.inappWarn) el.inappWarn.hidden = !isInAppBrowser();
  if (customError) {
    showAuthMessage(customError, 'danger');
    if (el.btnSignoutDenied) el.btnSignoutDenied.hidden = !acc;
    return;
  }
  if (acc && !isAdminEmail(acc.email)) {
    showAuthMessage(
      `⛔ Tài khoản ${acc.email || acc.displayName} không phải Admin (${ADMIN_EMAILS[0]}). Không có quyền truy cập trang quản trị.`,
      'danger'
    );
    if (el.btnSignoutDenied) el.btnSignoutDenied.hidden = false;
  } else {
    showAuthMessage('', '');
    if (el.btnSignoutDenied) el.btnSignoutDenied.hidden = true;
  }
}

el.btnGoogle?.addEventListener('click', async () => {
  try {
    showAuthMessage('Đang mở đăng nhập Google...', '');
    const res = await signInWithGoogleFirebase();
    if (res?.redirecting) {
      showAuthMessage('Đang chuyển sang trang đăng nhập Google...', '');
      return;
    }
    if (!isAdminEmail(res?.email)) {
      showDeniedOrLogin(res);
      return;
    }
    enterAdminMode(res);
  } catch (err) {
    showDeniedOrLogin(loadAccount(), err?.message || 'Không thể đăng nhập Google.');
  }
});

const handleSignOut = async () => {
  await signOutGoogleFirebase();
  allUsers = [];
  allInvites = [];
  showDeniedOrLogin(null);
};

el.btnSignout?.addEventListener('click', handleSignOut);
el.btnSignoutDenied?.addEventListener('click', handleSignOut);
el.btnRefresh?.addEventListener('click', loadAdminData);

el.btnAddInvite?.addEventListener('click', async () => {
  try {
    const email = el.inpInviteEmail?.value || '';
    const emailLower = email.trim().toLowerCase();
    const note = el.inpInviteNote?.value || '';
    await adminAddInvite({ email: emailLower, note });
    const matches = allUsers.filter(
      (u) => (u.email || '').trim().toLowerCase() === emailLower && u.status !== 'approved'
    );
    let upgradedCount = 0;
    for (const m of matches) {
      await adminSetUserAccess({
        uid: m.uid,
        existingRecord: m,
        status: 'approved',
        note: note || 'Duyệt qua Whitelist Gmail',
      });
      upgradedCount++;
    }
    if (el.inpInviteEmail) el.inpInviteEmail.value = '';
    if (el.inpInviteNote) el.inpInviteNote.value = '';
    showBanner(
      upgradedCount > 0
        ? `Đã duyệt trước & mở khóa ngay cho ${emailLower} ✓`
        : `Đã duyệt trước Gmail ${emailLower} ✓`,
      'ok'
    );
    await loadAdminData();
  } catch (err) {
    showBanner(err.message || 'Không thêm được Gmail.', 'danger');
  }
});

el.filterBar?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  filterMode = btn.getAttribute('data-filter') || 'all';
  renderUsers();
});

el.inpSearch?.addEventListener('input', renderUsers);

(async () => {
  if (el.inappWarn) el.inappWarn.hidden = !isInAppBrowser();
  const res = await restoreGoogleSession();
  const acc = res?.account || loadAccount();
  if (res?.error) {
    showDeniedOrLogin(acc, res.error);
    return;
  }
  if (acc && acc.provider === 'google' && isAdminEmail(acc.email)) {
    enterAdminMode(acc);
  } else {
    showDeniedOrLogin(acc);
  }
})();
