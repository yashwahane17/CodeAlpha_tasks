// js/app.js - Main Application Logic

class App {
  constructor() {
    this.currentUser = null;
    this.currentPage = 'feed';
    this.feedPage = 1;
    this.explorePage = 1;
    this.profileUserId = null;
    this.profilePostPage = 1;
    this.openCommentPostId = null;
    this.init();
  }

  init() {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (token && storedUser) {
      try {
        this.currentUser = JSON.parse(storedUser);
        api.setToken(token);
        this.showApp();
      } catch { this.showAuth(); }
    } else {
      this.showAuth();
    }
  }

  // ===== AUTH =====
  showAuth() {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app-screen').style.display = 'none';
    this.bindAuthEvents();
  }

  showApp() {
    document.getElementById('auth-screen').style.display = 'none';
    document.getElementById('app-screen').style.display = 'block';
    this.updateSidebarUser();
    this.bindAppEvents();
    this.navigateTo('feed');
  }

  bindAuthEvents() {
    // Tab switching
    document.querySelectorAll('.auth-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.dataset.tab;
        document.querySelectorAll('.auth-form').forEach(f => f.classList.add('hidden'));
        document.getElementById(`${target}-form`).classList.remove('hidden');
      });
    });

    // Login
    document.getElementById('login-btn').addEventListener('click', () => this.handleLogin());
    document.getElementById('login-password').addEventListener('keydown', e => { if (e.key === 'Enter') this.handleLogin(); });

    // Register
    document.getElementById('register-btn').addEventListener('click', () => this.handleRegister());
    document.getElementById('register-password').addEventListener('keydown', e => { if (e.key === 'Enter') this.handleRegister(); });
  }

  async handleLogin() {
    const username = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');

    if (!username || !password) { errEl.textContent = 'Please fill all fields'; errEl.classList.remove('hidden'); return; }
    errEl.classList.add('hidden');

    const btn = document.getElementById('login-btn');
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const res = await api.login({ username, password });
      api.setToken(res.token);
      this.currentUser = res.user;
      localStorage.setItem('user', JSON.stringify(res.user));
      this.showApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.textContent = 'Sign in';
      btn.disabled = false;
    }
  }

  async handleRegister() {
    const full_name = document.getElementById('register-name').value.trim();
    const username = document.getElementById('register-username').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const errEl = document.getElementById('register-error');

    if (!full_name || !username || !email || !password) {
      errEl.textContent = 'Please fill all fields'; errEl.classList.remove('hidden'); return;
    }
    errEl.classList.add('hidden');

    const btn = document.getElementById('register-btn');
    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
      const res = await api.register({ full_name, username, email, password });
      api.setToken(res.token);
      this.currentUser = res.user;
      localStorage.setItem('user', JSON.stringify(res.user));
      this.showApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.textContent = 'Create account';
      btn.disabled = false;
    }
  }

  logout() {
    api.setToken(null);
    localStorage.removeItem('user');
    this.currentUser = null;
    this.showAuth();
  }

  // ===== NAVIGATION =====
  bindAppEvents() {
    // Sidebar nav
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.addEventListener('click', () => this.navigateTo(item.dataset.page));
    });

    // Mobile nav
    document.querySelectorAll('.mobile-nav-item[data-page]').forEach(item => {
      item.addEventListener('click', () => this.navigateTo(item.dataset.page));
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => this.logout());
    document.getElementById('sidebar-user').addEventListener('click', () => this.navigateTo('profile'));

    // Compose post
    const composeInput = document.getElementById('compose-content');
    const charCount = document.getElementById('char-count');
    composeInput.addEventListener('input', () => {
      const len = composeInput.value.length;
      charCount.textContent = `${len}/500`;
      charCount.className = 'char-count' + (len > 450 ? ' warning' : '') + (len > 500 ? ' over' : '');
    });
    document.getElementById('post-btn').addEventListener('click', () => this.createPost());

    // Search
    const searchInput = document.getElementById('search-input');
    searchInput.addEventListener('input', debounce(() => this.searchUsers(searchInput.value), 400));

    // Load more buttons
    document.getElementById('load-more-feed').addEventListener('click', () => this.loadMoreFeed());
    document.getElementById('load-more-explore').addEventListener('click', () => this.loadMoreExplore());
    document.getElementById('load-more-profile').addEventListener('click', () => this.loadMoreProfilePosts());

    // Edit profile
    document.getElementById('edit-profile-btn').addEventListener('click', () => this.openEditProfile());
    document.getElementById('save-profile-btn').addEventListener('click', () => this.saveProfile());

    // Modal close
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') this.closeModal();
    });
    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
  }

  navigateTo(page, data = null) {
    this.currentPage = page;

    // Update nav active states
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });
    document.querySelectorAll('.mobile-nav-item[data-page]').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });

    // Show/hide pages
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`${page}-page`).classList.add('active');

    // Load page content
    switch (page) {
      case 'feed':
        this.feedPage = 1;
        this.loadFeed();
        break;
      case 'explore':
        this.explorePage = 1;
        this.loadExplore();
        break;
      case 'profile':
        this.profileUserId = data?.userId || this.currentUser.id;
        this.profilePostPage = 1;
        this.loadProfile(data?.username || this.currentUser.username);
        break;
    }
  }

  updateSidebarUser() {
    if (!this.currentUser) return;
    const el = document.getElementById('sidebar-user');
    el.querySelector('.name').textContent = this.currentUser.full_name;
    el.querySelector('.handle').textContent = `@${this.currentUser.username}`;
    const avatarEl = el.querySelector('.sidebar-avatar');
    avatarEl.innerHTML = renderAvatar(this.currentUser, 'avatar-sm').replace('class="avatar', 'class="avatar');
  }

  // ===== POSTS =====
  async loadFeed() {
    showLoading('feed-posts');
    try {
      const data = await api.getFeed(1);
      this.feedPage = 1;
      const container = document.getElementById('feed-posts');
      if (data.posts.length === 0) {
        showEmpty('feed-posts', '🌱', 'Your feed is empty', 'Follow people to see their posts here.');
        document.getElementById('load-more-feed').classList.add('hidden');
      } else {
        container.innerHTML = data.posts.map(p => this.renderPost(p)).join('');
        this.bindPostEvents(container);
        document.getElementById('load-more-feed').classList.toggle('hidden', data.posts.length < 10);
      }
    } catch (err) {
      showEmpty('feed-posts', '⚠️', 'Failed to load feed', err.message);
    }
  }

  async loadMoreFeed() {
    this.feedPage++;
    const btn = document.getElementById('load-more-feed');
    btn.textContent = 'Loading...';
    btn.disabled = true;
    try {
      const data = await api.getFeed(this.feedPage);
      if (data.posts.length === 0) {
        btn.classList.add('hidden');
      } else {
        const container = document.getElementById('feed-posts');
        const fragment = document.createElement('div');
        fragment.innerHTML = data.posts.map(p => this.renderPost(p)).join('');
        while (fragment.firstChild) container.appendChild(fragment.firstChild);
        this.bindPostEvents(container);
        if (data.posts.length < 10) btn.classList.add('hidden');
      }
    } catch (err) { showToast(err.message, 'error'); }
    finally { btn.textContent = 'Load more'; btn.disabled = false; }
  }

  async loadExplore() {
    showLoading('explore-posts');
    try {
      const data = await api.getExplore(1);
      this.explorePage = 1;
      const container = document.getElementById('explore-posts');
      if (data.posts.length === 0) {
        showEmpty('explore-posts', '🔭', 'Nothing here yet', 'Be the first to post something!');
        document.getElementById('load-more-explore').classList.add('hidden');
      } else {
        container.innerHTML = data.posts.map(p => this.renderPost(p)).join('');
        this.bindPostEvents(container);
        document.getElementById('load-more-explore').classList.toggle('hidden', data.posts.length < 10);
      }
    } catch (err) {
      showEmpty('explore-posts', '⚠️', 'Failed to load', err.message);
    }
  }

  async loadMoreExplore() {
    this.explorePage++;
    const btn = document.getElementById('load-more-explore');
    btn.textContent = 'Loading...'; btn.disabled = true;
    try {
      const data = await api.getExplore(this.explorePage);
      if (data.posts.length === 0) { btn.classList.add('hidden'); return; }
      const container = document.getElementById('explore-posts');
      const fragment = document.createElement('div');
      fragment.innerHTML = data.posts.map(p => this.renderPost(p)).join('');
      while (fragment.firstChild) container.appendChild(fragment.firstChild);
      this.bindPostEvents(container);
      if (data.posts.length < 10) btn.classList.add('hidden');
    } catch (err) { showToast(err.message, 'error'); }
    finally { btn.textContent = 'Load more'; btn.disabled = false; }
  }

  renderPost(post) {
    const isOwn = this.currentUser && post.user_id === this.currentUser.id;
    return `
      <div class="post-card" data-post-id="${post.id}">
        <div class="post-header">
          ${renderAvatar(post, '')}
          <div class="post-user-info">
            <div class="name" data-username="${escapeHtml(post.username)}">${escapeHtml(post.full_name)}</div>
            <div class="handle">@${escapeHtml(post.username)}</div>
          </div>
          <div class="post-time">${timeAgo(post.created_at)}</div>
        </div>
        <div class="post-content">${escapeHtml(post.content)}</div>
        ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" class="post-image" alt="Post image" onerror="this.style.display='none'">` : ''}
        <div class="post-actions">
          <button class="action-btn like-btn ${post.is_liked ? 'liked' : ''}" data-post-id="${post.id}">
            <span class="action-icon">${post.is_liked ? '❤️' : '🤍'}</span>
            <span class="like-count">${formatCount(post.likes_count)}</span>
          </button>
          <button class="action-btn comment-btn" data-post-id="${post.id}">
            <span class="action-icon">💬</span>
            <span class="comment-count">${formatCount(post.comments_count)}</span>
          </button>
          ${isOwn ? `<button class="action-btn delete-btn" data-post-id="${post.id}"><span class="action-icon">🗑️</span></button>` : ''}
        </div>
        <div class="comments-section hidden" id="comments-${post.id}"></div>
      </div>`;
  }

  bindPostEvents(container) {
    // Like buttons
    container.querySelectorAll('.like-btn').forEach(btn => {
      btn.addEventListener('click', () => this.toggleLike(btn));
    });
    // Comment buttons
    container.querySelectorAll('.comment-btn').forEach(btn => {
      btn.addEventListener('click', () => this.toggleComments(btn.dataset.postId));
    });
    // Delete buttons
    container.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => this.deletePost(btn.dataset.postId));
    });
    // Username clicks → profile
    container.querySelectorAll('.name[data-username]').forEach(el => {
      el.addEventListener('click', () => {
        this.navigateTo('profile', { username: el.dataset.username });
      });
    });
  }

  async createPost() {
    const input = document.getElementById('compose-content');
    const content = input.value.trim();
    if (!content) { showToast('Write something first!', 'error'); return; }
    if (content.length > 500) { showToast('Post too long (max 500 chars)', 'error'); return; }

    const btn = document.getElementById('post-btn');
    btn.textContent = 'Posting...'; btn.disabled = true;

    try {
      const res = await api.createPost({ content });
      input.value = '';
      document.getElementById('char-count').textContent = '0/500';
      showToast('Posted!');
      // Prepend to feed
      const container = document.getElementById('feed-posts');
      if (container.querySelector('.empty-state')) {
        container.innerHTML = '';
      }
      const div = document.createElement('div');
      div.innerHTML = this.renderPost(res.post);
      this.bindPostEvents(div);
      container.insertBefore(div.firstChild, container.firstChild);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.textContent = 'Post'; btn.disabled = false;
    }
  }

  async toggleLike(btn) {
    const postId = btn.dataset.postId;
    try {
      const res = await api.toggleLike(postId);
      btn.classList.toggle('liked', res.liked);
      btn.querySelector('.action-icon').textContent = res.liked ? '❤️' : '🤍';
      btn.querySelector('.like-count').textContent = formatCount(res.likes_count);
    } catch (err) { showToast(err.message, 'error'); }
  }

  async deletePost(postId) {
    if (!confirm('Delete this post?')) return;
    try {
      await api.deletePost(postId);
      const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
      if (card) card.remove();
      showToast('Post deleted');
    } catch (err) { showToast(err.message, 'error'); }
  }

  // ===== COMMENTS =====
  async toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (!section) return;

    if (!section.classList.contains('hidden')) {
      section.classList.add('hidden');
      section.innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    section.innerHTML = `<div class="loading-spinner"><div class="spinner"></div></div>`;

    try {
      const comments = await api.getComments(postId);
      this.renderComments(section, postId, comments);
    } catch (err) {
      section.innerHTML = `<p class="text-muted" style="padding:16px 0">${escapeHtml(err.message)}</p>`;
    }
  }

  renderComments(section, postId, comments) {
    section.innerHTML = `
      <div class="comment-form">
        ${renderAvatar(this.currentUser, 'avatar-sm')}
        <input class="comment-input" id="comment-input-${postId}" placeholder="Add a comment…" maxlength="300">
        <button class="btn btn-primary btn-sm" id="submit-comment-${postId}">Reply</button>
      </div>
      <div id="comment-list-${postId}">
        ${comments.length === 0 ? '<p class="text-muted" style="padding:8px 0">No comments yet. Be first!</p>' : comments.map(c => this.renderComment(c)).join('')}
      </div>`;

    document.getElementById(`submit-comment-${postId}`).addEventListener('click', () => this.addComment(postId));
    document.getElementById(`comment-input-${postId}`).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.addComment(postId);
    });
  }

  renderComment(c) {
    const isOwn = this.currentUser && c.user_id === this.currentUser.id;
    return `
      <div class="comment-item" data-comment-id="${c.id}">
        ${renderAvatar(c, 'avatar-sm')}
        <div class="comment-body">
          <span class="comment-author" data-username="${escapeHtml(c.username)}">${escapeHtml(c.full_name)}</span>
          <div class="comment-text">${escapeHtml(c.content)}</div>
          <div class="comment-time">${timeAgo(c.created_at)}</div>
        </div>
        ${isOwn ? `<button class="action-btn delete-btn btn-sm" data-comment-id="${c.id}" style="font-size:13px">🗑️</button>` : ''}
      </div>`;
  }

  async addComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const content = input.value.trim();
    if (!content) return;

    try {
      const res = await api.addComment(postId, content);
      input.value = '';
      const list = document.getElementById(`comment-list-${postId}`);
      if (list.querySelector('p')) list.innerHTML = '';
      const div = document.createElement('div');
      div.innerHTML = this.renderComment(res.comment);
      list.appendChild(div.firstChild);
      // Update comment count
      const countEl = document.querySelector(`.post-card[data-post-id="${postId}"] .comment-count`);
      if (countEl) {
        const current = parseInt(countEl.textContent.replace(/[KM]/, '')) || 0;
        countEl.textContent = formatCount(current + 1);
      }
    } catch (err) { showToast(err.message, 'error'); }
  }

  // ===== PROFILE =====
  async loadProfile(username) {
    showLoading('profile-content');
    try {
      const user = await api.getUserProfile(username);
      this.profileUserId = user.id;
      const isOwnProfile = user.id === this.currentUser.id;

      document.getElementById('profile-content').innerHTML = `
        <div class="profile-header-card">
          <div class="profile-top">
            ${renderAvatar(user, 'avatar-lg')}
            <div style="margin-left:auto">
              ${isOwnProfile
                ? `<button class="btn btn-secondary btn-sm" id="edit-profile-btn">Edit profile</button>`
                : `<button class="btn btn-follow ${user.is_following ? 'following' : ''}" id="follow-btn" data-user-id="${user.id}">
                    ${user.is_following ? 'Following' : 'Follow'}
                   </button>`
              }
            </div>
          </div>
          <div class="profile-name">${escapeHtml(user.full_name)}</div>
          <div class="profile-handle">@${escapeHtml(user.username)}</div>
          ${user.bio ? `<div class="profile-bio">${escapeHtml(user.bio)}</div>` : ''}
          <div class="profile-stats">
            <div class="stat-item">
              <div class="stat-number">${formatCount(user.posts_count)}</div>
              <div class="stat-label">Posts</div>
            </div>
            <div class="stat-item" id="followers-stat" data-user-id="${user.id}">
              <div class="stat-number">${formatCount(user.followers_count)}</div>
              <div class="stat-label">Followers</div>
            </div>
            <div class="stat-item" id="following-stat" data-user-id="${user.id}">
              <div class="stat-number">${formatCount(user.following_count)}</div>
              <div class="stat-label">Following</div>
            </div>
          </div>
        </div>
        <div id="profile-posts"></div>
        <div class="flex items-center" style="justify-content:center;padding:16px">
          <button class="btn btn-secondary btn-sm hidden" id="load-more-profile">Load more posts</button>
        </div>`;

      // Bind follow button
      const followBtn = document.getElementById('follow-btn');
      if (followBtn) {
        followBtn.addEventListener('click', () => this.toggleFollow(followBtn));
      }

      // Edit profile button
      const editBtn = document.getElementById('edit-profile-btn');
      if (editBtn) {
        editBtn.addEventListener('click', () => this.openEditProfile());
      }

      // Followers/following modals
      document.getElementById('followers-stat')?.addEventListener('click', () => this.showFollowModal('followers', user.id));
      document.getElementById('following-stat')?.addEventListener('click', () => this.showFollowModal('following', user.id));

      // Load posts
      document.getElementById('load-more-profile').addEventListener('click', () => this.loadMoreProfilePosts());
      this.profilePostPage = 1;
      await this.loadProfilePosts(user.id, false);

    } catch (err) {
      document.getElementById('profile-content').innerHTML = `
        <div class="empty-state"><div class="empty-icon">⚠️</div><h4>${escapeHtml(err.message)}</h4></div>`;
    }
  }

  async loadProfilePosts(userId, append = false) {
    if (!append) showLoading('profile-posts');
    try {
      const data = await api.getUserPosts(userId || this.profileUserId, this.profilePostPage);
      const container = document.getElementById('profile-posts');
      if (!container) return;

      if (data.posts.length === 0 && !append) {
        showEmpty('profile-posts', '📝', 'No posts yet');
        document.getElementById('load-more-profile').classList.add('hidden');
      } else {
        if (!append) container.innerHTML = '';
        const fragment = document.createElement('div');
        fragment.innerHTML = data.posts.map(p => this.renderPost(p)).join('');
        while (fragment.firstChild) container.appendChild(fragment.firstChild);
        this.bindPostEvents(container);
        document.getElementById('load-more-profile').classList.toggle('hidden', data.posts.length < 10);
      }
    } catch (err) { showToast(err.message, 'error'); }
  }

  async loadMoreProfilePosts() {
    this.profilePostPage++;
    const btn = document.getElementById('load-more-profile');
    btn.textContent = 'Loading...'; btn.disabled = true;
    await this.loadProfilePosts(this.profileUserId, true);
    btn.textContent = 'Load more posts'; btn.disabled = false;
  }

  async toggleFollow(btn) {
    const userId = btn.dataset.userId;
    try {
      const res = await api.toggleFollow(userId);
      btn.textContent = res.followed ? 'Following' : 'Follow';
      btn.classList.toggle('following', res.followed);
      showToast(res.message);
    } catch (err) { showToast(err.message, 'error'); }
  }

  openEditProfile() {
    const content = document.getElementById('modal-content');
    content.innerHTML = `
      <div class="modal-header">
        <h3>Edit Profile</h3>
        <button class="modal-close" id="modal-close">✕</button>
      </div>
      <div class="form-group">
        <label>Display Name</label>
        <input type="text" id="edit-name" value="${escapeHtml(this.currentUser.full_name)}" maxlength="60">
      </div>
      <div class="form-group">
        <label>Bio</label>
        <textarea id="edit-bio" rows="3" maxlength="200" placeholder="Tell people about yourself...">${escapeHtml(this.currentUser.bio || '')}</textarea>
      </div>
      <div id="edit-error" class="error-msg hidden"></div>
      <button class="btn btn-primary" id="save-profile-btn">Save changes</button>`;

    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
    document.getElementById('save-profile-btn').addEventListener('click', () => this.saveProfile());
    this.openModal();
  }

  async saveProfile() {
    const full_name = document.getElementById('edit-name')?.value.trim();
    const bio = document.getElementById('edit-bio')?.value.trim();
    const errEl = document.getElementById('edit-error');

    if (!full_name) { errEl.textContent = 'Name cannot be empty'; errEl.classList.remove('hidden'); return; }
    errEl.classList.add('hidden');

    const btn = document.getElementById('save-profile-btn');
    btn.textContent = 'Saving...'; btn.disabled = true;

    try {
      const res = await api.updateProfile({ full_name, bio });
      this.currentUser = { ...this.currentUser, ...res.user };
      localStorage.setItem('user', JSON.stringify(this.currentUser));
      this.updateSidebarUser();
      this.closeModal();
      showToast('Profile updated!');
      if (this.currentPage === 'profile') {
        this.loadProfile(this.currentUser.username);
      }
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.textContent = 'Save changes'; btn.disabled = false;
    }
  }

  async showFollowModal(type, userId) {
    const content = document.getElementById('modal-content');
    content.innerHTML = `
      <div class="modal-header">
        <h3>${type === 'followers' ? 'Followers' : 'Following'}</h3>
        <button class="modal-close" id="modal-close">✕</button>
      </div>
      <div id="follow-list"><div class="loading-spinner"><div class="spinner"></div></div></div>`;

    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());
    this.openModal();

    try {
      const users = type === 'followers'
        ? await api.getFollowers(userId)
        : await api.getFollowing(userId);

      const listEl = document.getElementById('follow-list');
      if (users.length === 0) {
        listEl.innerHTML = `<div class="empty-state"><div class="empty-icon">${type === 'followers' ? '👥' : '🫂'}</div><h4>No ${type} yet</h4></div>`;
      } else {
        listEl.innerHTML = users.map(u => `
          <div class="user-suggestion" data-username="${escapeHtml(u.username)}">
            ${renderAvatar(u, '')}
            <div style="flex:1">
              <div class="suggestion-name">${escapeHtml(u.full_name)}</div>
              <div class="suggestion-handle">@${escapeHtml(u.username)}</div>
            </div>
            ${u.id !== this.currentUser.id ? `
              <button class="btn-follow ${u.is_following ? 'following' : ''} btn btn-sm" data-user-id="${u.id}">
                ${u.is_following ? 'Following' : 'Follow'}
              </button>` : ''}
          </div>`).join('');

        listEl.querySelectorAll('.user-suggestion').forEach(el => {
          el.addEventListener('click', (e) => {
            if (e.target.closest('.btn-follow')) return;
            this.closeModal();
            this.navigateTo('profile', { username: el.dataset.username });
          });
        });

        listEl.querySelectorAll('.btn-follow').forEach(btn => {
          btn.addEventListener('click', () => this.toggleFollow(btn));
        });
      }
    } catch (err) {
      document.getElementById('follow-list').innerHTML = `<p class="text-muted">${escapeHtml(err.message)}</p>`;
    }
  }

  // ===== SEARCH =====
  async searchUsers(query) {
    const container = document.getElementById('search-results');
    if (!query.trim()) {
      container.innerHTML = '';
      return;
    }

    try {
      const users = await api.searchUsers(query);
      if (users.length === 0) {
        container.innerHTML = `<p class="text-muted" style="padding:8px 0">No users found</p>`;
      } else {
        container.innerHTML = users.map(u => `
          <div class="user-suggestion" data-username="${escapeHtml(u.username)}">
            ${renderAvatar(u, 'avatar-sm')}
            <div style="flex:1">
              <div class="suggestion-name">${escapeHtml(u.full_name)}</div>
              <div class="suggestion-handle">@${escapeHtml(u.username)}</div>
            </div>
            <button class="btn-follow ${u.is_following ? 'following' : ''} btn btn-sm" data-user-id="${u.id}">
              ${u.is_following ? 'Following' : 'Follow'}
            </button>
          </div>`).join('');

        container.querySelectorAll('.user-suggestion').forEach(el => {
          el.addEventListener('click', (e) => {
            if (e.target.closest('.btn-follow')) return;
            this.navigateTo('profile', { username: el.dataset.username });
          });
        });

        container.querySelectorAll('.btn-follow').forEach(btn => {
          btn.addEventListener('click', () => this.toggleFollow(btn));
        });
      }
    } catch (err) {
      container.innerHTML = `<p class="text-muted">${escapeHtml(err.message)}</p>`;
    }
  }

  // ===== MODAL =====
  openModal() {
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    document.getElementById('modal-content').innerHTML = '';
  }
}

window.App = new App();
