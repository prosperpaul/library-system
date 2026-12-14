
# 📚 School Library Management API

A RESTful API for managing a school library system built with Node.js, Express.js, and MongoDB.

## 🛠️ Tech Stack

- Node.js
- Express.js
- MongoDB & Mongoose
- JWT Authentication
- Express Validator


## 📁 Project Structure

```
/library-system
  /models
    Author.js
    Book.js
    Student.js
    LibraryAttendant.js
    User.js
  /controllers
    authorController.js
    bookController.js
    studentController.js
    attendantController.js
    authController.js
  /routes
    authorRoutes.js
    bookRoutes.js
    studentRoutes.js
    attendantRoutes.js
    authRoutes.js
  /middleware
    auth.js
    validate.js
  /config
    db.js
  server.js
  .env
```

## ⚙️ Setup Steps

1. Clone the repository:
```
git clone https://github.com/prosperpaul/library-system.git
```

2. Navigate into the project:
```
cd library-system
```

3. Install dependencies:
```
npm install
```

4. Create a `.env` file in the root and add:
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

5. Run the server:
```
npm run dev
```

## 📧 Email and sign-in codes

Optional settings in `.env` (or the Render dashboard):

```
EMAIL_USER=library@example.com      # the address emails come from
EMAIL_PASS=gmail_app_password       # Gmail: works locally, blocked on Render's free plan
BREVO_API_KEY=xkeysib-...           # Brevo (free): works on Render's free plan
LOGIN_CODES=on                      # ask for an emailed code after the password
```

Render's free plan blocks normal email ports, so for password-reset emails and sign-in codes to work there, add a free [Brevo](https://www.brevo.com) API key and confirm the `EMAIL_USER` address as a sender in Brevo.

`LOGIN_CODES=on` only takes effect when email is set up, so it can never lock everyone out. People can tick "Don't ask again on this device" to skip the code for 30 days; changing the password cancels that.

## 📚 Adding books

```
node scripts/addBooks.js           # shows what would be added
node scripts/addBooks.js --write   # adds the books in data/books.json
```

It only adds: existing books are kept, and running it again adds nothing twice. Books with a free public domain copy get a "Read online" link to Project Gutenberg. Do not run `npm run seed` on a real database: it deletes every book and author first.

## 🔐 Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Register a new user |
| POST | /auth/login | Login and get token, or a code challenge when sign-in codes are on |
| POST | /auth/verify-login | Exchange the emailed 6-digit code for a token |
| POST | /auth/resend-code | Send a new code (once a minute) |

## ✍️ Author Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /authors | Create an author |
| GET | /authors | Get all authors |
| GET | /authors/:id | Get single author |
| PUT | /authors/:id | Update author |
| DELETE | /authors/:id | Delete author |

## 📖 Book Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /books | Create a book |
| GET | /books | Get all books (supports ?page=1&limit=10&search=title) |
| GET | /books/:id | Get single book |
| PUT | /books/:id | Update book |
| DELETE | /books/:id | Delete book |
| GET | /books/overdue | Get all overdue books |
| POST | /books/:id/borrow | Borrow a book |
| POST | /books/:id/return | Return a book |

## 🎓 Student Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /students | Create a student |
| GET | /students | Get all students |
| GET | /students/:id | Get single student |

## 👩‍💼 Library Attendant Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /attendants | Create an attendant |
| GET | /attendants | Get all attendants |

## 📤 Borrow a Book

**POST** `/books/:id/borrow`

Request body:
```json
{
  "studentId": "student_id_here",
  "attendantId": "attendant_id_here",
  "returnDate": "2026-04-30"
}
```

## 📥 Return a Book

**POST** `/books/:id/return`

No request body needed.

## ✅ other Features

- Pagination & Search on GET /books
- Validation via middleware
- Overdue books check
- JWT Authentication
- Duplicate ISBN prevention

## 👩‍💻 Author

Built by **Chiamaka Prosper Nkwazema** — TSAcademy Backend Development Phoenix Cohort
```

