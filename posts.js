import { navigate } from "/navigation.js";

window.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('posts-container');
  if (window.location.pathname === '/' && container) {
    fetchAllPosts();
  }
});

export async function fetchAllPosts() {
  const container = document.getElementById('posts-container');
  try {
    const response = await fetch('/api/posts');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const posts = await response.json();
    renderPosts(posts, container);
  } catch (error) {
    console.error('Failed to fetch posts:', error);
  }
}

function renderPosts(posts, container) {
  container.innerHTML = ''; 

  posts.forEach(post => {
    const wrapper = document.createElement('div');
    wrapper.className = 'cursor-pointer group';
    wrapper.style.marginTop = "20px";
    wrapper.innerHTML = `
      <div class="flex items-start gap-2.5 mb-4" style="margin-left: 15px;">
        <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600">
          <span class="font-medium text-gray-600 dark:text-gray-300">${post.Username[0]?.toUpperCase() || '?'}</span>
        </div>
        <div class="flex flex-col w-full max-w-[320px] leading-1.5 p-4 border-gray-200 bg-gray-100 rounded-e-xl rounded-es-xl dark:bg-gray-700 group-hover:bg-gray-200 dark:group-hover:bg-gray-600">
          <div class="flex items-center space-x-2 rtl:space-x-reverse">
            <span class="text-sm font-semibold text-gray-900 dark:text-white">${post.Username}</span>
            <span class="text-sm font-normal text-gray-500 dark:text-gray-400">${new Date(post.CreatedAt).toLocaleTimeString()}</span>
          </div>
          <p class="text-sm font-normal py-2.5 text-gray-900 dark:text-white">${post.Content}</p>
          <span class="text-xs text-gray-500 dark:text-gray-400">#${post.Category}</span>
        </div>
      </div>
      <hr class="mt-2 border-t border-gray-300 dark:border-gray-600 "/>
    `;

    wrapper.addEventListener('click', () => {
      navigate(`/post/${post.ID}`);
    });

    container.appendChild(wrapper);
  });
}

export function setupPostForm() {
  const form = document.getElementById("postForm");
  const category = document.getElementById("category");
  const contentField = document.getElementById("hs-feedback-post-comment-textarea-1");
  const container = document.getElementById("posts-container");
  const session = JSON.parse(localStorage.getItem("sessionUser"));

  if (!form || !category || !contentField || !container || !session) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const content = contentField.value.trim();
    const cat = category.value;

    if (!content || !cat) {
      alert("Please fill out all fields.");
      return;
    }

    try {
      const res = await fetch("/api/create-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: cat,
          content: content,
          user_id: session.user_id
        })
      });

      const post = await res.json();

      form.reset();
      document.getElementById("post-form").classList.add("hidden");

      if (container) renderSinglePost(post, container);
    } catch (err) {
      console.error("Error creating post:", err);
    }
  });
}


function renderSinglePost(post, container) {
  const session = JSON.parse(localStorage.getItem("sessionUser"));
  const user = session;

  const wrapper = document.createElement('div');
  wrapper.className = 'cursor-pointer group';
  wrapper.style.marginTop = "20px";
  wrapper.innerHTML = `
    <div class="flex items-start gap-2.5 mb-4" style="margin-left: 15px;">
      <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600">
        <span class="font-medium text-gray-600 dark:text-gray-300">${user.username[0]?.toUpperCase() || '?'}</span>
      </div>
      <div class="flex flex-col w-full max-w-[320px] leading-1.5 p-4 border-gray-200 bg-gray-100 rounded-e-xl rounded-es-xl dark:bg-gray-700 group-hover:bg-gray-200 dark:group-hover:bg-gray-600">
        <div class="flex items-center space-x-2 rtl:space-x-reverse">
          <span class="text-sm font-semibold text-gray-900 dark:text-white">${user.username}</span>
          <span class="text-sm font-normal text-gray-500 dark:text-gray-400">${new Date(post.CreatedAt).toLocaleTimeString()}</span>
        </div>
        <p class="text-sm font-normal py-2.5 text-gray-900 dark:text-white">${post.Content}</p>
        <span class="text-xs text-gray-500 dark:text-gray-400">#${post.Category}</span>
      </div>
    </div>
    <hr class="mt-2 border-t border-gray-300 dark:border-gray-600 "/>
  `;

  container.insertBefore(wrapper, container.firstChild);
}