import { showToast } from "/posts.js";

export async function fetchPostAndComments(postID, container) {
    console.log("heree fetching post");
    try {
      const [postRes, commentsRes] = await Promise.all([
        fetch(`/api/post?id=${postID}`),
        fetch(`/api/comments?post_id=${postID}`)
      ]);
  
      if (!postRes.ok || !commentsRes.ok) {
        throw new Error('Failed to load post or comments');
      }
  
      const post = await postRes.json();
      const comments = await commentsRes.json();
  
      renderSinglePost(post, container);
      renderComments(comments, container);
      setupCommentForm();
  
    } catch (error) {
      console.error('Error loading post or comments:', error);
    }
  }
  
function renderSinglePost(post, container) {
    const postHTML = `
      <div class="flex items-start gap-2.5 mb-4" style="margin-left: 15px; margin-top: 20px;">
        <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-[#FFFBDE] rounded-full dark:bg-gray-600">
          <span class="font-medium text-gray-600 dark:text-gray-300">${post.Username[0]?.toUpperCase() || '?'}</span>
        </div>
        <div class="flex flex-col w-full max-w-[500px] leading-1.5 p-4 border-gray-200 bg-[#FFFBDE] rounded-e-xl rounded-es-xl dark:bg-gray-700">
          <div class="flex items-center space-x-2 rtl:space-x-reverse">
            <span class="text-sm font-semibold text-gray-900 dark:text-white">${post.Username}</span>
            <span class="text-sm font-normal text-gray-500 dark:text-gray-400">${new Date(post.CreatedAt).toLocaleString()}</span>
          </div>
          <p class="text-sm font-normal py-2.5 text-gray-900 dark:text-white" style="white-space: pre-line;
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden;">${post.Content}</p>
          <span class="text-xs text-gray-500 dark:text-gray-400">#${post.Category}</span>
        </div>
      </div>
      <hr class="my-4 border-t border-[#FFFBDE] dark:border-gray-600" />
      <h3 class="ml-4 mb-2 text-black dark:text-white font-semibold">Comments</h3>
      <div id="comments-list"></div>
      <div class="fixed bottom-3 left-1/2 transform -translate-x-1/2 w-full max-w-md px-4 z-50">
        <form class="w-full" id="comment-form">
          <label for="default-search" class="mb-2 text-sm font-medium text-gray-900 sr-only dark:text-white">Search</label>
          <div class="relative">
            <input type="search" id="comment-input"
              class="block w-full p-4 ps-10 text-sm text-gray-900 border border-gray-300 rounded-lg bg-[#FFFBDE] focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
              placeholder="Hi..." required />
            <button type="submit"
              class="text-[#FFFBDE] absolute end-2.5 bottom-2.5 bg-[#4682A9]  hover:bg-[#91C8E4] focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-4 py-2 dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">
              Comment
            </button>
          </div>
        </form>
      </div>
    `;
  
    container.innerHTML = postHTML;
  }
  
  function renderComments(comments, container) {
    const list = container.querySelector("#comments-list");
    if (!comments || !Array.isArray(comments) || !list) return;
  
    comments.forEach(comment => {
      const commentHTML = `
        <div class="flex items-start gap-2.5 mb-3 ml-6">
          <div class="relative inline-flex items-center justify-center w-8 h-8 overflow-hidden bg-[#FFFBDE] rounded-full dark:bg-gray-600">
            <span class="text-sm text-gray-600 dark:text-gray-300">${comment.username[0]?.toUpperCase() || '?'}</span>
          </div>
          <div class="flex flex-col max-w-[450px] p-3 bg-[#FFFBDE] rounded-lg shadow dark:bg-gray-800">
            <div class="flex items-center space-x-2">
              <span class="text-xs font-medium text-gray-900 dark:text-white">${comment.username}</span>
              <span class="text-xs text-gray-500 dark:text-gray-400">${new Date(comment.created_at).toLocaleString()}</span>
            </div>
            <p class="text-sm text-gray-800 dark:text-gray-200 mt-1"  style="white-space: pre-line;
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden;" >${comment.content}</p>
          </div>
        </div>
      `;
      list.insertAdjacentHTML('afterbegin', commentHTML); 
    });
  }
  
  function setupCommentForm() {
    const form = document.getElementById("comment-form");
    const input = document.getElementById("comment-input");
    const container = document.getElementById("single-post-container");
    const postID = window.location.pathname.split("/")[2];
    const session = JSON.parse(localStorage.getItem("sessionUser"));
  
    if (!form || !input || !container || !session) return;
  
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
  
      const text = input.value.trim();
  
      if (!text) {
        showToast("Please enter a comment.");
        return;
      }
  
      if (text.length > 200) {
        showToast("Comment is too long. Maximum 200 characters.");
        return;
      }
  
      const comment = {
        post_id: parseInt(postID),
        user_id: session.user_id,
        username: session.username,
        content: text
      };
  
      try {
        const res = await fetch("/api/comments/new", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(comment)
        });
  
        if (!res.ok) {
          const errorText = await res.text();
          showToast(`Failed to submit comment: ${errorText}`);
          return;
        }
  
        const commentHTML = `
          <div class="flex items-start gap-2.5 mb-3 ml-6">
            <div class="relative inline-flex items-center justify-center w-8 h-8 overflow-hidden bg-[#FFFBDE] rounded-full dark:bg-gray-600">
              <span class="text-sm text-gray-600 dark:text-gray-300">${comment.username[0]?.toUpperCase()}</span>
            </div>
            <div class="flex flex-col max-w-[450px] p-3 bg-[#FFFBDE] rounded-lg shadow dark:bg-gray-800">
              <div class="flex items-center space-x-2">
                <span class="text-xs font-medium text-gray-900 dark:text-white">${comment.username}</span>
                <span class="text-xs text-gray-500 dark:text-gray-400">${new Date().toLocaleString()}</span>
              </div>
              <p class="text-sm text-gray-800 dark:text-gray-200 mt-1" style="white-space: pre-line;
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden;">${comment.content}</p>
            </div>
          </div>
        `;
  
        const list = container.querySelector("#comments-list");
        list.insertAdjacentHTML("afterbegin", commentHTML);
        input.value = "";
      } catch (err) {
        console.error("Error posting comment:", err);
        showToast("An error occurred while submitting the comment.");
      }
    });
  }
