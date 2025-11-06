const sqlite3 = require('sqlite3').verbose();
const DBSOURCE = "db.sqlite";

let db = new sqlite3.Database(DBSOURCE, (err) => {
    if (err) {
      // Cannot open database
      console.error(err.message)
      throw err
    }else{
        console.log('Connected to the SQLite database.')
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT,
                email TEXT UNIQUE,
                password TEXT,
                subscription_status TEXT DEFAULT 'free',
                CONSTRAINT email_unique UNIQUE (email)
            )`, (err) => {
                if (!err) {
                    const insertUser = 'INSERT INTO users (username, email, password, subscription_status) VALUES (?,?,?,?)';
                    db.run(insertUser, ["admin", "admin@example.com", "admin123456", "free"]);
                    db.run(insertUser, ["user", "user@example.com", "user123456", "free"]);
                }
            });

            db.run(`CREATE TABLE IF NOT EXISTS content (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT,
                description TEXT,
                user_id INTEGER,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )`, (err) => {
                if (!err) {
                    const insertContent = 'INSERT INTO content (title, description, user_id) VALUES (?,?,?)';
                    db.run(insertContent, ["Free Content", "This is a free piece of content.", 1]);
                    db.run(insertContent, ["Premium Content", "This is premium content, only for subscribers.", 1]);
                }
            });
        });
    }
});

module.exports = db
