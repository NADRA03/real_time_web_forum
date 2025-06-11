package main

import (
	"log"
	"net/http"
	"os"
	forum "forum/backend"
	"path/filepath"
)

func main() {
	forum.InitializeDB()

	forum.GetDB()

	http.HandleFunc("/api/posts", forum.PostsHandler)
	http.HandleFunc("/api/session", forum.GetSessionHandler)
	http.HandleFunc("/api/login", forum.LoginHandler)
	http.HandleFunc("/api/signup", forum.SignupHandler)
	// http.HandleFunc("/api/allusers", forum.GetAllUsersHandler)
	http.HandleFunc("/ws", forum.UserWebSocket)
	http.HandleFunc("/api/messages", forum.GetChatMessagesHandler)
	http.HandleFunc("/api/post", forum.PostByIDHandler)
	http.HandleFunc("/api/comments", forum.CommentsHandler)
	http.HandleFunc("/api/comments/new", forum.CreateCommentHandler)
	http.HandleFunc("/api/create-post", forum.CreatePostHandler)
	http.HandleFunc("/api/delete-session", forum.DeleteS)

	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		requestPath := "." + r.URL.Path

		if filepath.Ext(r.URL.Path) != "" {
			if stat, err := os.Stat(requestPath); err == nil && !stat.IsDir() {
				http.ServeFile(w, r, requestPath)
				return
			}
			http.NotFound(w, r)
			return
		}

		http.ServeFile(w, r, "./index.html")
	})

	log.Println("Serving real-time-forum on http://localhost:8080")
	err := http.ListenAndServe(":8080", nil)
	if err != nil {
		log.Fatal(err)
	}
}
