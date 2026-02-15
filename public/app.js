const API_BASE = '/api/users';

const elements = {
  addUserBtn: document.getElementById('add-user-btn'),
  userFormContainer: document.getElementById('user-form-container'),
  formTitle: document.getElementById('form-title'),
  userForm: document.getElementById('user-form'),
  userId: document.getElementById('user-id'),
  nameInput: document.getElementById('name'),
  emailInput: document.getElementById('email'),
  cancelForm: document.getElementById('cancel-form'),
  usersLoading: document.getElementById('users-loading'),
  usersTable: document.getElementById('users-table'),
  usersTbody: document.getElementById('users-tbody'),
  emptyState: document.getElementById('empty-state'),
  message: document.getElementById('message'),
  viewModal: document.getElementById('view-modal'),
  viewDetails: document.getElementById('view-details'),
  closeViewModal: document.getElementById('close-view-modal'),
  deleteModal: document.getElementById('delete-modal'),
  deleteConfirmText: document.getElementById('delete-confirm-text'),
  confirmDelete: document.getElementById('confirm-delete'),
  cancelDelete: document.getElementById('cancel-delete'),
};

let userToDelete = null;

function showMessage(text, isError = false) {
  elements.message.textContent = text;
  elements.message.className = 'message ' + (isError ? 'error' : 'success');
  elements.message.classList.remove('hidden');
  setTimeout(() => {
    elements.message.classList.add('hidden');
  }, 3000);
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString();
}

async function fetchUsers() {
  const res = await fetch(API_BASE);
  if (!res.ok) throw new Error('Failed to load users');
  return res.json();
}

async function fetchUser(id) {
  const res = await fetch(`${API_BASE}/${id}`);
  if (!res.ok) throw new Error('Failed to load user');
  return res.json();
}

async function createUser(name, email) {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create user');
  return data;
}

async function updateUser(id, name, email) {
  const res = await fetch(`${API_BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to update user');
  return data;
}

async function deleteUser(id) {
  const res = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Failed to delete user');
  }
}

function renderUsers(users) {
  if (users.length === 0) {
    elements.usersTable.classList.add('hidden');
    elements.emptyState.classList.remove('hidden');
    return;
  }
  elements.emptyState.classList.add('hidden');
  elements.usersTable.classList.remove('hidden');
  elements.usersTbody.innerHTML = users
    .map(
      (u) => `
    <tr>
      <td>${u.id}</td>
      <td>${escapeHtml(u.name)}</td>
      <td>${escapeHtml(u.email)}</td>
      <td>${formatDate(u.created_at)}</td>
      <td>
        <button class="btn btn-sm btn-secondary view-btn" data-id="${u.id}">View</button>
        <button class="btn btn-sm btn-primary edit-btn" data-id="${u.id}">Edit</button>
        <button class="btn btn-sm btn-danger delete-btn" data-id="${u.id}">Delete</button>
      </td>
    </tr>
  `
    )
    .join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function showForm(mode = 'add', user = null) {
  elements.formTitle.textContent = mode === 'add' ? 'Add User' : 'Edit User';
  elements.userId.value = user ? user.id : '';
  elements.nameInput.value = user ? user.name : '';
  elements.emailInput.value = user ? user.email : '';
  elements.userFormContainer.classList.remove('hidden');
}

function hideForm() {
  elements.userFormContainer.classList.add('hidden');
  elements.userForm.reset();
  elements.userId.value = '';
}

function showViewModal(user) {
  elements.viewDetails.innerHTML = `
    <dt>ID</dt>
    <dd>${user.id}</dd>
    <dt>Name</dt>
    <dd>${escapeHtml(user.name)}</dd>
    <dt>Email</dt>
    <dd>${escapeHtml(user.email)}</dd>
    <dt>Created</dt>
    <dd>${formatDate(user.created_at)}</dd>
  `;
  elements.viewModal.classList.remove('hidden');
}

function hideViewModal() {
  elements.viewModal.classList.add('hidden');
}

function showDeleteModal(user) {
  userToDelete = user;
  elements.deleteConfirmText.textContent = `Are you sure you want to delete "${escapeHtml(user.name)}" (${escapeHtml(user.email)})?`;
  elements.deleteModal.classList.remove('hidden');
}

function hideDeleteModal() {
  userToDelete = null;
  elements.deleteModal.classList.add('hidden');
}

async function loadUsers() {
  elements.usersLoading.classList.remove('hidden');
  elements.usersTable.classList.add('hidden');
  elements.emptyState.classList.add('hidden');
  try {
    const users = await fetchUsers();
    renderUsers(users);
  } catch (err) {
    showMessage(err.message, true);
  } finally {
    elements.usersLoading.classList.add('hidden');
  }
}

elements.addUserBtn.addEventListener('click', () => {
  showForm('add');
});

elements.cancelForm.addEventListener('click', () => {
  hideForm();
});

elements.userForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = elements.nameInput.value.trim();
  const email = elements.emailInput.value.trim();
  if (!name || !email) return;
  try {
    const id = elements.userId.value;
    if (id) {
      await updateUser(id, name, email);
      showMessage('User updated successfully');
    } else {
      await createUser(name, email);
      showMessage('User created successfully');
    }
    hideForm();
    loadUsers();
  } catch (err) {
    showMessage(err.message, true);
  }
});

elements.usersTbody.addEventListener('click', (e) => {
  const id = e.target.dataset?.id;
  if (!id) return;
  if (e.target.classList.contains('view-btn')) {
    fetchUser(id).then(showViewModal).catch((err) => showMessage(err.message, true));
  } else if (e.target.classList.contains('edit-btn')) {
    fetchUser(id)
      .then((user) => showForm('edit', user))
      .catch((err) => showMessage(err.message, true));
  } else if (e.target.classList.contains('delete-btn')) {
    fetchUser(id)
      .then(showDeleteModal)
      .catch((err) => showMessage(err.message, true));
  }
});

elements.closeViewModal.addEventListener('click', hideViewModal);
elements.viewModal.addEventListener('click', (e) => {
  if (e.target === elements.viewModal) hideViewModal();
});

elements.confirmDelete.addEventListener('click', async () => {
  if (!userToDelete) return;
  try {
    await deleteUser(userToDelete.id);
    showMessage('User deleted successfully');
    hideDeleteModal();
    loadUsers();
  } catch (err) {
    showMessage(err.message, true);
  }
});

elements.cancelDelete.addEventListener('click', hideDeleteModal);
elements.deleteModal.addEventListener('click', (e) => {
  if (e.target === elements.deleteModal) hideDeleteModal();
});

loadUsers();
