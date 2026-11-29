
const mongoose = require("mongoose");
const readline = require("readline");

require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// Ask for normal text input
const ask = (question) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
};

// Ask for password without displaying it
const askPassword = (question) => {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;

    if (!stdin.isTTY) {
      reject(new Error("Please run this script in a VS Code terminal."));
      return;
    }

    let password = "";

    process.stdout.write(question);

    stdin.setRawMode(true);
    stdin.resume();

    const handleInput = (key) => {
      const char = key.toString();

      if (char === "\u0003") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", handleInput);
        reject(new Error("Admin setup cancelled."));
        return;
      }

      if (char === "\r" || char === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", handleInput);
        process.stdout.write("\n");
        resolve(password);
        return;
      }

      if (char === "\u007f" || char === "\b") {
        password = password.slice(0, -1);
        return;
      }

      if (char >= " " && char !== "\u007f") {
        password += char;
      }
    };

    stdin.on("data", handleInput);
  });
};


// CREATE ADMIN ACCOUNT
const createAdmin = async () => {
  try {
    await connectDB();

    console.log("\n===== GOVINDRAKSHA ADMIN SETUP =====\n");

    const fullName = await ask("Enter admin full name: ");
    const email = (await ask("Enter admin email: ")).toLowerCase();
    const phoneNumber = await ask("Enter admin phone number: ");
    const password = await askPassword("Enter admin password: ");
    const confirmPassword = await askPassword("Confirm admin password: ");

    if (!fullName || !email || !phoneNumber || !password) {
      throw new Error("All fields are required.");
    }

    if (password.length < 12) {
      throw new Error("Admin password must contain at least 12 characters.");
    }

    if (password !== confirmPassword) {
      throw new Error("Passwords do not match.");
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error(
        "An account with this email already exists. No changes were made."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const admin = await User.create({
      fullName,
      email,
      phoneNumber,
      passwordHash,
      role: "admin",
      isActive: true
    });

    console.log("\nAdmin account created successfully!");
    console.log("Name:", admin.fullName);
    console.log("Email:", admin.email);
    console.log("Role:", admin.role);

  } catch (error) {
    console.error("\nAdmin setup failed:", error.message);

  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

createAdmin();
