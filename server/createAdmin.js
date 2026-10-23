require("dotenv").config();
const mongoose = require("mongoose");
const readline = require("readline");
const User = require("./SRC/models/user");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function createAdmin() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected.");

    const email = (await ask("Admin email: ")).trim().toLowerCase();
    const name = (await ask("Admin name: ")).trim();
    const password = await ask("Choose a strong admin password: ");

    if (!email || !name || password.length < 12) {
      throw new Error(
        "Name and email are required. Password must be at least 12 characters."
      );
    }

    let user = await User.findOne({ email }).select("+password");

    if (user && user.role === "admin") {
      console.log("This account is already an admin. No changes made.");
      return;
    }

    if (user) {
      console.log(
        "This email already belongs to an account. No changes made."
      );
      console.log("Use a separate email for the admin test account.");
      return;
    }

    user = await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
      isEmailVerified: true,
    });

    console.log(`Admin account created for ${user.email}.`);
    console.log("Log in through your existing login page to obtain a token.");
  } catch (error) {
    console.error("Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
}

createAdmin();