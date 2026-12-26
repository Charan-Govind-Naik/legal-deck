# LegalDeck

An online legal consultation app: find a lawyer, book a consultation and keep case documents in one place.

## Screenshots

*Sample data only.*

![Find a lawyer](screenshots/search.png)

![Book a consultation](screenshots/booking.png)

![Case documents](screenshots/documents.png)

## Features
- Register and log in
- Search lawyers by expertise, city and maximum fee
- Book and cancel consultations (times are in IST)
- Upload and download your own documents (up to 5 MB)

The listed lawyers are sample data, not real people.

## Tech stack
Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs, Multer, HTML, CSS and JavaScript.

## Run it locally
You need Node.js 20.19 or newer and MongoDB.

```bash
npm install
cp .env.example .env
npm start
```

Set `JWT_SECRET` in `.env` to a long random value, then open http://localhost:3000.

## Planned
Payments and case tracking.
