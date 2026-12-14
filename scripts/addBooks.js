// Adds the books in data/books.json to the catalogue. It only ever adds:
// nothing is deleted, and books already there (same ISBN, or same title and
// author) are skipped, so it is safe to run again.
//
//   node scripts/addBooks.js            shows what would change
//   node scripts/addBooks.js --write    makes the changes
const dotenv = require("dotenv");
dotenv.config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Author = require("../models/Author");
const Book = require("../models/Book");
const { books, existing } = require("../data/books.json");

const write = process.argv.includes("--write");
const simple = (s) => s.normalize("NFD").replace(/[^A-Za-z0-9]/g, "").toLowerCase();

async function run() {
  await connectDB();
  const [authors, current] = await Promise.all([Author.find().lean(), Book.find().populate("authors").lean()]);
  const authorIds = new Map(authors.map((a) => [simple(a.name), a._id]));
  const key = (title, author) => `${simple(title)}|${simple(author)}`;
  const isbns = new Set(current.map((b) => b.isbn));
  const titles = new Set(current.flatMap((b) => b.authors.map((a) => key(b.title, a.name))));

  const toAdd = books.filter((b) => !isbns.has(b.isbn) && !titles.has(key(b.title, b.author)));
  const newAuthors = [...new Map(toAdd.map((b) => [simple(b.author), b.author]))].filter(([k]) => !authorIds.has(k));

  // Books already here (older ones by title, imported ones by ISBN): fill in only what is missing.
  const byIsbn = new Map(books.map(({ title, author, isbn, ...info }) => [isbn, info]));
  const updates = current.flatMap((b) => {
    const info = existing[b.title] ?? byIsbn.get(b.isbn);
    if (!info) return [];
    const set = Object.fromEntries(Object.entries(info).filter(([k]) => b[k] == null));
    return Object.keys(set).length ? [{ updateOne: { filter: { _id: b._id }, update: { $set: set } } }] : [];
  });

  console.log(`In the catalogue now: ${current.length} books, ${authors.length} authors`);
  console.log(`To add: ${toAdd.length} books, ${newAuthors.length} authors`);
  console.log(`Existing books to fill in (category, reader, read-online link): ${updates.length}`);

  if (write) {
    const created = await Author.insertMany(newAuthors.map(([, name]) => ({ name })));
    created.forEach((a) => authorIds.set(simple(a.name), a._id));
    await Book.insertMany(toAdd.map(({ author, ...book }) => ({ ...book, authors: [authorIds.get(simple(author))] })));
    if (updates.length) await Book.bulkWrite(updates);
    console.log(`Done. The catalogue now has ${await Book.countDocuments()} books.`);
  } else {
    console.log("Nothing was changed. Add --write to make these changes.");
  }
  await mongoose.disconnect();
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
