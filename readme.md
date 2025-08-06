# Real-Time Web Forum

A real-time, single-page web forum built with Go, SQLite, JavaScript, Tailwind CSS, and WebSockets. Users can register, create posts, comment, and chat privately — all with a clean, responsive UI.

---

## Features

### User Authentication

* Register with nickname, name, email, age, gender, and password
* Login using email or nickname
* Encrypted passwords using `bcrypt`
* Sessions via cookies
* Logout from any page

### Forum System

* Single-page layout powered by JS
* Create, view, and filter posts by category
* Add comments to posts (only visible after expanding the post)

### Real-Time Private Chat

* WebSocket-based private messaging
* List of online users sorted by last message or alphabetically
* View message history (10 messages per scroll)
* Live message updates without refreshing
* Chat format includes:

  * Sender nickname
  * Timestamp
  * Message body

---

## 📁 Project Structure

```
.
├── backend
│   ├── db.go
│   ├── forum.db
│   ├── login.go
│   ├── posts.go
│   ├── session.go
│   ├── socket.go
│   └── users.go
├── src
│   ├── input.css
│   ├── output.css
│   ├── fixed.css
├── chat.js
├── login.js
├── main.go
├── post.js
├── posts.js
├── navigation.js
├── session.js
├── index.html
├── go.mod / go.sum
├── tailwind.config.js
├── logo.gif / logo.png
├── assets 
└── README.md
```

---

## ⚙️ Technologies Used

| Language     | Tech                      |
| ------------ | ------------------------- | 
| Go           | Gorilla/websocket         | 
| SQLite3      | DB storage                |
| JavaScript   | DOM, SPA, socket handling | 
| HTML         | Layout                    | 
| Tailwind CSS | Styling                   | 

---

## 🛠️ Setup Instructions

1. **Install dependencies**

```bash
go mod tidy
```

2. **Run the project**

```bash
go run main.go

python -m http.server 3000
```

3. **Access app**

```
http://localhost:3000
```

---

## Screenshots

![View 1](./readme/Picture1.png)  
![View 2](./readme/Picture2.png)  
![View 3](./readme/Picture3.png)  
![View 4](./readme/Picture4.png)  
![View 5](./readme/Picture5.png)  
![View 6](./readme/Picture6.png)  

---

## 📄 License

MIT License

---

## Author

Made with ❤️ by [NADRA03](https://github.com/NADRA03)