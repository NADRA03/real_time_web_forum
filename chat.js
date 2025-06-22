import { socket } from "/session.js";
import { showToast } from "/posts.js";

let user = null;
let partner = null;
let currentChatUserID = null;
let offset = 0;
const limit = 10;
let isLoadingMore = false;
let hasMoreMessages = true;
let typingTimer;

export function openChatWith(userID, username) {
  const session = JSON.parse(localStorage.getItem("sessionUser"));
  if (!session) return;

  user = session;
  partner = username;
  currentChatUserID = userID;
  offset = 0;

  const container = document.getElementById("chat-container");
  if (container) container.classList.remove("hidden");

  fetchMessages();
}

function attachInputTypingEvents() {
  const input = document.getElementById("default-search");
  if (!input) return;

  input.addEventListener("keydown", () => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "typing", to: currentChatUserID }));
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
      socket.send(JSON.stringify({ type: "stop", to: currentChatUserID }));
    }, 2000);
  });

  input.addEventListener("blur", () => {
    clearTimeout(typingTimer);
    socket.readyState === WebSocket.OPEN &&
      socket.send(JSON.stringify({ type: "stop", to: currentChatUserID }));
  });
}

function fetchMessages() {
  const chatForm = document.getElementById("chat-form");

  if (chatForm) {
    attachInputTypingEvents();

    chatForm.addEventListener("submit", function (e) {

      e.preventDefault();

      const input = document.getElementById("default-search");
      const text = input.value.trim();

      if (!text) return;

      if (text.length > 200) {
        showToast("Message is too long. Maximum 200 characters.");
        return;
      }

      sendMessageToSocket(text);
      input.value = "";
    });
  }

  fetch(`/api/messages?user1=${user.user_id}&user2=${currentChatUserID}&limit=${limit}&offset=${offset}`)
    .then(res => res.json())
    .then(messages => {
      if (!Array.isArray(messages)) {
        messages = [];
      }

      if (messages.length > 0) {
        renderChatMessages(messages, partner, false);
        offset += messages.length;
      }

      isLoadingMore = false;
    });

  const chatBox = document.getElementById("chat-messages");
  if (!chatBox) return;
  chatBox.innerHTML = "";
}

function renderChatMessages(messages, partnerName, prepend = false) {
    const chatBox = document.getElementById("chat-messages");
    if (!chatBox) return;
  
    if (!prepend) chatBox.innerHTML = "";
  
    const previousHeight = chatBox.scrollHeight;
  
    if (prepend) messages.reverse();
  
    messages.forEach(msg => {
      const isMe = msg.sender_id === user.user_id;
      const bubbleSide = isMe ? "chat-end" : "chat-start";
      const displayName = isMe ? user.username : partnerName;
      const initial = displayName[0]?.toUpperCase() || "?";
  
      const div = document.createElement("div");
      div.innerHTML = `
        <div class="chat ${bubbleSide}">
          <div class="chat-image avatar">
            <div class="w-10 rounded-full">
              <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600">
                <span class="font-medium text-gray-600 dark:text-gray-300">${initial}</span>
              </div>
            </div>
          </div>
          <div class="chat-header">
            ${displayName}
            <time class="text-xs opacity-50">${msg.created_at ? msg.created_at.slice(0, 16).replace('T', ' ') : ""}</time>
          </div>
          <div class="chat-bubble ${isMe ? 'bg-blue-700 text-white' : ''}" style="
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden; ">
            ${escapeHTML(msg.text)}
          </div>
          <div class="chat-footer opacity-50">
            ${isMe ? "Seen" : "Delivered"}
          </div>
        </div>
      `;
  
      if (prepend) {
        chatBox.prepend(div.firstElementChild);
      } else {
        chatBox.appendChild(div.firstElementChild);
      }
    });
  
    if (prepend) {
      requestAnimationFrame(() => {
        chatBox.scrollTop = chatBox.scrollHeight - previousHeight;
      });
    } else {
      requestAnimationFrame(() => {
        chatBox.scrollTop = chatBox.scrollHeight;
      });
    }
  
    if (!chatBox.dataset.bound) {
      chatBox.dataset.bound = "true";
      chatBox.addEventListener("scroll", () => {
        if (chatBox.scrollTop < 50 && !isLoadingMore) {
          isLoadingMore = true;
          fetch(`/api/messages?user1=${user.user_id}&user2=${currentChatUserID}&limit=${limit}&offset=${offset}`)
            .then(res => res.json())
            .then(messages => {
                if (!Array.isArray(messages)) {
                  hasMoreMessages = false;
                  messages = [];
                }
                if (messages.length > 0) {
                  renderChatMessages(messages, partner, true);
                  offset += messages.length;
                }
                isLoadingMore = false;
              })
        }        
      });
    }
  }
  
  

function escapeHTML(str) {
  const div = document.createElement("div");
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}
  

  export function appendChatMessage(msg, partnerName) {
    const isMe = msg.sender_id === user.user_id;
    const bubbleSide = isMe ? "chat-end" : "chat-start";
    const displayName = isMe ? user.username : partnerName;
    const initial = displayName[0]?.toUpperCase() || "?";
  
    const chatBox = document.getElementById("chat-messages");
    const html = `
      <div class="chat ${bubbleSide}">
        <div class="chat-image avatar">
          <div class="w-10 rounded-full">
            <div class="relative inline-flex items-center justify-center w-10 h-10 overflow-hidden bg-gray-100 rounded-full dark:bg-gray-600">
              <span class="font-medium text-gray-600 dark:text-gray-300">${initial}</span>
            </div>
          </div>
        </div>
        <div class="chat-header">
          ${displayName}
          <time class="text-xs opacity-50">${msg.created_at?.slice(0, 16).replace("T", " ") || ""}</time>
        </div>
        <div class="chat-bubble ${isMe ? 'bg-blue-700 text-white' : ''}" style="
  word-break: break-word;        
  overflow-wrap: break-word;      
  overflow-x: hidden; ">
          ${msg.text}
        </div>
        <div class="chat-footer opacity-50">
          ${isMe ? "Seen" : "Delivered"}
        </div>
      </div>
    `;
  
    chatBox.innerHTML += html;
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  export function sendMessageToSocket(text) {
    if (!text.trim()) return;
    
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type: "chat",
        to: currentChatUserID,
        text: text.trim() 
      }));
    }
  
    appendChatMessage({
      sender_id: user.user_id,
      text: text.trim(),
      created_at: new Date().toISOString()
    }, partner);
  
    offset++;
  }

  export function showToastU(username = "User", options = {}) {

    const chat_container = document.getElementById("chat-container");

    if (username === partner && !chat_container.classList.contains("hidden")) {
      return;
    }

    const message = `New message from ${username}`;
  
    let app = document.getElementById("app");
  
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
        <a class="text-sm font-medium text-blue-600 p-1.5 hover:bg-blue-100 rounded-lg dark:text-blue-500 dark:hover:bg-gray-700" href="#">Undo</a>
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
