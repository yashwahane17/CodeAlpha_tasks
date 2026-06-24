// js/api.js - API Service Layer

const API_BASE = '/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    if (token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  }

  getHeaders(includeAuth = true) {
    const headers = { 'Content-Type': 'application/json' };
    if (includeAuth && this.token) headers['Authorization'] = `Bearer ${this.token}`;
    return headers;
  }

  async request(method, path, body = null, auth = true) {
    try {
      const opts = {
        method,
        headers: this.getHeaders(auth),
      };
      if (body) opts.body = JSON.stringify(body);

      const res = await fetch(`${API_BASE}${path}`, opts);
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          // Token expired — log out
          this.setToken(null);
          if (window.App) window.App.logout();
        }
        throw new Error(data.error || 'Something went wrong');
      }
      return data;
    } catch (err) {
      throw err;
    }
  }

  // Auth
  register(data) { return this.request('POST', '/auth/register', data, false); }
  login(data) { return this.request('POST', '/auth/login', data, false); }

  // Posts
  getFeed(page = 1) { return this.request('GET', `/posts/feed?page=${page}`); }
  getExplore(page = 1) { return this.request('GET', `/posts/explore?page=${page}`); }
  getUserPosts(userId, page = 1) { return this.request('GET', `/posts/user/${userId}?page=${page}`); }
  createPost(data) { return this.request('POST', '/posts', data); }
  deletePost(id) { return this.request('DELETE', `/posts/${id}`); }
  toggleLike(postId) { return this.request('POST', `/posts/${postId}/like`); }

  // Comments
  getComments(postId) { return this.request('GET', `/comments/${postId}`); }
  addComment(postId, content) { return this.request('POST', `/comments/${postId}`, { content }); }
  deleteComment(id) { return this.request('DELETE', `/comments/${id}`); }

  // Users
  getUserProfile(username) { return this.request('GET', `/users/${username}`); }
  updateProfile(data) { return this.request('PUT', '/users/me/profile', data); }
  toggleFollow(userId) { return this.request('POST', `/users/${userId}/follow`); }
  searchUsers(q) { return this.request('GET', `/users/search?q=${encodeURIComponent(q)}`); }
  getFollowers(userId) { return this.request('GET', `/users/${userId}/followers`); }
  getFollowing(userId) { return this.request('GET', `/users/${userId}/following`); }
}

window.api = new ApiService();
