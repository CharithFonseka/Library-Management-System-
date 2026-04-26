import "./loadEnv.js";
import mongoose from "mongoose";
import User from "./models/User.js";
import Book from "./models/Book.js";
import Borrow from "./models/Borrow.js";

const booksData = [
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    genre: "Technology",
    isbn: "978-0132350884",
    totalCopies: 4,
    description: "A handbook of agile software craftsmanship",
    coverUrl: "https://picsum.photos/seed/cleancode/200/300",
  },
  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    genre: "History",
    isbn: "978-0062316097",
    totalCopies: 3,
    description: "A brief history of humankind",
    coverUrl: "https://picsum.photos/seed/sapiens/200/300",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    genre: "Self-Help",
    isbn: "978-0735211292",
    totalCopies: 5,
    description: "Build good habits and break bad ones",
    coverUrl: "https://picsum.photos/seed/atomichabits/200/300",
  },
  {
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    genre: "Fiction",
    isbn: "978-0743273565",
    totalCopies: 2,
    description: "A story of the American Dream",
    coverUrl: "https://picsum.photos/seed/gatsby/200/300",
  },
  {
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    genre: "Science",
    isbn: "978-0553380163",
    totalCopies: 3,
    description: "From the Big Bang to black holes",
    coverUrl: "https://picsum.photos/seed/hawking/200/300",
  },
  {
    title: "The Lean Startup",
    author: "Eric Ries",
    genre: "Business",
    isbn: "978-0307887894",
    totalCopies: 4,
    description: "Build, measure, learn methodology",
    coverUrl: "https://picsum.photos/seed/leanstartup/200/300",
  },
  {
    title: "1984",
    author: "George Orwell",
    genre: "Fiction",
    isbn: "978-0451524935",
    totalCopies: 3,
    description: "A dystopian social science fiction",
    coverUrl: "https://picsum.photos/seed/1984/200/300",
  },
  {
    title: "The Pragmatic Programmer",
    author: "David Thomas",
    genre: "Technology",
    isbn: "978-0201616224",
    totalCopies: 2,
    description: "Your journey to mastery",
    coverUrl: "https://picsum.photos/seed/pragmatic/200/300",
  },
  {
    title: "Thinking Fast and Slow",
    author: "Daniel Kahneman",
    genre: "Psychology",
    isbn: "978-0374533557",
    totalCopies: 3,
    description: "How we think and make decisions",
    coverUrl: "https://picsum.photos/seed/kahneman/200/300",
  },
  {
    title: "The Alchemist",
    author: "Paulo Coelho",
    genre: "Fiction",
    isbn: "978-0062315007",
    totalCopies: 4,
    description: "A philosophical novel about following dreams",
    coverUrl: "https://picsum.photos/seed/alchemist/200/300",
  },
];

async function run() {
  if (!process.env.MONGO_URI) {
    console.error(
      "MONGO_URI is missing. Add it to server/.env (always run seed from the project or use npm run seed)."
    );
    process.exit(1);
  }
  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (e) {
    if (e.message?.includes("bad auth") || e.codeName === "AtlasError") {
      console.error(
        "\nMongoDB auth failed. Fix:\n" +
          "  1) In Atlas → Database Access: user name and password must match this .env.\n" +
          "  2) URL-encode special characters in the password in MONGO_URI (! = %21, @ = %40, # = %23).\n" +
          "  3) Network Access: allow your IP (or 0.0.0.0/0 for testing).\n" +
          "  4) In Atlas: Database → Connect → copy the SRV string and replace <password>.\n"
      );
    }
    throw e;
  }
  await Promise.all([
    User.deleteMany({}),
    Book.deleteMany({}),
    Borrow.deleteMany({}),
  ]);

  await User.create({
    name: "Admin User",
    email: "admin@library.com",
    password: "admin123",
    role: "admin",
  });

  await User.create({
    name: "John Doe",
    email: "user@library.com",
    password: "user123",
  });

  await User.create({
    name: "Sara Lee",
    email: "sara@library.com",
    password: "sara123",
  });

  for (const b of booksData) {
    await Book.create({
      ...b,
      availableCopies: b.totalCopies,
    });
  }

  console.log("\n========== SEED COMPLETE ==========\n");
  console.log("ADMIN");
  console.log("  Email:    admin@library.com");
  console.log("  Password: admin123");
  console.log("\nUSERS");
  console.log("  John Doe  — user@library.com / user123");
  console.log("  Sara Lee  — sara@library.com / sara123");
  console.log(`\nBooks: ${booksData.length} inserted.`);
  console.log("\n==================================\n");

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
