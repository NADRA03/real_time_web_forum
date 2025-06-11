package forum

import(
	"net/http"
	// "golang.org/x/crypto/bcrypt"	
	"strings"
	"strconv"
	"time"
)

func LoginHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Only POST allowed", http.StatusMethodNotAllowed)
		return
	}

	identifier := r.FormValue("identifier")
	password := r.FormValue("password")

	var userID int
	var storedPassword string

	query := `SELECT id, password FROM users WHERE email = ? OR username = ? LIMIT 1`
	err := db.QueryRow(query, identifier, identifier).Scan(&userID, &storedPassword)
	if err != nil {
		http.Error(w, "Invalid credentials", http.StatusUnauthorized)
		return
	}

	if password != storedPassword {
		http.Error(w, "Invalid credentials", http.StatusUnauthorized)
		return
	}

	err = CreateSession(w, r, db, userID)
	if err != nil {
		http.Error(w, "Failed to create session", http.StatusInternalServerError)
		return
	}

	http.Redirect(w, r, "/", http.StatusSeeOther)
}

func SignupHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Only POST method allowed", http.StatusMethodNotAllowed)
		return
	}

	if err := r.ParseForm(); err != nil {
		http.Error(w, "Invalid form submission", http.StatusBadRequest)
		return
	}

	username := r.FormValue("username")
	email := r.FormValue("email")
	firstName := r.FormValue("first_name")
	lastName := r.FormValue("last_name")
	ageStr := r.FormValue("age")
	gender := r.FormValue("gender")
	password := r.FormValue("password")

	if username == "" || email == "" || password == "" || ageStr == "" || gender == "" || firstName == "" || lastName == "" {
		http.Error(w, "Missing required fields", http.StatusBadRequest)
		return
	}

	if !strings.Contains(email, "@") || !strings.Contains(email, ".") {
		http.Error(w, "Invalid email address", http.StatusBadRequest)
		return
	}

	if len(password) < 8 ||
		!strings.ContainsAny(password, "ABCDEFGHIJKLMNOPQRSTUVWXYZ") ||
		!strings.ContainsAny(password, "abcdefghijklmnopqrstuvwxyz") ||
		!strings.ContainsAny(password, "0123456789") ||
		!strings.ContainsAny(password, "!@#$%^&*()-_=+[]{}|;:,.<>?/") {
		http.Error(w, "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character", http.StatusBadRequest)
		return
	}

	age, err := strconv.Atoi(ageStr)
	if err != nil || age < 13 {
		http.Error(w, "Invalid age", http.StatusBadRequest)
		return
	}

	query := `
		INSERT INTO users (username, email, first_name, last_name, age, gender, password, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
	`

	res, err := db.Exec(query, username, email, firstName, lastName, age, gender, password, time.Now())
	if err != nil {
		http.Error(w, "User already exists or invalid data", http.StatusConflict)
		return
	}

	userID, err := res.LastInsertId()
	if err != nil {
		http.Error(w, "Error getting user ID", http.StatusInternalServerError)
		return
	}

	if err := CreateSession(w, r, db, int(userID)); err != nil {
		http.Error(w, "Failed to create session", http.StatusInternalServerError)
		return
	}

	http.Redirect(w, r, "/", http.StatusSeeOther)
}
