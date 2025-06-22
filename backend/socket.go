package forum

import (
	"encoding/json"
	"log"
	"net/http"

	"github.com/gorilla/websocket"
)

var activeUsers = make(map[int]*websocket.Conn)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool {
		return true
	},
}

func UserWebSocket(w http.ResponseWriter, r *http.Request) {
	session, err := ValidateSession(w, r, db)
	if err != nil {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}
	id := session.UserID

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Println("WebSocket upgrade failed:", err)
		return
	}

	userID := session.UserID
	activeUsers[userID] = conn

	broadcastUserList(id)

	defer func() {
		conn.Close()
		delete(activeUsers, userID)
		broadcastUserList(id)
	}()

	for {
		var msg struct {
			Type string `json:"type"`
			To   int    `json:"to"`
			Text string `json:"text"`
		}

		err := conn.ReadJSON(&msg)
		if err != nil {
			log.Println("Read error:", err)
			break
		}

		switch msg.Type {
		case "chat":
			_, err := db.Exec(
				`INSERT INTO messages (sender_id, receiver_id, message_text) VALUES (?, ?, ?)`,
				userID, msg.To, msg.Text)
			if err != nil {
				log.Println("Failed to save message:", err)
				continue
			}
		
			var senderUsername string
			err = db.QueryRow(`SELECT username FROM users WHERE id = ?`, userID).Scan(&senderUsername)
			if err != nil {
				log.Println("Failed to get sender username:", err)
				senderUsername = "Unknown"
			}
		
			if receiverConn, ok := activeUsers[msg.To]; ok {
				out := map[string]interface{}{
					"type":     "chat",
					"from":     userID,
					"username": senderUsername,
					"text":     msg.Text,
				}
				receiverConn.WriteJSON(out)
			}

			broadcastUserList(id)

		case "typing", "stop":

		var senderUsername string
		err = db.QueryRow(`SELECT username FROM users WHERE id = ?`, userID).Scan(&senderUsername)
		if err != nil {
		log.Println("Failed to get sender username:", err)
		senderUsername = "Unknown"
		}

        if rc, ok := activeUsers[msg.To]; ok {
            rc.WriteJSON(map[string]interface{}{
                "type":     msg.Type,   // "typing" or "stop"
                "from":     userID,
                "username": senderUsername, // fetched once above
            })
        }
		
		}
	}
}

func broadcastUserList(_ int) {
	var onlineIDs []int
	for id := range activeUsers {
		onlineIDs = append(onlineIDs, id)
	}

	type Response struct {
		Type      string `json:"type"` 
		OnlineIDs []int  `json:"online"`
		Users     []User `json:"users"`
	}

	for userID, conn := range activeUsers {
		users, err := GetAllUsers(userID)
		if err != nil {
			log.Printf("Error getting user list for user %d: %v", userID, err)
			continue
		}

		msg, err := json.Marshal(Response{
			Type:      "userlist", 
			OnlineIDs: onlineIDs,
			Users:     users,
		})
		if err != nil {
			log.Printf("Error marshaling user list for user %d: %v", userID, err)
			continue
		}

		err = conn.WriteMessage(websocket.TextMessage, msg)
		if err != nil {
			log.Printf("Error sending user list to user %d: %v", userID, err)
		}
	}
}