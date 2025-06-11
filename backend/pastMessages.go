package forum

import(
	"net/http"	
	"encoding/json"
	"strconv"
	"log"
)

type Message struct {
	MessageID     int    `json:"id"`
	SenderID      int    `json:"sender_id"`
	SenderName    string `json:"sender_name"`
	ReceiverID    int    `json:"receiver_id"`
	ReceiverName  string `json:"receiver_name"`
	Text          string `json:"text"`
	CreatedAt     string `json:"created_at"`
}

func GetChatMessages(user1, user2, limit, offset int) ([]Message, error) {
	query := `
		SELECT 
			m.message_id,
			m.sender_id,
			sender.username AS sender_name,
			m.receiver_id,
			receiver.username AS receiver_name,
			m.message_text,
			m.created_at
		FROM 
			messages m
		JOIN 
			users sender ON m.sender_id = sender.id
		JOIN 
			users receiver ON m.receiver_id = receiver.id
		WHERE 
			(m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
		ORDER BY 
			m.created_at DESC
		LIMIT ? OFFSET ?
	`

	rows, err := db.Query(query, user1, user2, user2, user1, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []Message
	for rows.Next() {
		var msg Message
		err := rows.Scan(
			&msg.MessageID,
			&msg.SenderID,
			&msg.SenderName,
			&msg.ReceiverID,
			&msg.ReceiverName,
			&msg.Text,
			&msg.CreatedAt,
		)
		if err != nil {
			return nil, err
		}
		messages = append(messages, msg)
	}

	// Reverse to chronological order (optional if front-end expects it)
	for i, j := 0, len(messages)-1; i < j; i, j = i+1, j-1 {
		messages[i], messages[j] = messages[j], messages[i]
	}

	// Log messages
	log.Printf("Fetched %d messages for chat between user %d and user %d (offset=%d, limit=%d):", len(messages), user1, user2, offset, limit)
	for _, m := range messages {
		log.Printf("[%s] %s: %s", m.CreatedAt, m.SenderName, m.Text)
	}

	return messages, nil
}



func GetChatMessagesHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Only GET allowed", http.StatusMethodNotAllowed)
		return
	}

	session, err := ValidateSession(w, r, db)
	if err != nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	requesterID := session.UserID

	user1Str := r.URL.Query().Get("user1")
	user2Str := r.URL.Query().Get("user2")
	limitStr := r.URL.Query().Get("limit")
	offsetStr := r.URL.Query().Get("offset")
limit, _ := strconv.Atoi(limitStr)
offset, _ := strconv.Atoi(offsetStr)
if limit <= 0 {
	limit = 10
}

	if user1Str == "" || user2Str == "" {
		http.Error(w, "Missing user1 or user2 parameter", http.StatusBadRequest)
		return
	}

	user1, err1 := strconv.Atoi(user1Str)
	user2, err2 := strconv.Atoi(user2Str)
	
	if err1 != nil || err2 != nil {
		http.Error(w, "Invalid user IDs", http.StatusBadRequest)
		return
	}

	if requesterID != user1 && requesterID != user2 {
		http.Error(w, "Forbidden: You are not part of this chat", http.StatusForbidden)
		return
	}
    
	
	messages, err := GetChatMessages(user1, user2, limit, offset)
	if err != nil {
		http.Error(w, "Failed to get messages", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(messages)
}

