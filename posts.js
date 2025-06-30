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
        <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-[#FFFBDE] rounded-full dark:bg-gray-600">
          <span class="font-medium text-gray-600 dark:text-gray-300">${post.Username[0]?.toUpperCase() || '?'}</span>
        </div>
        <div class="flex flex-col w-full max-w-[500px] leading-1.5 p-4 border-gray-200 bg-[#FFFBDE] rounded-e-xl rounded-es-xl dark:bg-gray-700 group-hover:bg-[#91C8E4] dark:group-hover:bg-gray-600">
          <div class="flex items-center space-x-2 rtl:space-x-reverse">
            <span class="text-sm font-semibold text-gray-900 dark:text-white">${post.Username}</span>
            <span class="text-sm font-normal text-gray-500 dark:text-gray-400">${new Date(post.CreatedAt).toLocaleTimeString()}</span>
          </div>
          <p class="text-sm font-normal py-2.5 text-gray-900 dark:text-white break-all whitespace-pre-line" style="  white-space: pre-line;
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden;             ">${post.Content}</p>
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
      showToast("Please fill out all fields.");
      return;
    }

    if (content.length > 200) {
      showToast("Post is too long. Maximum 200 characters.");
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

      if (!res.ok) {
        const errText = await res.text();
        showToast(`Failed to create post: ${errText}`);
        return;
      }

      const post = await res.json();

      form.reset();
      document.getElementById("post-form").classList.add("hidden");

      if (container) renderSinglePost(post, container);
    } catch (err) {
      console.error("Error creating post:", err);
      showToast("An error occurred while creating the post.");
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
    <div class="flex items-start gap-2.5 mb-4" style="margin-left: 15px;" >
      <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-[#FFFBDE] rounded-full dark:bg-gray-600">
        <span class="font-medium text-gray-600 dark:text-gray-300">${user.username[0]?.toUpperCase() || '?'}</span>
      </div>
        <div class="flex flex-col w-full max-w-[500px] leading-1.5 p-4 border-gray-200 bg-[#FFFBDE] rounded-e-xl rounded-es-xl dark:bg-gray-700 group-hover:bg-[#91C8E4] dark:group-hover:bg-gray-600">
        <div class="flex items-center space-x-2 rtl:space-x-reverse">
          <span class="text-sm font-semibold text-gray-900 dark:text-white">${user.username}</span>
          <span class="text-sm font-normal text-gray-500 dark:text-gray-400">${new Date(post.CreatedAt).toLocaleTimeString()}</span>
        </div>
        <p class="text-sm font-normal py-2.5 text-gray-900 dark:text-white break-words whitespace-pre-line" style="  white-space: pre-line;
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden; ">${post.Content}</p>
        <span class="text-xs text-gray-500 dark:text-gray-400">#${post.Category}</span>
      </div>
    </div>
    <hr class="mt-2 border-t border-gray-300 dark:border-gray-600 "/>
  `;

  container.insertBefore(wrapper, container.firstChild);
}


export function showToast(usernameOrMessage = "Notification", options = {}) {
  const message = typeof usernameOrMessage === "string"
    ? usernameOrMessage
    : "Notification";

  let app = document.getElementById("app");
  if (!app) {
    console.error("Missing #app container for toast");
    return;
  }

  let toastWrapper = app.querySelector("#toast-wrapper");
  if (!toastWrapper) {
    toastWrapper = document.createElement("div");
    toastWrapper.id = "toast-wrapper";
    toastWrapper.style.position = "fixed";
    toastWrapper.style.zIndex = "9999";
    toastWrapper.style.top = "1rem";
    toastWrapper.style.left = "50%";
    toastWrapper.style.transform = "translateX(-50%)";
    toastWrapper.style.display = "flex";
    toastWrapper.style.flexDirection = "column";
    toastWrapper.style.gap = "0.5rem";
    app.appendChild(toastWrapper);
  }

  const container = document.createElement("div");
  container.className =
    "flex items-center w-full max-w-xs p-4 text-gray-500 bg-white rounded-lg shadow-sm dark:text-gray-400 dark:bg-gray-800";
  container.setAttribute("role", "alert");

  container.innerHTML = `
    <div class="text-sm font-normal">
      ${message}
    </div>
    <div class="flex items-center ms-auto space-x-2 rtl:space-x-reverse">
      <button type="button" class="ms-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex items-center justify-center h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:bg-gray-800 dark:hover:bg-gray-700" aria-label="Close">
        <span class="sr-only">Close</span>
        <svg class="w-3 h-3" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 14 14">
          <path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"/>
        </svg>
      </button>
    </div>
  `;

  toastWrapper.appendChild(container);

  setTimeout(() => {
    container.style.opacity = "0";
    container.style.transition = "opacity 0.3s ease";
    setTimeout(() => container.remove(), 300);
  }, options.duration || 4000);

  const closeBtn = container.querySelector('[aria-label="Close"]');
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      container.remove();
    });
  }
}