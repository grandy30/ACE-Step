const express = require('express');
const app = express();
const port = process.env.PORT || 3001;
const db = require('./database.js');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const stripe = require('stripe')('your_stripe_secret_key');
const cors = require('cors');

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello from the server!');
});

app.post('/register', (req, res) => {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
        return res.status(400).json({ "error": "All fields are required" });
    }
    const saltRounds = 10;
    bcrypt.hash(password, saltRounds, function(err, hash) {
        if (err) {
            return res.status(500).json({ "error": err.message });
        }
        var insert = 'INSERT INTO users (username, email, password, subscription_status) VALUES (?,?,?,?)'
        db.run(insert, [username, email, hash, 'free'], function(err) {
            if (err) {
                return res.status(400).json({ "error": err.message });
            }
            res.json({
                "message": "success",
                "data": { id: this.lastID }
            })
        });
    });
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ "error": "Email and password are required" });
    }
    const sql = 'SELECT * FROM users WHERE email = ?';
    db.get(sql, [email], (err, row) => {
        if (err) {
            return res.status(400).json({ "error": err.message });
        }
        if (!row) {
            return res.status(400).json({ "error": "User not found" });
        }
        bcrypt.compare(password, row.password, (err, result) => {
            if (err) {
                return res.status(400).json({ "error": err.message });
            }
            if (!result) {
                return res.status(401).json({ "error": "Incorrect password" });
            }
            const token = jwt.sign({ id: row.id, email: row.email }, 'your_jwt_secret', { expiresIn: '1h' });
            res.json({
                "message": "success",
                "token": token
            })
        });
    });
});

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, 'your_jwt_secret', (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

app.get('/content', authenticateToken, (req, res) => {
    const sql = 'SELECT * FROM users WHERE id = ?';
    db.get(sql, [req.user.id], (err, user) => {
        if (err) {
            return res.status(400).json({ "error": err.message });
        }
        if (user.subscription_status === 'free') {
            const sql = "SELECT * FROM content WHERE title LIKE '%Free%'";
            db.all(sql, [], (err, rows) => {
                if (err) {
                    return res.status(400).json({ "error": err.message });
                }
                res.json({ "message": "success", "data": rows });
            });
        } else {
            const sql = 'SELECT * FROM content';
            db.all(sql, [], (err, rows) => {
                if (err) {
                    return res.status(400).json({ "error": err.message });
                }
                res.json({ "message": "success", "data": rows });
            });
        }
    });
});

app.post('/create-checkout-session', authenticateToken, async (req, res) => {
    const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
            price_data: {
                currency: 'usd',
                product_data: {
                    name: 'Premium Subscription',
                },
                unit_amount: 1000,
            },
            quantity: 1,
        }],
        mode: 'payment',
        success_url: 'http://localhost:3000/success',
        cancel_url: 'http://localhost:3000/cancel',
        client_reference_id: req.user.id,
    });
    res.json({ id: session.id });
});

app.post('/webhook', express.raw({type: 'application/json'}), (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;
    try {
        event = stripe.webhooks.constructEvent(req.body, sig, 'your_webhook_secret');
    } catch (err) {
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        const userId = session.client_reference_id;
        const sql = 'UPDATE users SET subscription_status = ? WHERE id = ?';
        db.run(sql, ['premium', userId], function(err) {
            if (err) {
                return console.error(err.message);
            }
            console.log(`User ${userId} has been upgraded to premium.`);
        });
    }

    res.json({received: true});
});


app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
