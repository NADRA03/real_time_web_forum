import { fetchPostAndComments } from "/post.js";
import { getSession } from "/session.js";
import { fetchAllPosts, setupPostForm } from "/posts.js";
import { setupSignupForm } from "/login.js";
import { setupLoginForm } from "/login.js";

export function navigate(path) {
    history.pushState({}, '', path);
    updateContent(path);
  }

  const loginTemplate = document.getElementById("login-template");
  const chatTemplate = document.getElementById("chat-template");
  const signupTemplate = document.getElementById("signup-template");
  const welcomeTemplate = document.getElementById("welcome-template");
  const postTemplate = document.getElementById("post-template");
  
  function updateContent(path) {
    app.innerHTML = ''; 
  
    if (path === "/login") {
      app.appendChild(loginTemplate.content.cloneNode(true));
      setupLoginForm();
    } else if (path === "/signup") {
      app.appendChild(signupTemplate.content.cloneNode(true));
      setupSignupForm();
    } else if (path === "/welcome") {
      app.appendChild(welcomeTemplate.content.cloneNode(true));
    } else if (path.startsWith("/post/")) {

      app.appendChild(chatTemplate.content.cloneNode(true));

      document.getElementById("new-post-btn").style.display = "none";
      getSession();
      setupPostForm();
    
      const postContainer = app.querySelector('#posts-container');
      if (postContainer) {
        postContainer.appendChild(postTemplate.content.cloneNode(true));
      }
    
      const postID = path.split('/')[2];
      const container = document.getElementById('single-post-container');
      if (container) {
        fetchPostAndComments(postID, container);
      }
    } else {
      app.appendChild(chatTemplate.content.cloneNode(true));
      getSession();
      fetchAllPosts();
      setupPostForm();
    }
  }
  
  const initialPath = window.location.pathname;
  updateContent(initialPath);
  
  window.onpopstate = () => {
    updateContent(window.location.pathname);
};

app.addEventListener('click', (e) => {
    if (e.target.id === 'get-started-btn') {
      e.preventDefault();
      navigate('/signup');
    }
  });

app.addEventListener('click', (e) => {
    if (e.target.id === 'login-button') {
      e.preventDefault();
      navigate('/login');
    }
  });

app.addEventListener('click', (e) => {
    if (e.target.id === 'create-account-button') {
      e.preventDefault();
      navigate('/signup');
    }
  });