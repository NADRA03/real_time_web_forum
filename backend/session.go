package forum

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"
	"github.com/google/uuid"
	_ "modernc.org/sqlite"
	"encoding/json"
)


type Session struct {
	ID        int       `json:"id"`
	UserID    int       `json:"user_id"`
	Token     string    `json:"token"`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
	Username  string    `json:"username"`
	Email     string    `json:"email"`
}


func GetSessionHandler(w http.ResponseWriter, r *http.Request) {
	session, err := GetSession(r, db)
	if err != nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	json.NewEncoder(w).Encode(session)
}


func CreateSession(w http.ResponseWriter, r *http.Request, db *sql.DB, userID int) error {
	var exisstingSession Session 
	err := db.QueryRow("SELECT id, user_id, token, created_at, expires_at FROM Sessions WHERE user_id = ? AND expires_at > ?",userID, time.Now()).Scan(&exisstingSession.ID, &exisstingSession.UserID, &exisstingSession.Token, &exisstingSession.CreatedAt, &exisstingSession.ExpiresAt)
	expiresAt := time.Now().Add(2 * time.Hour) 
	if err != nil && err != sql.ErrNoRows {
		return fmt.Errorf("error querying existing session: %v", err)
	}
	if err == nil {
		stmt, err := db.Prepare("DELETE FROM Sessions WHERE id = ?")
		if err != nil {
			return fmt.Errorf("error preparing delete statement: %v", err)
		}
		defer stmt.Close()
		_, err = stmt.Exec(exisstingSession.ID)
		if err != nil {
			return fmt.Errorf("error executing delete statement: %v", err)
		}
	}

	sessionToken := uuid.New().String()
	stmt, err := db.Prepare("INSERT INTO Sessions (user_id, token, created_at, expires_at) VALUES (?, ?, ?, ?)")
	if err != nil {
		return fmt.Errorf("error preparing insert statement: %v", err)
	}
	defer stmt.Close()
	_, err = stmt.Exec(userID, sessionToken, time.Now(), expiresAt)
	if err != nil {
		return fmt.Errorf("error executing insert statement: %v", err)
	}

	cookie := http.Cookie{
		Name:       "session_token",
		Value:       sessionToken,
		Expires:     expiresAt,
		HttpOnly:    true,
		Secure:      true,
		Path:        "/",
	}
	http.SetCookie(w,&cookie)
	return nil
}


func GetSession(r *http.Request, db *sql.DB) (*Session, error) {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		if err == http.ErrNoCookie {
			return nil, fmt.Errorf("no session token found")
		}
		return nil, err
	}
	sessionToken := cookie.Value
	var s Session
	err = db.QueryRow(`
	SELECT s.id, s.user_id, s.token, s.created_at, s.expires_at, u.username, u.email
	FROM Sessions s
	JOIN users u ON s.user_id = u.id
	WHERE s.token = ?
`, sessionToken).Scan(
	&s.ID, &s.UserID, &s.Token, &s.CreatedAt, &s.ExpiresAt,
	&s.Username, &s.Email,
)
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, fmt.Errorf("session not found")
		}
		return nil, fmt.Errorf("error querying database: %v", err)
	}
	if s.ExpiresAt.Before(time.Now()) {
		return nil, fmt.Errorf("session expired")
	}
	return &s, nil
}

func DeleteSession(w http.ResponseWriter, r *http.Request) error {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		if err == http.ErrNoCookie {
			return fmt.Errorf("no session token found")
		}
		return err
	}
	sessionToken := cookie.Value
	stmt, err := db.Prepare("DELETE FROM Sessions WHERE token = ?")
	if err != nil {
		return fmt.Errorf("error preparing delete statement: %v", err)
	}
	defer stmt.Close()
	_, err = stmt.Exec(sessionToken)
	if err != nil {
		return fmt.Errorf("error executing delete statement: %v", err)
	}
	cookie = &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Expires:  time.Unix(0, 0),
		HttpOnly: true,
		Path:     "/",
	}
	http.SetCookie(w, cookie)
	return nil
}

func DeleteS(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		if err == http.ErrNoCookie {
			http.Error(w, "No session token found", http.StatusUnauthorized)
			return
		}
		http.Error(w, "Failed to get cookie", http.StatusBadRequest)
		return
	}

	sessionToken := cookie.Value

	stmt, err := db.Prepare("DELETE FROM Sessions WHERE token = ?")
	if err != nil {
		http.Error(w, "Error preparing delete statement", http.StatusInternalServerError)
		return
	}
	defer stmt.Close()

	_, err = stmt.Exec(sessionToken)
	if err != nil {
		http.Error(w, "Error executing delete statement", http.StatusInternalServerError)
		return
	}

	// Invalidate cookie
	http.SetCookie(w, &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Expires:  time.Unix(0, 0),
		HttpOnly: true,
		Path:     "/",
	})

	w.WriteHeader(http.StatusOK)
	w.Write([]byte(`{"status":"logged_out"}`))
}

func ValidateSession(w http.ResponseWriter, r *http.Request, db *sql.DB) (*Session, error) {
	session, err := GetSession(r, db)
	if err != nil {
		if err.Error() == "session expired" {
			err = DeleteSession(w, r)
			if err != nil {
				
				fmt.Printf("Error deleting expired session: %v\n", err)
			}
		}
		http.Redirect(w, r, "/welcome", http.StatusSeeOther)
		return nil, err
	}
	return session, nil
}

func DeleteExpiredSessions(db *sql.DB) error {
	_, err := db.Exec("DELETE FROM Sessions WHERE expires_at < ?", time.Now())
	if err != nil {
		return fmt.Errorf("error deleting expired sessions: %v", err)
	}
	return nil
}


func LogoutHandler(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie("session_token")
	if err != nil {
		if err == http.ErrNoCookie {
			http.Redirect(w, r, "/welcome", http.StatusSeeOther)
			return
		}
		http.Error(w, "Error retrieving session token", http.StatusInternalServerError)
		return
	}

	sessionToken := cookie.Value
	stmt, err := db.Prepare("DELETE FROM Sessions WHERE token = ?")
	if err != nil {
		http.Error(w, "Error preparing delete statement", http.StatusInternalServerError)
		return
	}
	defer stmt.Close()
	_, err = stmt.Exec(sessionToken)
	if err != nil {
		http.Error(w, "Error executing delete statement", http.StatusInternalServerError)
		return
	}

	clearedCookie := &http.Cookie{
		Name:     "session_token",
		Value:    "",
		Expires:  time.Unix(0, 0),
		HttpOnly: true,
		Path:     "/",
	}
	http.SetCookie(w, clearedCookie)

	http.Redirect(w, r, "/welcome", http.StatusSeeOther)
}

