// -------------------------
// app.js
// -------------------------

const API_BASE_URL = 'http://localhost:5000/api';
let currentUser = null;
let authToken = localStorage.getItem('token');

// DOM Elements
const authModal = document.getElementById('authModal');
const createPostModal = document.getElementById('createPostModal');
const postsContainer = document.getElementById('postsContainer');
const submitPostBtn = document.getElementById('submitPostBtn');
const modalPostBtn = document.getElementById('modalPostBtn');
const logoutBtn = document.getElementById('logoutBtn');
const profileLink = document.getElementById('profileLink');

// -------------------------
// Helper function: API Request
// -------------------------
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;

    const headers = {
        'Content-Type': 'application/json',
        ...(authToken && { Authorization: `Bearer ${authToken}` }),
        ...options.headers
    };

    const response = await fetch(url, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.message || 'API request failed');

    return data;
}

// -------------------------
// Initialize App
// -------------------------
async function init() {
    if (authToken) {
        try {
            await loadCurrentUser();
            await loadPosts();
            await loadSidebarData();
            updateUI();
        } catch {
            logout();
        }
    } else {
        showAuthModal();
    }

    setupEventListeners();
}

// -------------------------
// Auth Functions
// -------------------------
async function loadCurrentUser() {
    try {
        const data = await apiRequest('/auth/me');
        currentUser = data.user;
        updateUserUI();
    } catch (err) {
        console.error('Failed to load user:', err);
        logout();
    }
}

async function login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    if (!username || !password) return showError('loginError', 'Enter username & password');

    try {
        const data = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });

        authToken = data.token;
        localStorage.setItem('token', authToken);
        currentUser = data.user;

        authModal.classList.remove('active');
        await loadPosts();
        await loadSidebarData();
        updateUI();

    } catch (err) {
        showError('loginError', err.message || 'Login failed');
    }
}

async function register() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const confirmPassword = document.getElementById('regConfirmPassword').value.trim();
    const acceptTerms = document.getElementById('acceptTerms').checked;

    if (!username || !email || !password || !confirmPassword) return showError('registerError', 'Fill all fields');
    if (password !== confirmPassword) return showError('registerError', 'Passwords do not match');
    if (!acceptTerms) return showError('registerError', 'Accept terms');

    try {
        await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ username, email, password, name: username })
        });

        showError('registerError', 'Account created! Please login.', 'success');

        // Switch to login tab
        document.querySelectorAll('.auth-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector('[data-tab="login"]').classList.add('active');
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
        document.getElementById('loginForm').classList.add('active');

    } catch (err) {
        showError('registerError', err.message || 'Registration failed');
    }
}

function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    updateUI();
    showAuthModal();
    location.reload();
}

// -------------------------
// Posts
// -------------------------
async function loadPosts() {
    try {
        const data = await apiRequest('/posts');
        renderPosts(data.posts);
    } catch (err) {
        console.error('Failed to load posts:', err);
        postsContainer.innerHTML = `<div class="error-message"><p>Failed to load posts</p></div>`;
    }
}

function renderPosts(posts) {
    postsContainer.innerHTML = '';

    if (!posts || posts.length === 0) {
        postsContainer.innerHTML = `<div class="no-posts"><h3>No posts yet</h3></div>`;
        return;
    }

    posts.forEach(post => {
        const postEl = createPostElement(post);
        postsContainer.appendChild(postEl);
    });
}

function createPostElement(post) {
    const container = document.createElement('div');
    container.classList.add('post');
    container.dataset.id = post.id;

    const user = post.user || {};
    const isLiked = post.likes.includes(currentUser?.id);

    container.innerHTML = `
        <div class="post-header">
            <img src="${user.profileImage}" alt="${user.name}" class="user-avatar-img">
            <div class="post-user-info">
                <h4>${user.name}</h4>
                <span>@${user.username}</span>
            </div>
        </div>
        <div class="post-content">
            <p>${post.content}</p>
            ${post.image ? `<img src="${post.image}" alt="Post image">` : ''}
        </div>
        <div class="post-actions">
            <button class="like-btn ${isLiked ? 'liked' : ''}" onclick="likePost(${post.id}, this)">
                ❤️ <span class="like-count">${post.likes.length}</span>
            </button>
            <button class="comment-btn" onclick="toggleComments(${post.id})">
                💬 <span class="comment-count">${post.comments.length}</span>
            </button>
        </div>
        <div class="comments-section" style="display:none;">
            <div class="add-comment">
                <input type="text" placeholder="Write a comment..." onkeypress="if(event.key==='Enter') addComment(${post.id}, this)">
                <button onclick="addComment(${post.id}, this.previousElementSibling)">Send</button>
            </div>
        </div>
    `;

    return container;
}

async function createPost(content) {
    if (!content.trim()) return alert('Enter content');

    try {
        const data = await apiRequest('/posts', {
            method: 'POST',
            body: JSON.stringify({ content: content.trim() })
        });

        const postEl = createPostElement(data.post);
        postsContainer.prepend(postEl);
        showNotification('Post created!', 'success');

    } catch (err) {
        console.error('Failed to create post:', err);
        showNotification('Failed to create post', 'error');
    }
}

async function createPostFromCard() {
    const content = document.getElementById('postContent').value;
    await createPost(content);
    document.getElementById('postContent').value = '';
}

async function createPostFromModal() {
    const content = document.getElementById('modalPostContent').value;
    await createPost(content);
    document.getElementById('modalPostContent').value = '';
    createPostModal.classList.remove('active');
}

// -------------------------
// Likes and Comments
// -------------------------
async function likePost(postId, btn) {
    try {
        const data = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
        btn.classList.toggle('liked', data.liked);
        btn.querySelector('.like-count').textContent = data.likes;
    } catch (err) {
        console.error(err);
    }
}

async function addComment(postId, input) {
    const content = input.value.trim();
    if (!content) return;

    try {
        const data = await apiRequest(`/comments/post/${postId}`, {
            method: 'POST',
            body: JSON.stringify({ content })
        });

        const commentSection = document.querySelector(`.post[data-id="${postId}"] .comments-section`);
        const commentEl = document.createElement('div');
        commentEl.classList.add('comment');
        commentEl.innerHTML = `<p><strong>${data.comment.user.name}:</strong> ${data.comment.content}</p>`;
        commentSection.insertBefore(commentEl, commentSection.querySelector('.add-comment'));

        input.value = '';

        // Update count
        const countSpan = document.querySelector(`.post[data-id="${postId}"] .comment-count`);
        countSpan.textContent = parseInt(countSpan.textContent) + 1;

    } catch (err) {
        console.error(err);
    }
}

async function toggleComments(postId) {
    const commentsSection = document.querySelector(`.post[data-id="${postId}"] .comments-section`);
    if (commentsSection.style.display === 'none') {
        try {
            const data = await apiRequest(`/comments/post/${postId}`);
            const commentsHtml = data.comments.map(c => `<p><strong>${c.user.name}:</strong> ${c.content}</p>`).join('');
            commentsSection.innerHTML = commentsHtml + commentsSection.innerHTML;
        } catch (err) { console.error(err); }
        commentsSection.style.display = 'block';
    } else {
        commentsSection.style.display = 'none';
    }
}

// -------------------------
// UI Helpers

function showAuthModal() {
    authModal.classList.add('active');
}
// -------------------------
function updateUI() {
    if (currentUser) {
        document.querySelectorAll('.logged-in').forEach(e => e.style.display = '');
        document.querySelectorAll('.logged-out').forEach(e => e.style.display = 'none');
        updateUserUI();
    } else {
        document.querySelectorAll('.logged-in').forEach(e => e.style.display = 'none');
        document.querySelectorAll('.logged-out').forEach(e => e.style.display = '');
    }
}

function updateUserUI() {
    if (!currentUser) return;

    document.getElementById('currentUsername').textContent = currentUser.name;
    document.getElementById('currentUserEmail').textContent = currentUser.email;

    document.querySelectorAll('.user-avatar-img').forEach(img => {
        img.src = currentUser.profileImage;
        img.alt = currentUser.name;
    });
}

// -------------------------
// Sidebar: Suggested Users
// -------------------------
async function loadSidebarData() {
    try {
        const data = await apiRequest('/users/suggested');
        renderSuggestedUsers(data.users);
    } catch (err) { console.error(err); }
}

function renderSuggestedUsers(users) {
    const container = document.getElementById('suggestedUsers');
    if (!container) return;
    container.innerHTML = '';

    users.forEach(user => {
        const div = document.createElement('div');
        div.classList.add('suggested-user');
        div.innerHTML = `
            <img src="${user.profileImage}" alt="${user.name}">
            <div>
                <h4>${user.name}</h4>
                <p>@${user.username}</p>
                <button onclick="followUser(${user.id}, this)">Follow</button>
            </div>
        `;
        container.appendChild(div);
    });
}

// -------------------------
// Notification Helper
// -------------------------
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}


// -------------------------
// Event Listeners
// -------------------------
function setupEventListeners() {
    document.getElementById('loginBtn')?.addEventListener('click', login);
    document.getElementById('registerBtn')?.addEventListener('click', register);
    submitPostBtn?.addEventListener('click', createPostFromCard);
    modalPostBtn?.addEventListener('click', createPostFromModal);
    logoutBtn?.addEventListener('click', logout);

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            authModal.classList.remove('active');
            createPostModal.classList.remove('active');
        });
    });

    profileLink?.addEventListener('click', e => {
        e.preventDefault();
        if (currentUser) window.location.href = `profile.html?username=${currentUser.username}`;
    });
}

// -------------------------
// Notifications & follow (placeholder)
// -------------------------
window.likePost = likePost;
window.addComment = addComment;
window.toggleComments = toggleComments;
window.followUser = (id, btn) => alert(`Follow user ${id} (implement API)`);

// -------------------------
// Initialize app
// -------------------------
init();
