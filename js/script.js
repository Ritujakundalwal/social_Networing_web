// js/script.js

// Wait until DOM is ready before running any code
document.addEventListener('DOMContentLoaded', () => {

  // --- Grab important DOM elements used throughout the script ---
  const createPostBtn = document.querySelector('#createPostBtn'); // "Post" button
  const postTextArea = document.querySelector('#postText');      // textarea for new post
  const feedContainer = document.querySelector('#feedContainer'); // where posts will be inserted
  const searchForm = document.querySelector('#navSearchForm');   // search form in navbar
  const searchInput = document.querySelector('#navSearchInput'); // search input

  // Fallback: if elements not found, create simple references to avoid errors
  // (Useful if you haven't pasted matching ids in HTML yet)
  if (!feedContainer) console.warn('Warning: #feedContainer not found in DOM.');
  if (!createPostBtn) console.warn('Warning: #createPostBtn not found in DOM.');

  // --- Utility: create a DOM element from HTML string ---
  function htmlToElement(html) {
    const template = document.createElement('template');
    html = html.trim();
    template.innerHTML = html;
    return template.content.firstChild;
  }

  // --- Create a new post element (returns DOM node) ---
  // params: authorName (string), contentText (string), imgSrc (string or null)
  function buildPostElement(id, authorName, contentText, imgSrc = null) {
    // build HTML for a single post card
    const imgHtml = imgSrc ? `<img src="${imgSrc}" class="img-fluid rounded mb-2" alt="Post Image">` : '';
    const postHtml = `
      <div class="card mb-3 post-card" data-post-id="${id}">
        <div class="card-body">
          <h6><img src="img/user1.jpg" class="rounded-circle" width="40"> ${authorName}</h6>
          <p class="post-text">${escapeHtml(contentText)}</p>
          ${imgHtml}

          <div class="post-actions mt-2">
            <button class="btn btn-outline-primary btn-sm btn-like" data-liked="false">Like <span class="like-count">0</span></button>
            <button class="btn btn-outline-secondary btn-sm btn-comment">Comment</button>
            <button class="btn btn-outline-success btn-sm btn-share">Share</button>
          </div>

          <!-- Comment area (hidden by default) -->
          <div class="comment-section mt-2" style="display:none;">
            <div class="existing-comments mb-2"></div>
            <div class="input-group">
              <input type="text" class="form-control comment-input" placeholder="Write a comment...">
              <button class="btn btn-primary btn-add-comment">Send</button>
            </div>
          </div>
        </div>
      </div>
    `;
    return htmlToElement(postHtml);
  }

  // --- Simple HTML escaping to avoid accidental markup injection ---
  function escapeHtml(unsafe) {
    if (!unsafe) return '';
    return unsafe
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  // --- Local in-memory posts array (simple store) ---
  // Each post: { id, author, text, img, likes, comments: [{text, time}] }
  let posts = [];
  let nextPostId = 1;

  // Seed example posts (optional) — you'll see them on page load
  function seedPosts() {
    const p1 = { id: nextPostId++, author: 'John Doe', text: 'This is a sample post with text content. 🎉', img: 'img/post1.jpg', likes: 3, comments: [] };
    const p2 = { id: nextPostId++, author: 'Jane Smith', text: 'Had a great day at the park! 🌳', img: null, likes: 1, comments: [{text:'Nice!', time: Date.now()}] };
    posts.push(p1, p2);
  }

  // Render all posts from `posts` array into feedContainer
  function renderFeed() {
    if (!feedContainer) return;
    feedContainer.innerHTML = ''; // clear
    posts.slice().reverse().forEach(post => { // newest first
      const el = buildPostElement(post.id, post.author, post.text, post.img);
      // set initial like count
      const likeSpan = el.querySelector('.like-count');
      if (likeSpan) likeSpan.textContent = post.likes ?? 0;

      // render existing comments
      const commentsBox = el.querySelector('.existing-comments');
      if (commentsBox && post.comments) {
        post.comments.forEach(c => {
          const cm = document.createElement('div');
          cm.className = 'mb-1 small text-muted';
          cm.textContent = c.text;
          commentsBox.appendChild(cm);
        });
      }

      feedContainer.appendChild(el);
    });
  }

  // --- Handle Create Post button click ---
  if (createPostBtn && postTextArea) {
    createPostBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const text = postTextArea.value.trim();
      if (!text) {
        alert('Please write something before posting.');
        return;
      }
      // create post object and push to posts
      const newPost = { id: nextPostId++, author: 'You', text, img: null, likes: 0, comments: [] };
      posts.push(newPost);
      postTextArea.value = ''; // clear textarea
      renderFeed();
    });
  }

  // --- Event delegation for feed actions (like / comment / share / add comment) ---
  if (feedContainer) {
    feedContainer.addEventListener('click', (e) => {
      // Find the parent post card element
      const postCard = e.target.closest('.post-card');
      if (!postCard) return;
      const postId = Number(postCard.getAttribute('data-post-id'));
      const post = posts.find(p => p.id === postId);
      if (!post) return;

      // LIKE button
      if (e.target.closest('.btn-like')) {
        const btn = postCard.querySelector('.btn-like');
        const liked = btn.getAttribute('data-liked') === 'true';
        if (liked) {
          post.likes = Math.max(0, (post.likes ?? 0) - 1);
          btn.setAttribute('data-liked', 'false');
        } else {
          post.likes = (post.likes ?? 0) + 1;
          btn.setAttribute('data-liked', 'true');
        }
        // update UI
        const likeSpan = postCard.querySelector('.like-count');
        if (likeSpan) likeSpan.textContent = post.likes;
        return;
      }

      // COMMENT toggle
      if (e.target.closest('.btn-comment')) {
        const commentSection = postCard.querySelector('.comment-section');
        if (commentSection) {
          commentSection.style.display = (commentSection.style.display === 'none' || !commentSection.style.display) ? 'block' : 'none';
        }
        return;
      }

      // Add comment button inside comment section
      if (e.target.closest('.btn-add-comment')) {
        const input = postCard.querySelector('.comment-input');
        const text = input.value.trim();
        if (!text) {
          // small UX: focus input if empty
          input.focus();
          return;
        }
        // add to post data store
        post.comments = post.comments || [];
        post.comments.push({ text, time: Date.now() });
        // update UI: append to existing-comments
        const commentsBox = postCard.querySelector('.existing-comments');
        const cm = document.createElement('div');
        cm.className = 'mb-1 small text-muted';
        cm.textContent = text;
        commentsBox.appendChild(cm);
        input.value = '';
        return;
      }

      // SHARE button
      if (e.target.closest('.btn-share')) {
        const shareText = `${post.author} said: "${post.text}"`;
        // try navigator.share first (mobile-friendly)
        if (navigator.share) {
          navigator.share({ title: 'MySocial post', text: shareText }).catch(() => {
            fallbackCopyToClipboard(shareText);
            alert('Post copied to clipboard.');
          });
        } else {
          fallbackCopyToClipboard(shareText);
          alert('Post copied to clipboard.');
        }
        return;
      }
    });
  }

  // --- Simple copy to clipboard fallback ---
  function fallbackCopyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';  // avoid reflow
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      console.error('Copy to clipboard failed', err);
    }
    document.body.removeChild(textarea);
  }

  // --- SEARCH functionality: filter posts by text or author ---
  if (searchForm && searchInput && feedContainer) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = searchInput.value.trim().toLowerCase();
      if (!q) {
        renderFeed(); // show all
        return;
      }
      // filter posts array
      const filtered = posts.filter(p => (p.text && p.text.toLowerCase().includes(q)) || (p.author && p.author.toLowerCase().includes(q)));
      // render filtered into feed
      feedContainer.innerHTML = '';
      filtered.slice().reverse().forEach(post => {
        const el = buildPostElement(post.id, post.author, post.text, post.img);
        const likeSpan = el.querySelector('.like-count');
        if (likeSpan) likeSpan.textContent = post.likes ?? 0;
        feedContainer.appendChild(el);
      });
    });
  }

  // --- Optional: Enter key in search clears filter when empty ---
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      if (searchInput.value.trim() === '') renderFeed();
    });
  }

  // --- Initialize: seed and render ---
  seedPosts();
  renderFeed();

}); // end DOMContentLoaded
