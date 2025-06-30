import { navigate } from "/navigation.js";
import { openChatWith } from '/chat.js';
import { appendChatMessage } from "/chat.js";
import { showToastU } from "/chat.js";
window.openChatWith = openChatWith;

// window.addEventListener('DOMContentLoaded', () => {
//     const path = window.location.pathname;
  
//     if (!['/welcome', '/login', '/signup'].includes(path)) {
//       getSession();
//     }
//   });

export async function getSession() {
    try {
      const response = await fetch('/api/session', {
        method: 'GET',
        credentials: 'include'
      });
  
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
  
      const session = await response.json();
      console.log('Active session:', session);
      localStorage.setItem("sessionUser", JSON.stringify(session));
      setProfile(session);
      setSocket();
    } catch (error) {
      console.error('Failed to fetch session:', error);
      navigate('/welcome');
    }
  }


  function setProfile(session) {
  
    const initials = session.username
      ? session.username.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 1)
      : 'U';
  
    const userBox = document.querySelector('#dropdown-user');
    if (!userBox) return;
  
    userBox.querySelector('p:nth-child(1)').textContent = session.username || 'Unknown User';
    userBox.querySelector('p:nth-child(2)').textContent = session.email || 'unknown@example.com';
  
    const avatarSpan = document.querySelector('.rounded-full span.font-medium');
    if (avatarSpan) {
      avatarSpan.textContent = initials;
    }

    document.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'logout-button') {
        e.preventDefault();

        if (socket && socket.readyState === WebSocket.OPEN) {
          socket.close();
        }
      
        localStorage.removeItem("sessionUser");
    
        fetch("/api/delete-session", {
          method: "POST",
        })
        .then(res => {
          if (res.ok) {
            localStorage.removeItem("sessionUser");
            navigate('/login');
          } else {
            console.error("Logout failed");
          }
        })
        .catch(err => {
          console.error("Logout error:", err);
        });
      }
    });
  }

export let socket = null;

export function setSocket() {
  socket = new WebSocket("ws://localhost:8080/ws");

  socket.onopen = () => {
    console.log("WebSocket connected");
  };

  socket.onmessage = function (event) {
    const data = JSON.parse(event.data);
  
    switch (data.type) {
      case "chat":
        console.log(`Message from ${data.username} (${data.from}): ${data.text}`);
        showToastU(data.username);
        appendChatMessage({
          sender_id: data.from,
          text: data.text,
          created_at: new Date().toISOString()
        }, data.username);
        break;
  
      case "userlist":
        renderUserList(data.users, data.online);
        break;
      
      case "typing":
        showTyping(data.username);
        break;

      case "stop":
        hideTyping();
        break;
  
      default:
        console.warn("Unknown WebSocket message type:", data);
    }
  };

  socket.onclose = () => {
    console.warn("WebSocket closed");
  };

  socket.onerror = (err) => {
    console.error("WebSocket error:", err);
  };
}

function showTyping(name) {
  const typingIndicator = document.getElementById("typing-indicator");
  const typingName = document.getElementById("typing-name");

  if (!typingIndicator || !typingName) return;

  typingName.textContent = `${name} is typing`;
  typingIndicator.classList.replace("opacity-0", "opacity-100");
}

function hideTyping() {
  const typingIndicator = document.getElementById("typing-indicator");
  if (!typingIndicator) return;

  typingIndicator.classList.replace("opacity-100", "opacity-0");
}

function renderUserList(users, onlineIDs) {
  const session = JSON.parse(localStorage.getItem("sessionUser"));
  if (!session) return;

  const currentUserID = session.user_id;
  const container = document.getElementById("user-list");
  container.innerHTML = "";

  users
    .filter(user => user.ID !== currentUserID)
    .forEach(user => {
      const isOnline = onlineIDs.includes(user.ID);
      const dotColor = isOnline ? "bg-teal-400" : "bg-gray-400";
      const tooltip = `${user.Username} is ${isOnline ? "online" : "offline"}`;
      const initial = user.Username?.[0]?.toUpperCase() || "?";

      const html = `
        <div class="hs-tooltip inline-block">
          <a class="hs-tooltip-toggle relative inline-block cursor-pointer" ${isOnline ? `onclick="openChatWith(${user.ID}, '${user.Username}')"` : ""}>
            <div class="relative inline-flex items-center justify-center size-16 overflow-hidden bg-[#91C8E4] rounded-full dark:bg-gray-600">
              <span class="font-medium text-gray-600 dark:text-gray-300">${initial}</span>
            </div>
            <span class="absolute bottom-0 end-0 block size-4 rounded-full ring-2 ring-[#FFFBDE] ${dotColor} dark:ring-neutral-900" ></span>
            <div class="hs-tooltip-content hs-tooltip-shown:opacity-100 hs-tooltip-shown:visible opacity-0 transition-opacity inline-block absolute invisible z-10 py-2 px-3 bg-gray-900 text-sm font-medium text-white rounded-lg shadow-2xs dark:bg-neutral-700" role="tooltip">
              ${tooltip}
            </div>
          </a>
        </div>
      `;

      const div = document.createElement("div");
      div.innerHTML = html;
      container.appendChild(div);
    });
}