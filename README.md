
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

## 🚪 Open library: who can do what

Anyone can sign up. The very first account becomes the **admin**; everyone after joins as a **member**.

| Role | Can do |
|------|--------|
| member | Browse books and authors, borrow and return books for themselves, see their own loans. Never sees who else has a book. |
| attendant | Everything staff do: issue and return books for anyone, students, attendants, add and edit books and authors. |
| admin | Everything above, plus delete books and authors, and change anyone's role (`/users`). |

A member gets a library card (a Student record) when they sign up, so they show on the Students list. If staff already registered a student with the same email, that record is linked instead.

Borrowing limits, set in `.env` (defaults shown):

```
MAX_LOANS=3    # books a member can have at once
LOAN_DAYS=14   # days until a self-service loan is due
```

A member with an overdue book cannot borrow another until it is returned. Staff are not limited.

## 🔐 Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/register | Join as a member (the first account becomes admin) |
| GET | /auth/me | The signed-in account and its current role |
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
| POST | /books/:id/borrow | Staff: lend a book to a student |
| POST | /books/:id/return | Staff: mark a book returned |
| GET | /books/mine | My loans, library card and limits |
| POST | /books/:id/borrow-self | Member: borrow for myself (limits apply) |
| POST | /books/:id/return-self | Member: return my own book |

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

## 🛡️ Account Endpoints (admin only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /users | All accounts with their roles |
| PATCH | /users/:id/role | Set role: `member`, `attendant` or `admin` (not your own) |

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

