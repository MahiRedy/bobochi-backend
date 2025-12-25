const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");

const db = new Database();

// Register
exports.register = async (req, res) => {
  const email = req.body.email;
  const first_name = req.body.first_name;
  const last_name = req.body.last_name;
  const password = req.body.password;
  const saltRound = 10;

  try {
    const isEmailExist = await db
      .select("users", ["email"], {
        email: email,
      })
      .execute();

    if (isEmailExist?.length > 0) {
      res.status(400).json({ status: false, message: "Email already exists" });
    } else {
      bcrypt.hash(password, saltRound, async function (err, hash) {
        const passwordHashValue = hash;

        const newUser = await db
          .insert("users", {
            first_name: first_name,
            last_name: last_name,
            email: email,
            password: passwordHashValue,
          })
          .execute();

        if (newUser) {
          res.status(201).json({
            status: true,
            message: "User registered successfully",
            data: { user_id: newUser?.insertId },
          });
        } else {
          res
            .status(400)
            .json({ status: false, message: "User not registered" });
        }
      });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Login
exports.login = async (req, res) => {
  const email = req.body.email;
  const password = req.body.password;

  try {
    // Find user by email and password
    const user = await db
      .select("users", ["id", "first_name", "last_name", "email", "password","role"], {
        email: email,
      })
      .execute();

    if (user?.length > 0) {
      console.log("user",user)
      console.log("user[0]",user[0])
      console.log("user[0].password",user[0].password)
      bcrypt.compare(password, user[0].password, async (error, response) => {
        console.log("response", response);
        if (response) {
          //   res.cookie('jwt', token, {
          //     httpOnly: true,
          //     secure: false, // Set to true in production with HTTPS
          //     domain: 'localhost'
          //     // domain: '.yourdomain.com', // Allow subdomains to access the cookie
          //   });

          const token = "token";
          const refresh_token = "refresh_token";

          res.status(200).json({
            status: true,
            message: "Logged in Successfully",
            access_token: token,
            refresh_token,
            data: {
              user_id: user[0].id,
              first_name: user[0].first_name,
              last_name: user[0].last_name,
              email: user[0].email,
              role: user[0].role,
            },
          });
        } else {
          console.log("response", "Incorrect email or password");
          res
            .status(400)
            .json({ status: false, message: "Incorrect email or password" });
        }
      });
    } else {
      res.status(400).json({ status: false, message: "User not registered" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Google Login
exports.google = async (req, res) => {
  const email = req.body.email;
  const name = req.body.name;
  const image = req.body.image;

  function convertFullName(fullName) {
    // Split the full name into an array of words
    const nameArray = fullName.split(" ");

    // Extract the first and last names
    const firstName = nameArray[0];
    const lastName = nameArray.slice(1).join(" "); // Join the remaining words for the last name

    return {
      firstName,
      lastName,
    };
  }

  const { firstName, lastName } = convertFullName(name);

  try {
    // Find user by email
    const user = await db
      .select("users", ["email", "id","role"], {
        email: email,
        is_google_provider: 1,
      })
      .execute();

      console.log("user",user)
      
      if (user?.length > 0) {
        console.log("user 1",user)
        res.status(200).json({
        status: true,
        message: "Logged in with Google Successfully",
        data: { user_id: user[0].id, role: user[0].role },
      });
    } else {
      // Register user if not exist in DB
      const newUser = await db
        .insert("users", {
          first_name: firstName,
          last_name: lastName,
          email: email,
          is_google_provider: 1,
          profile_image: image,
        })
        .execute();

      if (newUser) {
        res.status(200).json({
          status: true,
          message: "Logged in with Google Successfully",
          data: { user_id: newUser?.insertId, role: user[0].role },
        });
      } else {
        console.log("user false")
        res.status(400).json({ status: false, message: "User not registered" });
      }
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};


// Get Product By Slug
exports.getUserById = async (req, res) => {
  const {  id } = req.params;
  try {
    const users = await db
      .select("users", ["id", "first_name", "last_name", "email", "mobile","profile_image"], {
        id: id,
      })
      .execute();

    if (users?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: {
          id: users[0].id,
          first_name: users[0].first_name,
          last_name: users[0].last_name,
          email: users[0].email,
          mobile: users[0].mobile,
          profile_image: users[0].profile_image,
        },
      });
    } else {
      res.status(400).json({ status: false, message: "No User Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};