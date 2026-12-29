# StudioLink Gambia
Needs Node 18+ and MongoDB (local or Atlas).

    cd server && npm install && cp .env.example .env   # edit .env
    npm run seed && npm start
    # second terminal
    cd client && npm install && npm run dev            # http://localhost:5173

Demo logins (password `password123`): admin@studiolink.gm, owner@studiolink.gm, artist@studiolink.gm
Times are GMT (Gambia). Revenue = agreed rate x hours of completed sessions.

## Setup for uploads and email
Add CLOUDINARY_URL (needed for photos and audio) and SMTP_URL, MAIL_FROM (without them, emails are only logged) to server/.env.

## Tests
    cd server && npm test

## Deploy (for example Render with MongoDB Atlas)
Build: `cd client && npm install && npm run build && cd ../server && npm install`
Start: `cd server && npm start`
Set MONGO_URI, JWT_SECRET, CLOUDINARY_URL, SMTP_URL, MAIL_FROM. Never run the seed on live data.
