package forum


import(
	"net/http"	
	"encoding/json"
	"strconv"
	"time"
)

type Post struct {
	ID        int
	UserID    int
	Username  string
	Content   string
	CreatedAt string
	Category  string
}

type Comment struct {
	ID        int    `json:"id"`
	PostID    int    `json:"post_id"`
	UserID    int    `json:"user_id"`
	Username  string `json:"username"`
	Content   string `json:"content"`
	CreatedAt string `json:"created_at"`
}

func CreateCommentHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid method", http.StatusMethodNotAllowed)
		return
	}

	var comment Comment
	if err := json.NewDecoder(r.Body).Decode(&comment); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	query := `
		INSERT INTO Comments (post_id, user_id, content, username, created_at)
		VALUES (?, ?, ?, ?, ?)
	`

	_, err := db.Exec(query, comment.PostID, comment.UserID, comment.Content, comment.Username, time.Now())
	if err != nil {
		http.Error(w, "Failed to insert comment", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]string{"status": "success"})
}



func GetAllPosts() ([]Post, error) {
	query := `
	SELECT posts.id, posts.user_id, users.username, posts.content, posts.created_at, posts.category
	FROM posts
	JOIN users ON posts.user_id = users.id
	ORDER BY posts.created_at DESC
	`

	rows, err := db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var posts []Post
	for rows.Next() {
		var p Post
		err := rows.Scan(&p.ID, &p.UserID, &p.Username, &p.Content, &p.CreatedAt, &p.Category)
		if err != nil {
			return nil, err
		}
		posts = append(posts, p)
	}
	return posts, nil
}

func PostsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	posts, err := GetAllPosts()
	if err != nil {
		http.Error(w, "Failed to retrieve posts", http.StatusInternalServerError)
		return
	}
	json.NewEncoder(w).Encode(posts)
}

func GetPostByID(postID int) (*Post, error) {
	query := `
	SELECT posts.id, posts.user_id, users.username, posts.content, posts.created_at, posts.category
	FROM posts
	JOIN users ON posts.user_id = users.id
	WHERE posts.id = ?
	LIMIT 1
	`

	var p Post
	err := db.QueryRow(query, postID).Scan(&p.ID, &p.UserID, &p.Username, &p.Content, &p.CreatedAt, &p.Category)
	if err != nil {
		return nil, err
	}
	return &p, nil
}

func PostByIDHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	idParam := r.URL.Query().Get("id")
	if idParam == "" {
		http.Error(w, "Missing post ID", http.StatusBadRequest)
		return
	}

	postID, err := strconv.Atoi(idParam)
	if err != nil {
		http.Error(w, "Invalid post ID", http.StatusBadRequest)
		return
	}

	post, err := GetPostByID(postID)
	if err != nil {
		http.Error(w, "Post not found", http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(post)
}

func GetCommentsByPostID(postID int) ([]Comment, error) {
	query := `
	SELECT id, post_id, user_id, username, content, created_at
	FROM Comments
	WHERE post_id = ?
	ORDER BY created_at ASC
	`

	rows, err := db.Query(query, postID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var comments []Comment
	for rows.Next() {
		var c Comment
		err := rows.Scan(&c.ID, &c.PostID, &c.UserID, &c.Username, &c.Content, &c.CreatedAt)
		if err != nil {
			return nil, err
		}
		comments = append(comments, c)
	}
	return comments, nil
}

func CommentsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	postIDStr := r.URL.Query().Get("post_id")
	if postIDStr == "" {
		http.Error(w, "Missing post_id", http.StatusBadRequest)
		return
	}

	postID, err := strconv.Atoi(postIDStr)
	if err != nil {
		http.Error(w, "Invalid post_id", http.StatusBadRequest)
		return
	}

	comments, err := GetCommentsByPostID(postID)
	if err != nil {
		http.Error(w, "Failed to retrieve comments", http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(comments)
}

func CreatePostHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Invalid method", http.StatusMethodNotAllowed)
		return
	}

	var input struct {
		UserID   int    `json:"user_id"`
		Content  string `json:"content"`
		Category string `json:"category"`
	}

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "Invalid JSON", http.StatusBadRequest)
		return
	}

	if input.UserID == 0 || input.Content == "" || input.Category == "" {
		http.Error(w, "Missing required fields", http.StatusBadRequest)
		return
	}

	validCategories := map[string]bool{
		"general":      true,
		"question":     true,
		"announcement": true,
		"feedback":     true,
	}
	if !validCategories[input.Category] {
		http.Error(w, "Invalid category", http.StatusBadRequest)
		return
	}

	createdAt := time.Now()

	result, err := db.Exec(`
		INSERT INTO Posts (user_id, content, category, created_at)
		VALUES (?, ?, ?, ?)`, input.UserID, input.Content, input.Category, createdAt)
	if err != nil {
		http.Error(w, "Failed to insert post", http.StatusInternalServerError)
		return
	}

	postID, err := result.LastInsertId()
	if err != nil {
		http.Error(w, "Failed to retrieve inserted post ID", http.StatusInternalServerError)
		return
	}

	var username string
	err = db.QueryRow("SELECT username FROM Users WHERE id = ?", input.UserID).Scan(&username)
	if err != nil {
		http.Error(w, "Failed to get username", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"ID":        postID,
		"Content":   input.Content,
		"Category":  input.Category,
		"CreatedAt": createdAt,
		"Username":  username,
	})
}
