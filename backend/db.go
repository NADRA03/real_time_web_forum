package forum

import (
	"database/sql"
	"log"
	"path/filepath"
	 _ "modernc.org/sqlite"
)

var db *sql.DB


func InitializeDB() {
    var err error
    db, err = sql.Open("sqlite", "backend/forum.db") 
    if err != nil {
        log.Fatalf("Failed to open database: %v", err)
    }

    dbPath, err := filepath.Abs("./backend/forum.db")
    if err != nil {
        log.Fatalf("Failed to get absolute path of database: %v", err)
    }
    log.Printf("Using database at: %s", dbPath)

    schema := getSchema()

	_, err = db.Exec(schema)
	if err != nil {
		log.Fatalf("error creating tables: %v", err)
	}

    if err = db.Ping(); err != nil {
        log.Fatalf("Failed to ping database: %v", err)
    }
}

func getSchema() string {
	return `
	    CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT UNIQUE NOT NULL,
		email TEXT UNIQUE NOT NULL,
		first_name TEXT NOT NULL,
		last_name TEXT NOT NULL,
		age INTEGER NOT NULL,
		gender TEXT NOT NULL,
		password TEXT NOT NULL,
		created_at DATETIME NOT NULL,
		image_url VARCHAR(255),
		lastActivity TIMESTAMP,
		status TEXT DEFAULT 'offline'
    );
		CREATE TABLE IF NOT EXISTS Posts (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		user_id INTEGER NOT NULL,
		content TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		category TEXT NOT NULL,
		FOREIGN KEY (user_id) REFERENCES users(id)
	);
		CREATE TABLE IF NOT EXISTS Comments (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		post_id INTEGER NOT NULL,
		user_id INTEGER NOT NULL,
		content TEXT NOT NULL,
		username TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (post_id) REFERENCES Posts(id),
		FOREIGN KEY (user_id) REFERENCES Users(id)
	);
		CREATE TABLE IF NOT EXISTS Sessions (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		user_id INTEGER NOT NULL,
		token TEXT NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		expires_at TIMESTAMP NOT NULL,
		FOREIGN KEY (user_id) REFERENCES users (id)
	); 
		CREATE TABLE IF NOT EXISTS messages (
		message_id INTEGER PRIMARY KEY AUTOINCREMENT,
		sender_id INTEGER NOT NULL,
		receiver_id INTEGER NOT NULL,
		message_text TEXT,         
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		FOREIGN KEY (sender_id) REFERENCES users(id),
		FOREIGN KEY (receiver_id) REFERENCES users(id)
    );
	`	
}

	// -- Insert sample users
	// INSERT INTO users (username, email, first_name, last_name, age, gender, password, created_at, image_url, status)
	// VALUES 
	// ('john_doe', 'john@example.com', 'John', 'Doe', 30, 'Male', 'hashed_password_1', CURRENT_TIMESTAMP, '', 'online'),
	// ('jane_smith', 'jane@example.com', 'Jane', 'Smith', 25, 'Female', 'hashed_password_2', CURRENT_TIMESTAMP, '', 'offline');

	// -- Insert sample posts
	// INSERT INTO Posts (user_id, content, category)
	// VALUES 
	// (1, 'Hello world! This is my first post.', 'General'),
	// (2, 'Anyone here love Go programming?', 'Programming');

	// -- Insert sample comments
	// INSERT INTO Comments (post_id, user_id, content, username)
	// VALUES 
	// (1, 2, 'Welcome to the forum!', 'jane_smith'),
	// (2, 1, 'Yes, Go is awesome!', 'john_doe');

	// -- Insert sample messages
	// INSERT INTO messages (sender_id, receiver_id, message_text)
	// VALUES 
	// (1, 2, 'Hey Jane, nice to meet you!'),
	// (2, 1, 'Hi John! Great to connect.');

func GetDB() *sql.DB {
	log.Println("Returned db.") 
	return db
}