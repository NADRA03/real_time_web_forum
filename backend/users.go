package forum

import (
	"fmt"
	"log"
	"database/sql"
)

type User struct {
	ID        int
	Username  string
	Email     string
	FirstName string
	LastName  string
	Age       int
	Gender    string
	CreatedAt string
	ImageURL  string
	LastMessageTime  sql.NullString
}

func GetAllUsers(sessionUserID int) ([]User, error) {
	query := `
	SELECT 
		u.id, u.username, u.email, u.first_name, u.last_name, 
		u.age, u.gender, u.created_at,
		DATETIME(MAX(m.created_at)) AS last_message_time
	FROM users u
	LEFT JOIN messages m 
		ON (
			(m.sender_id = u.id AND m.receiver_id = ?) OR
			(m.sender_id = ? AND m.receiver_id = u.id)
		)
	GROUP BY u.id, u.username, u.email, u.first_name, u.last_name, 
	         u.age, u.gender, u.created_at
	ORDER BY (last_message_time IS NULL), last_message_time DESC, u.username ASC
`

	rows, err := db.Query(query, sessionUserID, sessionUserID)
	if err != nil {
		log.Printf("Error querying users: %v", err)
		return nil, fmt.Errorf("error querying users: %v", err)
	}
	defer rows.Close()

	var users []User

	for rows.Next() {
		var u User
		err := rows.Scan(
			&u.ID, &u.Username, &u.Email, &u.FirstName, &u.LastName,
			&u.Age, &u.Gender, &u.CreatedAt, &u.LastMessageTime,
		)
		if err != nil {
			log.Printf("Error scanning user row: %v", err)
			return nil, fmt.Errorf("error scanning user row: %v", err)
		}

		if u.LastMessageTime.Valid {
			log.Printf("User: ID=%d, Username=%s, LastMessageTime=%s", u.ID, u.Username, u.LastMessageTime.String)
		} else {
			log.Printf("User: ID=%d, Username=%s, LastMessageTime=NULL", u.ID, u.Username)
		}

		users = append(users, u)
	}

	if err := rows.Err(); err != nil {
		log.Printf("Row iteration error: %v", err)
		return nil, err
	}

	log.Printf("Fetched %d users from the database", len(users))
	return users, nil
}


// func GetAllUsersHandler(w http.ResponseWriter, r *http.Request) {
// 	if r.Method != http.MethodGet {
// 		http.Error(w, "Only GET allowed", http.StatusMethodNotAllowed)
// 		return
// 	}

// 	users, err := GetAllUsers()
// 	if err != nil {
// 		http.Error(w, "Failed to retrieve users", http.StatusInternalServerError)
// 		return
// 	}

// 	w.Header().Set("Content-Type", "application/json")
// 	err = json.NewEncoder(w).Encode(users)
// 	if err != nil {
// 		http.Error(w, "Failed to encode users", http.StatusInternalServerError)
// 	}
// }

