require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./SRC/models/user");
const bcrypt = require("bcryptjs");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

async function main() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = await new Promise((resolve) => {
      rl.question("Enter your registered email: ", resolve);
    });

    const password = await new Promise((resolve) => {
      rl.question("Enter your original password: ", resolve);
    });

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      console.log("User found: false");
      return;
    }

    const matches = await bcrypt.compare(password, user.password);

    console.log("User found: true");
    console.log("Password matches database hash:", matches);
  } catch (error) {
    console.log("Test failed:", error.message);
  } finally {
    rl.close();
    await mongoose.disconnect().catch(() => {});
  }
}

main();